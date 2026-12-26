import { useEffect, useState } from 'react'
import { Headphones, Pause, Play } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCategoryLabel } from '@/lib/categories'
import { sourceNames } from '@/components/front/storyText'
import { buildNarration } from '@/lib/narration'
import { narratorSupported, pause, play, playQueue, playRecording, resume, useNarrator } from '@/lib/narrator'
import { loadVoiceLibrary, recordingFor } from '@/lib/voiceLibrary'
import { haptic } from '@/lib/haptics'

const COUNT = 5

/** «Las 5 de hoy»: las principales de la portada contadas seguidas, como un pódcast. */
export default function DailyBriefing({ stories }) {
  const { t, locale } = useI18n()
  const n = useNarrator()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    loadVoiceLibrary().then(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])

  const top = stories.slice(0, COUNT)
  if (!top.length) return null

  const sectionOf = (s) => (s.is_breaking ? t('story.breaking') : getCategoryLabel(s.category, t))
  const scriptOf = (s) => buildNarration(s, { locale, t, section: sectionOf(s), sources: sourceNames(s) })
  // Duración aproximada: la de la grabación o, si no la hay, unas 150 palabras por minuto.
  const seconds = top.reduce((total, s) => {
    const rec = ready ? recordingFor(s, locale) : null
    return total + (rec?.duration || (scriptOf(s).reduce((w, seg) => w + seg.text.split(/\s+/).length, 0) / 150) * 60)
  }, 0)
  const items = () =>
    top
      .map((s) => {
        const rec = recordingFor(s, locale)
        if (!rec && !narratorSupported()) return null
        return {
          id: s.id,
          title: s.title,
          recorded: Boolean(rec),
          start: () => (rec ? playRecording(s.id, rec, { title: s.title, section: sectionOf(s) }) : play(s.id, scriptOf(s), locale)),
        }
      })
      .filter(Boolean)

  const active = Boolean(n.queue) && n.status !== 'idle'
  const Icon = !active ? Headphones : n.status === 'playing' ? Pause : Play
  const onClick = () => {
    haptic('medium')
    if (!active) return playQueue(items())
    return n.status === 'playing' ? pause() : resume()
  }

  return (
    <div className="safe-x">
      <button type="button" onClick={onClick} className="flex w-full items-center justify-center gap-2.5 bg-destructive py-3 text-[12px] font-bold uppercase tracking-[0.18em] text-destructive-foreground active:opacity-80">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {!active ? t('brief.listen', { n: top.length }) : n.status === 'playing' ? t('read.pause') : t('read.resume')}
        {!active && <span className="font-normal opacity-80">· {t('brief.min', { min: Math.max(1, Math.round(seconds / 60)) })}</span>}
      </button>
    </div>
  )
}
