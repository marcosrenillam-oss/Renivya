/** Centra un elemento dentro de su fila con desplazamiento horizontal, sin mover la página. */
export function centerInRow(row, el) {
  if (!row || !el) return
  const left = el.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2
  row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' })
}
