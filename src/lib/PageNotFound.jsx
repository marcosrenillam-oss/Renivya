import { useLocation } from 'react-router-dom'
import Notice from '@/components/common/Notice'
import { useI18n } from '@/lib/i18n/I18nContext'

export default function PageNotFound() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <p className="font-masthead text-[44px] leading-none">Renivya</p>
      <Notice className="mt-6 w-full max-w-md" kicker="404" title={t('notFound.title')} body={t('notFound.body', { path: pathname })} action={t('notFound.home')} to="/" />
    </main>
  )
}
