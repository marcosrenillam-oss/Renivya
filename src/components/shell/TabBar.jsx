import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Bookmark, Globe2, Newspaper, Search } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

const TABS = [
  { to: '/', key: 'nav.home', icon: Newspaper, end: true },
  { to: '/world', key: 'nav.world', icon: Globe2 },
  { to: '/search', key: 'nav.search', icon: Search },
  { to: '/saved', key: 'nav.saved', icon: Bookmark },
]

/**
 * Barra inferior mínima, como el pie de un periódico: cuatro secciones bajo un filete grueso.
 * Se retira al bajar leyendo y vuelve al subir (o al llegar al final).
 */
export default function TabBar() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(false)
  const last = useRef(0)

  useEffect(() => {
    setHidden(false)
    last.current = window.scrollY
    // Solo cuando desliza el lector (no cuando la app mueve la página por su cuenta).
    let touched = 0
    const onTouch = () => {
      touched = Date.now()
    }
    const onScroll = () => {
      const y = window.scrollY
      if (Date.now() - touched > 1200) {
        last.current = y
        return
      }
      const atBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 40
      if (Math.abs(y - last.current) < 8) return
      setHidden(y > last.current && y > 120 && !atBottom)
      last.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('touchmove', onTouch, { passive: true })
    window.addEventListener('wheel', onTouch, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('touchmove', onTouch)
      window.removeEventListener('wheel', onTouch)
    }
  }, [pathname])

  return (
    <nav
      aria-label={t('nav.open')}
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm transition-transform duration-300 ease-out lg:bottom-auto lg:top-14 lg:border-b lg:border-t-0 lg:pb-0',
        hidden && 'translate-y-full lg:translate-y-0'
      )}
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4 lg:max-w-none lg:px-6">
        {TABS.map(({ to, key, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={() => haptic()}
              className={({ isActive }) =>
                cn('relative flex h-[54px] flex-col items-center justify-center gap-0.5 transition-colors lg:h-11 lg:flex-row lg:gap-2 lg:hover:text-destructive', isActive ? 'text-destructive' : 'text-foreground/45')
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-x-6 top-0 h-[3px] bg-destructive lg:bottom-0 lg:top-auto" aria-hidden="true" />}
                  <Icon className="h-[21px] w-[21px]" strokeWidth={isActive ? 2 : 1.6} aria-hidden="true" />
                  <span className={cn('text-[9.5px] uppercase lg:text-[12px] tracking-[0.14em]', isActive ? 'font-bold' : 'font-semibold')}>{t(key)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
