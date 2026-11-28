import { useEffect, useState } from 'react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { cn } from '@/lib/utils'

/**
 * Hilo de lectura bajo la cabecera: avanza con el artículo y, una vez dentro, dice cuánto queda
 * ("Quedan 3 min"). Calcula sobre el elemento del artículo, no sobre toda la página.
 */
export default function ReadingProgress({ targetRef, minutes }) {
  const { t } = useI18n()
  const [p, setP] = useState(0)
  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const el = targetRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = rect.height - window.innerHeight * 0.6
      setP(Math.max(0, Math.min(1, -rect.top / Math.max(1, total))))
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [targetRef])
  const left = Math.max(0, Math.ceil(minutes * (1 - p)))
  const show = p > 0.04 && p < 0.985
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+3.5rem)] z-30" aria-hidden="true">
      <div className="h-[2px] origin-left bg-foreground transition-transform duration-150 ease-out" style={{ transform: `scaleX(${p})` }} />
      <div className="mx-auto flex max-w-3xl justify-end px-4">
        <span className={cn('mt-1 border border-foreground bg-background px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] transition-opacity duration-300', show ? 'opacity-100' : 'opacity-0')}>
          {left <= 0 ? t('read.almostDone') : t('read.minutesLeft', { min: left })}
        </span>
      </div>
    </div>
  )
}
