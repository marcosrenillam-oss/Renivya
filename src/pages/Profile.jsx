import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, Bookmark, Check, ChevronRight, LogOut } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import InstallPrompt from '@/components/common/InstallPrompt'
import PushSettings from '@/components/settings/PushSettings'
import { useAuth } from '@/lib/AuthContext'
import { useI18n } from '@/lib/i18n/I18nContext'
import { useTheme } from '@/lib/ThemeContext'
import { useTextSize } from '@/lib/textSize'
import { getCountryName } from '@/lib/countries'
import { flagEmoji } from '@/lib/flags'
import { haptic } from '@/lib/haptics'
import { formatRelativeTime } from '@/lib/format'
import { getSnapshotMeta } from '@/lib/snapshotSync'
import { cn } from '@/lib/utils'
import { EDITIONS } from '../../engine/sourceCatalog.js'
import { CATEGORIES, CATEGORY_PARENT } from '@/lib/categories'
import { useHiddenSections } from '@/lib/preferences'

/** Apartado grande (Tu edición, Lectura, Avisos y app), como una sección del periódico. */
function Section({ title, children }) {
  return (
    <section className="space-y-5">
      <div>
        <div className="rule-thick" />
        <h2 className="pt-1 font-display text-[24px] font-black leading-tight">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function Group({ title, children }) {
  return (
    <div>
      <h3 className="mb-1 text-[11.5px] font-bold uppercase tracking-[0.18em] text-foreground/80">{title}</h3>
      <div className="overflow-hidden border-y border-foreground">{children}</div>
    </div>
  )
}

function Segmented({ options, value, onChange }) {
  return (
    <div className={cn('border border-foreground', options.length > 3 ? 'grid grid-cols-2 gap-px bg-foreground' : 'flex')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => {
            haptic()
            onChange(o.value)
          }}
          className={cn('min-h-[40px] flex-1 py-2 text-[13px] font-semibold uppercase tracking-[0.1em] transition', value === o.value ? 'bg-foreground text-background' : 'bg-background text-muted-foreground')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Perfil en tres apartados: tu edición, lectura, y avisos y app. */
export default function Profile() {
  const { user, updateMe, logout } = useAuth()
  const { t, locale, setLocale } = useI18n()
  const { theme, setTheme } = useTheme()
  const [textSize, setTextSize] = useTextSize()
  const { isHidden, toggle: toggleSection } = useHiddenSections()
  const qc = useQueryClient()
  const [name, setName] = useState(user?.full_name || '')
  const [savedName, setSavedName] = useState(false)
  const meta = getSnapshotMeta()
  const country = user?.country || 'ES'

  const saveName = async () => {
    if (!name.trim() || name.trim() === user?.full_name) return
    await updateMe({ full_name: name.trim() })
    haptic()
    setSavedName(true)
    setTimeout(() => setSavedName(false), 1500)
  }

  const changeLocale = async (code) => {
    setLocale(code)
    await updateMe({ locale: code })
  }

  const changeCountry = async (code) => {
    haptic()
    await updateMe({ country: code })
    qc.invalidateQueries()
  }

  const initial = (user?.full_name || '?').trim().charAt(0).toUpperCase()

  return (
    <div className="safe-x space-y-10 pt-3 lg:grid lg:grid-cols-3 lg:items-start lg:gap-x-10 lg:gap-y-8 lg:space-y-0">
      <header className="lg:col-span-3 flex items-center gap-4 border-b-[3px] border-double border-foreground pb-4">
        <span className="flex h-[64px] w-[64px] shrink-0 items-center justify-center border-2 border-foreground font-masthead text-[36px]" aria-hidden="true">
          {initial}
        </span>
        <div className="min-w-0 flex-1">
          <label className="sr-only" htmlFor="profile-name">{t('profile.name')}</label>
          <div className="flex items-center gap-2">
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              className="min-w-0 flex-1 truncate bg-transparent font-display text-[27px] font-black leading-tight outline-none focus:underline focus:decoration-foreground/30 focus:underline-offset-4"
            />
            {savedName && <Check className="h-5 w-5 shrink-0 text-accent" aria-label={t('profile.saved')} />}
          </div>
          <p className="truncate text-[13.5px] text-muted-foreground">{user?.email}</p>
        </div>
      </header>

      <Section title={t('profile.groupEdition')}>
        <Group title={t('profile.country')}>
          <div className="grid grid-cols-2 gap-px bg-foreground/25">
            {EDITIONS.map((code) => (
              <button key={code} type="button" onClick={() => changeCountry(code)} aria-pressed={country === code} className={cn('flex min-h-[48px] items-center gap-2.5 bg-background px-3 py-3 text-left text-[15px] transition active:scale-[0.98]', country === code && 'font-semibold')}>
                <span className="text-[22px] leading-none" aria-hidden="true">{flagEmoji(code)}</span>
                <span className="flex-1 truncate">{getCountryName(code, locale)}</span>
                {country === code && <Check className="h-4 w-4 text-accent" />}
              </button>
            ))}
          </div>
        </Group>
        <Group title={t('profile.language')}>
          <div className="p-2">
            <Segmented options={[{ value: 'es', label: 'Español' }, { value: 'en', label: 'English' }]} value={locale} onChange={changeLocale} />
          </div>
        </Group>
      </Section>

      <Section title={t('profile.groupReading')}>
        <Group title={t('profile.theme')}>
          <div className="p-2">
            <Segmented
              options={[
                { value: 'light', label: t('profile.themeLight') },
                { value: 'sepia', label: t('profile.themeSepia') },
                { value: 'dark', label: t('profile.themeDark') },
                { value: 'system', label: t('profile.themeSystem') },
              ]}
              value={theme}
              onChange={setTheme}
            />
          </div>
        </Group>
        <Group title={t('profile.textSize')}>
          <div className="p-2">
            <Segmented
              options={[
                { value: 'small', label: t('profile.textSmall') },
                { value: 'normal', label: t('profile.textNormal') },
                { value: 'large', label: t('profile.textLarge') },
              ]}
              value={textSize}
              onChange={setTextSize}
            />
          </div>
        </Group>
        <Group title={t('profile.sections')}>
          <p className="px-3 pb-2.5 pt-2.5 font-serif-text text-[13.5px] italic text-muted-foreground">{t('profile.sectionsHint')}</p>
          <div className="grid grid-cols-2 gap-px border-t border-foreground/25 bg-foreground/25">
            {CATEGORIES.map(({ id, icon: Icon }) => {
              const off = isHidden(id) || (CATEGORY_PARENT[id] && isHidden(CATEGORY_PARENT[id]))
              const child = Boolean(CATEGORY_PARENT[id])
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={!off}
                  disabled={child && isHidden(CATEGORY_PARENT[id])}
                  onClick={() => {
                    haptic()
                    toggleSection(id)
                  }}
                  className={cn('flex min-h-[48px] items-center gap-2 bg-background px-3 py-3 text-left text-[14.5px] transition active:scale-[0.98]', off && 'text-muted-foreground line-through decoration-foreground/40')}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', off ? 'opacity-40' : 'text-foreground/70')} strokeWidth={1.6} aria-hidden="true" />
                  <span className={cn('flex-1 truncate', child && 'italic')}>{t(`category.${id}`)}</span>
                  {!off && <Check className="h-4 w-4 text-accent" />}
                </button>
              )
            })}
          </div>
        </Group>
      </Section>

      <Section title={t('profile.groupApp')}>
        <Group title={t('push.title')}>
          <div className="px-1">
            <PushSettings />
          </div>
        </Group>
        <div className="divide-y divide-foreground/25 border-y border-foreground">
          <Link to="/saved" className="flex min-h-[52px] items-center gap-3 px-3 text-[15px] active:bg-muted">
            <Bookmark className="h-5 w-5 text-accent" strokeWidth={1.7} aria-hidden="true" />
            <span className="flex-1">{t('nav.saved')}</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Link>
          <Link to="/status" className="flex min-h-[52px] items-center gap-3 px-3 text-[15px] active:bg-muted">
            <Activity className="h-5 w-5 text-accent" strokeWidth={1.7} aria-hidden="true" />
            <span className="flex-1">{t('status.link')}</span>
            <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Link>
        </div>
        <InstallPrompt />
      </Section>

      <button
        type="button"
        onClick={() => {
          haptic('medium')
          logout()
        }}
        className="lg:col-span-3 flex min-h-[48px] w-full items-center justify-center gap-2 border-y-2 border-foreground py-3 text-[12px] font-bold uppercase tracking-[0.18em] text-destructive active:bg-muted"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" /> {t('profile.logout')}
      </button>

      <div className="lg:col-span-3 space-y-1 pb-4 text-center text-[12px] text-muted-foreground">
        <p>{t('profile.storage')}</p>
        <p className="space-x-3 pt-1">
          <Link to="/about" className="underline underline-offset-2">{t('nav.about')}</Link>
          <Link to="/legal" className="underline underline-offset-2">{t('nav.legal')}</Link>
        </p>
        {meta?.generated_at && <p>{t('profile.updated', { time: formatRelativeTime(meta.generated_at) })}</p>}
      </div>
    </div>
  )
}
