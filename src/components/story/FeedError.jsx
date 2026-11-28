import Notice from '@/components/common/Notice'
import { useI18n } from '@/lib/i18n/I18nContext'

/** Error de carga (distinto de "vacío"). */
export default function FeedError({ onRetry, message }) {
  const { t } = useI18n()
  return <Notice role="alert" tone="alert" kicker={t('notice.error')} title={message || t('feed.error')} body={t('common.errorBody')} action={onRetry ? t('common.retry') : null} onAction={onRetry} />
}
