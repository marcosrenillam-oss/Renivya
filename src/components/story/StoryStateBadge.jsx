import { useI18n } from '@/lib/i18n/I18nContext'
import { cn } from '@/lib/utils'

/**
 * Estado editorial de la historia, como antetítulo de periódico (versalitas, sin píldoras).
 * "Activa" no se muestra: es el estado normal. Rojo solo para última hora.
 */
export default function StoryStateBadge({ story, className }) {
  const { t } = useI18n()
  if (!story) return null
  if (story.is_breaking) {
    return (
      <span className={cn('kicker inline-flex items-center gap-1.5 text-destructive', className)}>
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-destructive" aria-hidden="true" />
        {t('story.breaking')}
      </span>
    )
  }
  const shown = ['developing', 'updated', 'resolved', 'archived'].includes(story.status)
  if (!shown && !story.has_corrections) return null
  return (
    <span className={cn('kicker inline-flex items-center gap-2 text-muted-foreground', className)}>
      {shown && <span>{t(`storyStatus.${story.status}`)}</span>}
      {shown && story.has_corrections && <span aria-hidden="true">·</span>}
      {story.has_corrections && <span>{t('story.corrected')}</span>}
    </span>
  )
}
