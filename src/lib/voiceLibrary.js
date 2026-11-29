import { storyAudioHash } from '@/lib/narration'

// Grabaciones con la voz de RENIVYA (las genera cada hora GitHub Actions y se publican con la app).
const URL_BASE = `${import.meta.env.BASE_URL}audio/`
let manifest = null
let loadedAt = 0
let pending = null

/** Pide el índice de grabaciones (como mucho cada 10 minutos). */
export function loadVoiceLibrary() {
  if (pending) return pending
  if (manifest && Date.now() - loadedAt < 10 * 60 * 1000) return Promise.resolve(manifest)
  pending = fetch(`${URL_BASE}manifest.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => manifest || {})
    .then((m) => {
      manifest = m || {}
      loadedAt = Date.now()
      pending = null
      return manifest
    })
  return pending
}

/** La grabación de esta noticia en este idioma, si existe y corresponde a su texto actual. */
export function recordingFor(story, locale) {
  const entry = manifest?.[`${story.id}.${locale}`]
  if (!entry || entry.h !== storyAudioHash(story)) return null
  return { src: `${URL_BASE}${entry.f}`, duration: entry.d, segments: entry.s.map((s) => ({ t: s.t, para: s.p ?? undefined, label: s.l })) }
}
