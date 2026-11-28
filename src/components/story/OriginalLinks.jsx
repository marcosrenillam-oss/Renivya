import { ArrowUpRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'

/**
 * Atribución bien visible: los medios que han contado la noticia, cada uno con enlace a su
 * artículo original. Es lo justo con los periódicos y lo que da confianza al lector.
 */
export default function OriginalLinks({ story, max = 5 }) {
  const { t } = useI18n()
  const seen = new Set()
  const links = (story.sources || []).filter((s) => s?.name && s.url && /^https?:\/\//.test(s.url) && !/\.invalid\//.test(s.url) && !seen.has(s.name) && seen.add(s.name))
  if (!links.length) return null
  const shown = links.slice(0, max)
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13.5px]">
      <span className="kicker text-muted-foreground">{t('story.readOriginal')}</span>
      {shown.map((s) => (
        <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[32px] items-center gap-0.5 font-semibold underline decoration-foreground/30 underline-offset-[3px]">
          {s.name}
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      ))}
      {links.length > max && (
        <a href="#sources" className="text-muted-foreground underline underline-offset-2">
          {t('story.moreSources', { count: links.length - max })}
        </a>
      )}
    </p>
  )
}
