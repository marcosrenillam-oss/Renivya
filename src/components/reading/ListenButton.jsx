import { useEffect, useState } from 'react'
import { Headphones, Pause, Play } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCategoryLabel } from '@/lib/categories'
import { sourceNames } from '@/components/front/storyText'
import { buildNarration, storyAudioHash } from '@/lib/narration'
import { leaveStory, narratorSupported, pause, play, playRecording, resume, stop, useNarrator } from '@/lib/narrator'
import { loadVoiceLibrary, recordingFor } from '@/lib/voiceLibrary'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

/**
 * Escuchar la noticia contada por un locutor: con la voz grabada de RENIVYA si la noticia está
 * entre las principales, o con la mejor voz del propio dispositivo si no:
 * sección, titular, entradilla, la historia párrafo a párrafo, por qué importa y las fuentes.
 */
export default function ListenButton({ story, className }) {
  const { t, locale } = useI18n()
  const n = useNarrator()
  const mine = n.storyId === story.id && n.status !== 'idle'

  // La grabación se busca al abrir la noticia: al tocar, el audio arranca en el mismo gesto (iOS lo exige).
  const [rec, setRec] = useState(null)
  useEffect(() => {
    let alive = true
    setRec(null)
    loadVoiceLibrary().then(() => alive && setRec(recordingFor(story, locale)))
    return () => {
      alive = false
    }
  }, [story.id, locale, storyAudioHash(story)]) // eslint-disable-line react-hooks/exhaustive-deps
  // Al salir de la noticia se calla.
  useEffect(() => () => leaveStory(story.id), [story.id])
  if (!rec && !narratorSupported()) return null

  const section = story.is_breaking ? t('story.breaking') : getCategoryLabel(story.category, t)
  const start = () => {
    haptic()
    stop() // si sonaba la lista, se deja para escuchar esta
    if (rec) return playRecording(story.id, rec, { title: story.title, section })
    play(story.id, buildNarration(story, { locale, t, section, sources: sourceNames(story) }), locale)
  }
  const onClick = () => (!mine ? start() : n.status === 'playing' ? pause() : resume())
  const Icon = !mine ? Headphones : n.status === 'playing' ? Pause : Play

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium',
        mine ? 'border-foreground bg-foreground text-background' : 'border-foreground/40 text-foreground/80',
        className
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {!mine ? t('read.listen') : n.status === 'playing' ? t('read.pause') : t('read.resume')}
    </button>
  )
}
