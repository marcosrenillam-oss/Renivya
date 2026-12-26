// Guion de las grabaciones: elige las noticias que se graban con la voz de RENIVYA
// (las principales de la portada) y escribe, para cada una, la narración por partes.
// Uso: node scripts/audio-queue.mjs <carpeta>   → <carpeta>/queue.json
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildNarration, storyAudioHash } from '../src/lib/narration.js'
import { dictionaries } from '../src/lib/i18n/dictionaries.js'
import { sourceNames } from '../src/components/front/storyText.js'
import { storyInLocale } from '../engine/translation.js'
import { storyInEdition } from '../engine/editions.js'

const OUT = process.argv[2] || 'voz'
// Cuántas se graban: las de la portada de España (y del mundo) en español, y las del mundo en inglés.
const PLAN = [
  { locale: 'es', edition: 'ES', count: Number(process.env.VOZ_ES || 30) },
  { locale: 'es', edition: null, count: Number(process.env.VOZ_ES_MUNDO || 10) },
  { locale: 'en', edition: null, count: Number(process.env.VOZ_EN || 12) },
]

const interpolate = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m)) : s)
const tFor = (locale) => (key, vars) => interpolate(dictionaries[locale]?.[key] ?? dictionaries.es[key] ?? key, vars)
const sectionOf = (story, t) => {
  if (story.is_breaking) return t('story.breaking')
  const key = `category.${story.category}`
  const label = t(key)
  return label === key ? '' : label
}

async function loadSnapshot() {
  if (process.env.SNAPSHOT_URL) {
    const res = await fetch(process.env.SNAPSHOT_URL, { signal: AbortSignal.timeout(30000) })
    if (res.ok) return res.json()
  }
  return JSON.parse(readFileSync('public/data/app.json', 'utf8'))
}

const snapshot = await loadSnapshot()
// app.json ya viene ordenado como la portada (importancia con el paso del tiempo).
const stories = (snapshot.entities?.Story || []).filter((s) => s.status !== 'archived')

const items = new Map()
for (const { locale, edition, count } of PLAN) {
  const t = tFor(locale)
  let added = 0
  for (const raw of stories) {
    if (added >= count) break
    if (edition && !storyInEdition(raw, edition)) continue
    const story = storyInLocale(raw, locale)
    if (!story) continue
    const key = `${story.id}.${locale}`
    if (items.has(key)) continue
    const segments = buildNarration(story, { locale, t, section: sectionOf(story, t), sources: sourceNames(story) })
    if (!segments.length) continue
    // Turno de grabación: los idiomas se alternan para que ninguno se quede siempre sin tiempo.
    items.set(key, { turn: (added + 0.5) / count, key, id: story.id, locale, h: storyAudioHash(story), title: story.title, segments })
    added++
  }
}

if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true })
const ordered = [...items.values()].sort((a, b) => a.turn - b.turn)
writeFileSync(join(OUT, 'queue.json'), JSON.stringify({ items: ordered }))
const chars = [...items.values()].reduce((n, i) => n + i.segments.reduce((m, s) => m + s.text.length, 0), 0)
console.log(`[voz] ${items.size} noticias en el guion (${chars} caracteres)`)
