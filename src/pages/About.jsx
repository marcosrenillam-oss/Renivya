import { Link } from 'react-router-dom'
import { PageHeader, Part } from '@/components/common/ArticlePage'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCountryName } from '@/lib/countries'
import { flagEmoji } from '@/lib/flags'
import { REAL_SOURCES } from '../../engine/sourceCatalog.js'

/** Acerca de: qué es RENIVYA, de dónde salen las noticias y cómo se elaboran. */
export default function About() {
  const { t, locale } = useI18n()
  const byCountry = new Map()
  for (const s of REAL_SOURCES.filter((x) => x.is_active)) {
    if (!byCountry.has(s.country)) byCountry.set(s.country, [])
    byCountry.get(s.country).push(s)
  }
  const countries = [...byCountry.keys()].sort((a, b) => getCountryName(a, locale).localeCompare(getCountryName(b, locale)))
  const p = (k) => t(k).split('\n\n').map((x, i) => <p key={i}>{x}</p>)

  return (
    <div className="space-y-8 lg:columns-2 lg:gap-12 lg:px-4 xl:columns-3 [&>header]:lg:[column-span:all]">
      <PageHeader title={t('about.title')} subtitle={t('about.subtitle')} />
      <Part title={t('about.whatTitle')}>{p('about.what')}</Part>
      <Part title={t('about.howTitle')}>{p('about.how')}</Part>
      <Part title={t('about.rulesTitle')}>{p('about.rules')}</Part>
      <Part title={t('about.sourcesTitle', { count: REAL_SOURCES.filter((x) => x.is_active).length })}>
        <p>{t('about.sources')}</p>
        <dl className="!mt-4 divide-y divide-foreground/20 border-y border-foreground text-left [hyphens:none]">
          {countries.map((c) => (
            <div key={c} className="flex gap-3 py-2">
              <dt className="w-[118px] shrink-0 text-[13px] font-semibold">
                <span className="mr-1.5" aria-hidden="true">{flagEmoji(c)}</span>
                {getCountryName(c, locale)}
              </dt>
              <dd className="text-[14px] leading-snug">
                {byCountry.get(c).map((s, i) => (
                  <span key={s.name}>
                    {i > 0 && ', '}
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline decoration-foreground/25 underline-offset-2">
                      {s.name}
                    </a>
                  </span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </Part>
      <Part title={t('about.updatesTitle')}>{p('about.updates')}</Part>
      <p className="border-t border-foreground pt-3 text-center text-[13px] text-muted-foreground">
        <Link to="/legal" className="underline underline-offset-2">{t('legal.title')}</Link>
        <span className="mx-2">·</span>
        <Link to="/status" className="underline underline-offset-2">{t('status.link')}</Link>
      </p>
    </div>
  )
}
