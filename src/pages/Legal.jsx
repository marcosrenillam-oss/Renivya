import { Link } from 'react-router-dom'
import { PageHeader, Part } from '@/components/common/ArticlePage'
import { useI18n } from '@/lib/i18n/I18nContext'

const REPO = 'https://github.com/marcosrenillam-oss/Renivya/issues'

/** Aviso legal y privacidad: qué es la app, derechos de los medios y qué datos se guardan (y dónde). */
export default function Legal() {
  const { t } = useI18n()
  const p = (k) => t(k).split('\n\n').map((x, i) => <p key={i}>{x}</p>)
  return (
    <div className="space-y-8 lg:columns-2 lg:gap-12 lg:px-4 xl:columns-3 [&>header]:lg:[column-span:all]">
      <PageHeader title={t('legal.title')} subtitle={t('legal.subtitle')} />
      <Part title={t('legal.noticeTitle')}>{p('legal.notice')}</Part>
      <Part title={t('legal.mediaTitle')}>
        {p('legal.media')}
        <p>
          <a href={REPO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{t('legal.contact')}</a>
        </p>
      </Part>
      <Part title={t('legal.privacyTitle')}>{p('legal.privacy')}</Part>
      <Part title={t('legal.thirdTitle')}>{p('legal.third')}</Part>
      <Part title={t('legal.deleteTitle')}>{p('legal.delete')}</Part>
      <p className="border-t border-foreground pt-3 text-center text-[13px] text-muted-foreground">
        <Link to="/about" className="underline underline-offset-2">{t('about.title')}</Link>
      </p>
    </div>
  )
}
