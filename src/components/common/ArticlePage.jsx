/** Página de texto con estilo de periódico (Acerca de, Aviso legal): cabecera, apartados y cuerpo. */
export function PageHeader({ title, subtitle }) {
  return (
    <header className="pt-1">
      <div className="rule-thick" />
      <h1 className="py-1 font-display text-[34px] font-black leading-[1.05]">{title}</h1>
      {subtitle && <p className="border-t border-foreground pt-1.5 font-serif-text text-[15px] italic text-muted-foreground">{subtitle}</p>}
    </header>
  )
}

export function Part({ title, children }) {
  return (
    <section>
      <div className="border-t border-foreground pt-2">
        <h2 className="font-display text-[21px] font-bold leading-tight">{title}</h2>
      </div>
      <div className="news-body mt-2 space-y-3 font-serif-text text-[16.5px] leading-[1.62] text-foreground/90">{children}</div>
    </section>
  )
}
