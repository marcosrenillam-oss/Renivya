import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

/**
 * Recuadro de periódico para estados vacíos, errores y avisos: filete doble, antetítulo,
 * titular y una línea en cursiva. Una sola acción, como texto en versalitas.
 */
export default function Notice({ kicker, title, body, action, to, onAction, tone, className, role }) {
  const button = 'mt-5 inline-flex min-h-[44px] items-center border-y-2 border-foreground px-5 text-[12px] font-bold uppercase tracking-[0.18em] active:bg-muted'
  return (
    <div role={role} className={cn('border-y-[3px] border-double border-foreground px-2 py-9 text-center', className)}>
      {kicker && <p className={cn('kicker', tone === 'alert' ? 'text-destructive' : 'text-muted-foreground')}>{kicker}</p>}
      <p className="mx-auto mt-1 max-w-sm font-display text-[23px] font-black leading-tight">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-sm font-serif-text text-[15px] italic leading-snug text-muted-foreground">{body}</p>}
      {action && to && (
        <Link to={to} className={button}>
          {action}
        </Link>
      )}
      {action && onAction && (
        <button type="button" onClick={onAction} className={button}>
          {action}
        </button>
      )}
    </div>
  )
}
