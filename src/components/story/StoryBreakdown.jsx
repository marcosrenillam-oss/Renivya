import { useI18n } from '@/lib/i18n/I18nContext'
import { cn } from '@/lib/utils'

/**
 * Solidez de la noticia en una línea que cualquiera entiende:
 * "Contada por 6 medios de 4 países · Confirmada".
 */
export default function StoryBreakdown({ story, className }) {
  const { t } = useI18n()
  const sources = story.source_count ?? story.sources?.length ?? 0
  const countries = new Set([...(story.source_countries || []), ...(story.sources || []).map((s) => s?.country).filter(Boolean)]).size
  if (!sources) return null
  const status = story.confidence_status || 'pending'
  const strong = status === 'confirmed' || status === 'high'
  return (
    <p className={cn('flex flex-wrap items-baseline gap-x-2 py-1 font-serif-text text-[15px]', className)}>
      <span>
        {sources === 1
          ? t('solidity.one')
          : countries > 1
            ? t('solidity.many', { sources, countries })
            : t('solidity.manyOneCountry', { sources })}
      </span>
      <span aria-hidden="true" className="text-muted-foreground">·</span>
      <span className={cn('kicker', strong ? 'text-foreground' : 'text-muted-foreground')}>{t(`confidence.${status}`)}</span>
    </p>
  )
}
