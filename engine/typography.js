// Tipografía de imprenta para los textos que se muestran: comillas, rayas y puntos suspensivos.

/** «Comillas» latinas en español y “inglesas” en inglés, raya en incisos, … y apóstrofo curvo. */
export function typographize(text, locale = 'es') {
  if (typeof text !== 'string' || !text) return text
  let t = text.replace(/\.{3}(?!\.)/g, '…')
  const [open, close] = locale === 'en' ? ['“', '”'] : ['«', '»']
  // Comillas rectas solo si van por pares (si no, mejor dejarlas como están).
  if ((t.match(/"/g) || []).length % 2 === 0) {
    let n = 0
    t = t.replace(/"/g, () => (n++ % 2 === 0 ? open : close))
  }
  if (locale !== 'en') t = t.replace(/“([^“”]*)”/g, '«$1»')
  // Guion suelto entre espacios = inciso: raya en español, semirraya en inglés.
  t = t.replace(/ [-–] /g, locale === 'en' ? ' – ' : ' — ')
  if (locale === 'en') t = t.replace(/([A-Za-z])'([A-Za-z])/g, '$1’$2')
  return t
}

/** Aplica la tipografía a los textos de una historia (titular, entradilla, cuerpo...). */
export function typographizeStory(story, locale) {
  const ty = (x) => typographize(x, locale)
  const list = (a) => (Array.isArray(a) ? a.map(ty) : a)
  return {
    ...story,
    title: ty(story.title),
    summary: ty(story.summary),
    body: list(story.body),
    key_points: list(story.key_points),
    why_it_matters: ty(story.why_it_matters),
    context: ty(story.context),
  }
}
