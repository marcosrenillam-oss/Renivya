import { pullQuote as quoteOf } from '@/components/front/storyText'
import { AlertCircle, CheckCircle2, CircleDashed, HelpCircle, Info } from 'lucide-react'
import StorySection from '@/components/story/StorySection'
import Fold from '@/components/story/Fold'
import { useI18n } from '@/lib/i18n/I18nContext'
import { cn } from '@/lib/utils'

const FACT_STYLE = {
  confirmed: { icon: CheckCircle2, tone: 'text-success' },
  reported: { icon: CircleDashed, tone: 'text-accent' },
  unconfirmed: { icon: HelpCircle, tone: 'text-warning' },
  context: { icon: Info, tone: 'text-muted-foreground' },
}

function SourcesCaption({ sources }) {
  if (!sources?.length) return null
  return (
    <p className="type-caption mt-2 text-muted-foreground/80">
      {sources.map((s) => s?.name).filter(Boolean).join(' · ')}
    </p>
  )
}

/** Cita destacada: la primera frase entre comillas del texto (sin inventar nada). */
const pullQuote = (story) => {
  const q = quoteOf(story)
  return q ? `«${q}»` : null
}

/** Pieza editorial completa con trazabilidad por párrafo, hechos y contraste entre fuentes. */
export default function EditorialStory({ story, hideKeyPoints = false, folds = null }) {
  const { t } = useI18n()
  const prov = story.provenance || {}
  const contrast = story.contrast || {}
  const hasContrast = ['coincidencias', 'diferencias', 'ausencias', 'unconfirmed'].some((k) => (contrast[k] || []).length)

  return (
    <div className="space-y-12">
      {!hideKeyPoints && (story.key_points || []).length > 0 && (
        <StorySection id="key-points" title={t('story.keyPoints')}>
          <ul className="space-y-3 border-y border-foreground py-4 font-serif-text">
            {story.key_points.map((point, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 bg-foreground" aria-hidden="true" />
                <span className="text-[1.04rem] leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </StorySection>
      )}

      {(story.body || []).length > 0 && (
        <div className="space-y-5 lg:columns-2 lg:gap-10">
          {story.body.map((paragraph, i) => (
            <div key={i}>
              <p
                data-para={i}
                className={cn(
                  'news-body font-serif-text text-[1.12rem] leading-[1.68] text-foreground/90',
                  i === 0 && 'first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-display first-letter:text-[3.6rem] first-letter:font-bold first-letter:leading-[0.8]',
                  i === story.body.length - 1 && 'end-mark'
                )}
              >
                {paragraph}
              </p>
              <SourcesCaption sources={prov.body?.[i]} />
              {i === 0 && pullQuote(story) && (
                <blockquote className="my-6 border-y-[3px] border-double border-foreground py-4 text-center font-display text-[1.45rem] italic leading-snug">
                  {pullQuote(story)}
                </blockquote>
              )}
            </div>
          ))}
        </div>
      )}

      {story.why_it_matters && (
        <StorySection id="why" title={t('story.whyItMatters')}>
          <p className="border-l-2 border-foreground pl-4 font-serif-text text-[1.05rem] italic leading-relaxed">{story.why_it_matters}</p>
        </StorySection>
      )}

      {/* Todo lo largo, plegado en un solo bloque compacto (como un índice). */}
      <div className="border-b border-foreground">
      {story.context && (
        <Fold id="context" title={t('story.context')} hint={story.context}>
          <p className="news-body font-serif-text text-[16px] leading-relaxed text-foreground/85">{story.context}</p>
        </Fold>
      )}

      {(story.known_facts || []).length > 0 && (
        <Fold id="facts" title={t('story.whatWeKnow')} count={Math.min(story.known_facts.length, 8)}>
          <ul className="divide-y divide-foreground/30 border-y border-foreground">
            {story.known_facts.slice(0, 8).map((fact, i) => {
              const style = FACT_STYLE[fact.status] || FACT_STYLE.reported
              const Icon = style.icon
              return (
                <li key={i} className="flex gap-3 p-4">
                  <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', style.tone)} aria-hidden="true" />
                  <div className="min-w-0">
                    <span className={cn('type-caption font-semibold uppercase tracking-wider', style.tone)}>{t(`fact.${fact.status}`)}</span>
                    <p className="type-small mt-0.5">{fact.text}</p>
                    <SourcesCaption sources={fact.sources} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Fold>
      )}

      {hasContrast && (
        <Fold id="contrast" title={t('story.contrast')} hint={t('story.contrastHint')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <ContrastBlock title={t('story.agree')} items={contrast.coincidencias} tone="success" />
            <ContrastBlock title={t('story.differ')} items={contrast.diferencias} tone="warning" />
            <ContrastBlock title={t('story.onlyOne')} items={contrast.ausencias} tone="accent" />
            <ContrastBlock title={t('story.unconfirmed')} items={contrast.unconfirmed} tone="destructive" />
          </div>
          <p className="type-caption mt-4 flex items-center gap-2 text-muted-foreground">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {t('story.primarySource')}: {contrast.primary_source?.found ? contrast.primary_source.description : t('story.noPrimarySource')}
          </p>
        </Fold>
      )}
      {folds}
      </div>
    </div>
  )
}

function ContrastBlock({ title, items = [], tone }) {
  if (!items?.length) return null
  const dot = { success: 'bg-success', warning: 'bg-warning', accent: 'bg-accent', destructive: 'bg-destructive' }[tone]
  return (
    <div className="border-t-2 border-foreground pt-3">
      <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
        <span className={cn('h-2 w-2 rounded-full', dot)} aria-hidden="true" />
        {title}
      </p>
      <ul className="space-y-2">
        {items.slice(0, 4).map((item, i) => (
          <li key={i} className="type-small text-muted-foreground">{item}</li>
        ))}
      </ul>
    </div>
  )
}
