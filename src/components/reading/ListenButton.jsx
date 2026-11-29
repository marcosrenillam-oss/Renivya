import { useEffect } from 'react'
import { Headphones, Pause, Play } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCategoryLabel } from '@/lib/categories'
import { sourceNames } from '@/components/front/storyText'
import { buildNarration } from '@/lib/narration'
import { narratorSupported, pause, play, resume, stop, useNarrator } from '@/lib/narrator'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

/**
 * Escuchar la noticia contada por un locutor (voz del propio dispositivo, sin coste ni conexión):
 * sección, titular, entradilla, la historia párrafo a párrafo, por qué importa y las fuentes.
 */
export default function ListenButton({ story, className }) {
  const { t, locale } = useI18n()
  const n = useNarrator()
  const mine = n.storyId === story.id && n.status !== 'idle'

  // Al salir de la noticia se calla.
  useEffect(() => () => narratorSupported() && stop(), [story.id])
  if (!narratorSupported()) return null

  const start = () => {
    haptic()
    const segments = buildNarration(story, { locale, t, section: story.is_breaking ? t('story.breaking') : getCategoryLabel(story.category, t), sources: sourceNames(story) })
    play(story.id, segments, locale)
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
