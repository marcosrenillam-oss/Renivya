// Guion de locutor para "Escuchar": la noticia contada en voz alta, no leída tal cual.

const ORDINALS = {
  es: ['Primero', 'Segundo', 'Tercero', 'Cuarto', 'Quinto'],
  en: ['First', 'Second', 'Third', 'Fourth', 'Fifth'],
}

const SPOKEN = {
  es: [
    [/\bEE\.\s?UU\.?/g, 'Estados Unidos'],
    [/\bEEUU\b/g, 'Estados Unidos'],
    [/\bUE\b/g, 'Unión Europea'],
    [/\bONU\b/g, 'O ene u'],
    [/\bOTAN\b/g, 'Otan'],
    [/\bPIB\b/g, 'producto interior bruto'],
    [/\bkm\b/g, 'kilómetros'],
    [/\bnº\s?/gi, 'número '],
    [/\bSr\.\s/g, 'señor '],
    [/\bSra\.\s/g, 'señora '],
    [/(\d)\s?%/g, '$1 por ciento'],
    [/(\d)\s?€/g, '$1 euros'],
    [/\$\s?(\d[\d.,]*)/g, '$1 dólares'],
  ],
  en: [
    [/\bU\.S\.(?=\s|$|,)/g, 'U S'],
    [/\bkm\b/g, 'kilometres'],
    [/(\d)\s?%/g, '$1 per cent'],
    [/€\s?(\d[\d.,]*)/g, '$1 euros'],
    [/\$\s?(\d[\d.,]*)/g, '$1 dollars'],
    [/£\s?(\d[\d.,]*)/g, '$1 pounds'],
  ],
}

/** Texto apto para el oído: sin comillas, paréntesis, enlaces ni símbolos que la voz deletrea. */
export function forSpeech(text, locale = 'es') {
  let t = String(text || '')
  t = t.replace(/https?:\/\/\S+/g, '')
  for (const [re, to] of SPOKEN[locale === 'en' ? 'en' : 'es']) t = t.replace(re, to)
  t = t
    .replace(/[«»“”"„]/g, '')
    .replace(/\(([^)]{0,120})\)/g, ', $1,')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s*·\s*/g, ', ')
    .replace(/\s*\/\s*/g, ' ')
    .replace(/…/g, '.')
    .replace(/\s*,\s*([.,;:])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/\s+,/g, ',')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return t
}

// Coletillas de agencia que sobran cuando ya se ha anunciado la sección.
const LEAD_IN = /^(última hora|urgente|breaking(?: news)?|en directo|live)\s*[:.,–-]\s*/i

// ¿Empiezan igual? (la entradilla suele ser el arranque del primer párrafo)
const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9ñ ]+/g, '').replace(/\s+/g, ' ').trim()
const near = (a, b) => {
  const x = norm(a)
  const y = norm(b)
  const n = Math.min(45, x.length, y.length)
  return n >= 20 && x.slice(0, n) === y.slice(0, n)
}

/**
 * Segmentos de la narración: { label, text, pause (ms de silencio después), para (párrafo) }.
 * Sección y titular · entradilla · la historia párrafo a párrafo · por qué importa · cierre.
 */
export function buildNarration(story, { locale = 'es', t = (k) => k, section = '', sources = [] } = {}) {
  const say = (x) => forSpeech(x, locale)
  const out = []
  const heard = new Set() // frases ya dichas: no se repiten aunque la entradilla y el cuerpo se solapen
  const push = (label, text, pause = 420, extra = {}) => {
    let s = say(text)
    if (out.length) s = s.replace(LEAD_IN, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase())
    const fresh = (s.match(/[^.!?]+[.!?]*/g) || []).filter((x) => {
      const k = norm(x)
      if (k.length < 12) return true
      if (heard.has(k)) return false
      heard.add(k)
      return true
    })
    s = fresh.join('').trim()
    if (s && /[\p{L}\d]/u.test(s)) out.push({ label, text: /[.!?]$/.test(s) ? s : `${s}.`, pause, ...extra })
  }
  if (section) push(t('listen.section'), section, 260)
  push(t('listen.headline'), story.title, 700)
  if (story.summary) push(t('listen.summary'), story.summary, 650)
  const body = (story.body || []).filter((p, i) => !(i === 0 && near(p, story.summary))).slice(0, 4)
  if (body.length) {
    body.forEach((p, i) => push(t('listen.story', { n: i + 1, total: body.length }), p, 520, { para: (story.body || []).indexOf(p) }))
  } else if ((story.key_points || []).length) {
    push(t('listen.keyPoints'), t('listen.keyPointsIntro'), 300)
    const ord = ORDINALS[locale === 'en' ? 'en' : 'es']
    story.key_points.slice(0, 5).forEach((k, i) => push(t('listen.keyPoints'), `${ord[i]}, ${k}`, 450))
  }
  if (story.why_it_matters) {
    push(t('listen.why'), t('listen.whyIntro'), 280)
    push(t('listen.why'), story.why_it_matters, 600)
  }
  const names = [...new Set(sources.filter(Boolean))]
  if (names.length) {
    const list = names.length <= 2 ? names.join(locale === 'en' ? ' and ' : ' y ') : t('listen.sourcesMany', { first: names.slice(0, 2).join(', '), n: names.length - 2 })
    push(t('listen.closing'), t('listen.sources', { list }), 200)
  }
  return out
}

/** Trozos cortos por frases (iOS corta las locuciones largas a mitad). */
export function chunkSentences(text, max = 220) {
  const sentences = String(text || '').match(/[^.!?]+[.!?]*\s*/g) || []
  const out = []
  let cur = ''
  for (const s of sentences) {
    if ((cur + s).length > max && cur) {
      out.push(cur.trim())
      cur = ''
    }
    cur += s
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

/** Huella del contenido narrado: si la noticia cambia, la grabación deja de valer. */
export function storyAudioHash(story) {
  const text = [story.title, story.summary, ...(story.body || []), ...(story.key_points || []), story.why_it_matters].filter(Boolean).join('\n')
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}
