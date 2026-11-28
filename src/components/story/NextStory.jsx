import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCategoryLabel } from '@/lib/categories'

/** Al final de la noticia: la siguiente de la portada, como el "pasa a la página…" del periódico. */
export default function NextStory({ story }) {
  const { t } = useI18n()
  if (!story) return null
  return (
    <Link to={`/story/${story.id}`} replace className="group block border-y-[3px] border-double border-foreground py-4 active:opacity-70">
      <p className="flex items-center justify-between">
        <span className="kicker text-foreground">{t('story.next')}</span>
        <span className="text-[11px] italic text-muted-foreground">{t('story.swipeHint')}</span>
      </p>
      <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{getCategoryLabel(story.category, t)}</p>
      <p className="mt-0.5 flex items-start gap-2 font-display text-[22px] font-black leading-tight">
        <span className="flex-1">{story.title}</span>
        <ArrowRight className="mt-1 h-5 w-5 shrink-0 transition-transform group-active:translate-x-1" aria-hidden="true" />
      </p>
    </Link>
  )
}
