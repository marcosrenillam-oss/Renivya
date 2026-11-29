import { useEffect, useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/utils'

/**
 * Desplegable de periódico: una línea con el título y cuántos elementos tiene; al tocarla se
 * abre con suavidad (la altura se anima con la rejilla, sin medir nada). Cerrado por defecto
 * para que la noticia no sea un desplazamiento interminable. Se abre solo si se llega por su
 * ancla (#sources, #timeline...).
 */
export default function Fold({ id, title, count, hint, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  const panel = useId()
  useEffect(() => {
    const onHash = () => window.location.hash === `#${id}` && setOpen(true)
    onHash()
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [id])
  return (
    <section id={id} className="scroll-mt-24 border-t border-foreground">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => {
          haptic()
          setOpen((v) => !v)
        }}
        className="flex min-h-[52px] w-full items-center gap-3 py-2.5 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] font-bold uppercase tracking-[0.18em] text-foreground">{title}</span>
          {hint && !open && <span className="mt-0.5 block truncate font-serif-text text-[13.5px] italic text-muted-foreground">{hint}</span>}
        </span>
        {count != null && <span className="shrink-0 font-display text-[17px] font-bold tabular-nums text-muted-foreground">{count}</span>}
        <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-300', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <div id={panel} className={cn('grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-300 ease-out', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="overflow-hidden">
          <div className={cn('pb-5 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} aria-hidden={!open}>
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}
