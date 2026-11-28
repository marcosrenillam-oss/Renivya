import Notice from '@/components/common/Notice'
import { useI18n } from '@/lib/i18n/I18nContext'

export default function EmptyEdition({ title, hint }) {
  const { t } = useI18n()
  return (
    <div className="safe-x">
      <Notice kicker={t('notice.edition')} title={title} body={hint} />
    </div>
  )
}
