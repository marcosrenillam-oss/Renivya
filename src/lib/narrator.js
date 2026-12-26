import { useSyncExternalStore } from 'react'
import { chunkSentences } from '@/lib/narration'

/**
 * Locutor de RENIVYA: reproduce el guion de una noticia con la mejor voz del dispositivo,
 * con pausas entre partes, párrafo anterior/siguiente, velocidad y cambio de voz.
 */

const VOICE_KEY = 'renivya:voice'
const RATE_KEY = 'renivya:voice-rate'
// Voces de efectos o caricaturescas que traen los sistemas: nunca para leer noticias.
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|zarvox|trinoids|whisper|organ|superstar|grandpa|grandma|abuel|eddy|flo\b|reed|rocko|sandy|shelley|jester|junior|ralph|fred|kathy|good news|hysterical|deranged|pipe/i
const WARM = {
  es: ['mónica', 'monica', 'marisol', 'paulina', 'lucía', 'lucia', 'elvira', 'helena', 'laura', 'sara', 'isabela', 'angélica', 'angelica', 'dalia', 'ximena'],
  en: ['ava', 'serena', 'samantha', 'allison', 'kate', 'stephanie', 'susan', 'zoe', 'aria', 'jenny', 'libby', 'sonia', 'karen', 'moira', 'martha'],
}
const QUALITY = /premium|enhanced|mejorad|natural|neural|siri/i

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

/** Voces del idioma ordenadas de mejor a peor (calidad, voz cálida, acento del país). */
export function rankedVoices(locale) {
  if (!supported()) return []
  const base = locale === 'en' ? 'en' : 'es'
  const local = base === 'es' ? ['es-ES', 'es-MX', 'es-US'] : ['en-GB', 'en-US', 'en-AU', 'en-IE']
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang?.replace('_', '-').toLowerCase().startsWith(base) && !NOVELTY.test(v.name))
    .map((v) => {
      const name = v.name.toLowerCase()
      const warm = WARM[base].findIndex((w) => name.includes(w))
      const lang = local.indexOf(v.lang.replace('_', '-'))
      const score = (QUALITY.test(v.name) ? 100 : 0) + (warm >= 0 ? 40 - warm : 0) + (lang >= 0 ? 12 - lang * 3 : 0) + (v.localService ? 2 : 0)
      return { v, score }
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.v)
}

let state = { status: 'idle', mode: 'speech', storyId: null, segments: [], index: 0, rate: 1, voice: null, elapsed: 0, duration: 0, queue: null }
const listeners = new Set()
const emit = (patch) => {
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
}
const read = (k, fb) => {
  try {
    return localStorage.getItem(k) ?? fb
  } catch {
    return fb
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {
    /* sin almacenamiento */
  }
}

let locale = 'es'
let queue = null // «Las 5 de hoy»: noticias que suenan una detrás de otra
let queueAt = 0
let pauseTimer = 0
let token = 0 // cada reproducción nueva invalida los finales pendientes de la anterior

function voiceFor() {
  const voices = rankedVoices(locale)
  const saved = read(VOICE_KEY, '')
  return voices.find((v) => v.name === saved) || voices[0] || null
}

function speakSegment(i) {
  const synth = window.speechSynthesis
  const seg = state.segments[i]
  if (!seg) return finish()
  emit({ index: i, status: 'playing' })
  highlight(seg.para)
  const my = ++token
  const parts = chunkSentences(seg.text)
  const voice = voiceFor()
  let k = 0
  const next = () => {
    if (my !== token) return
    if (k >= parts.length) {
      clearTimeout(pauseTimer)
      pauseTimer = setTimeout(() => my === token && state.status === 'playing' && speakSegment(i + 1), Math.round(seg.pause / state.rate))
      return
    }
    const u = new SpeechSynthesisUtterance(parts[k++])
    u.lang = voice?.lang || (locale === 'en' ? 'en-GB' : 'es-ES')
    if (voice) u.voice = voice
    // Un punto más pausado y cálido que la voz por defecto.
    u.rate = 0.95 * state.rate
    u.pitch = 1.03
    u.onend = next
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return
      if (my === token) next()
    }
    synth.speak(u)
  }
  next()
}

function highlight(para) {
  document.querySelectorAll('[data-para].is-speaking').forEach((el) => el.classList.remove('is-speaking'))
  // En una lista, solo se resalta si se está viendo la noticia que suena.
  if (para == null || (queue && !window.location.pathname.endsWith(state.storyId))) return
  const el = document.querySelector(`[data-para="${para}"]`)
  if (!el) return
  el.classList.add('is-speaking')
  const r = el.getBoundingClientRect()
  if (r.top < 90 || r.bottom > window.innerHeight - 160) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

// ---- Grabación con la voz de RENIVYA (audio real: suena también con la pantalla bloqueada) ----
let audio = null
const segAt = (time) => {
  let i = 0
  state.segments.forEach((s, k) => {
    if (s.t <= time + 0.05) i = k
  })
  return i
}
function stopAudio() {
  if (!audio) return
  audio.onended = audio.ontimeupdate = audio.onerror = null
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
}

function mediaSession(meta) {
  const ms = typeof navigator !== 'undefined' && navigator.mediaSession
  if (!ms) return
  try {
    if (meta) {
      ms.metadata = new window.MediaMetadata({
        title: meta.title,
        artist: 'RENIVYA',
        album: meta.section || '',
        artwork: [{ src: `${import.meta.env.BASE_URL}icons/icon-512.png`, sizes: '512x512', type: 'image/png' }],
      })
    }
    ms.setActionHandler('play', () => resume())
    ms.setActionHandler('pause', () => pause())
    ms.setActionHandler('previoustrack', () => skip(-1))
    ms.setActionHandler('nexttrack', () => skip(1))
  } catch {
    /* no disponible */
  }
}

export function playRecording(storyId, rec, meta = {}) {
  token++
  clearTimeout(pauseTimer)
  if (supported()) window.speechSynthesis.cancel()
  if (!audio) {
    audio = new Audio()
    audio.preload = 'auto'
    audio.preservesPitch = true
  }
  stopAudio()
  const rate = Number(read(RATE_KEY, '1')) || 1
  emit({ mode: 'audio', storyId, segments: rec.segments, index: 0, rate, voice: 'RENIVYA', status: 'playing', elapsed: 0, duration: rec.duration || 0 })
  audio.src = rec.src
  audio.playbackRate = rate
  audio.ontimeupdate = () => {
    const i = segAt(audio.currentTime)
    if (i !== state.index) highlight(state.segments[i]?.para)
    emit({ index: i, elapsed: audio.currentTime, duration: audio.duration || state.duration })
  }
  audio.onended = () => finish()
  audio.onerror = () => finish()
  highlight(rec.segments[0]?.para)
  mediaSession(meta)
  const p = audio.play()
  if (p?.catch) p.catch(() => emit({ status: 'paused' }))
}

function startQueued() {
  const item = queue[queueAt]
  emit({ queue: { pos: queueAt + 1, total: queue.length, title: item.title } })
  item.start()
}

/** Al acabar una noticia: la siguiente de la lista o, si no hay más, silencio. */
function finish() {
  if (queue && queueAt + 1 < queue.length) {
    queueAt++
    return startQueued()
  }
  stop()
}
export const nextStory = () => queue && finish()

export function playQueue(items) {
  if (!items.length) return
  stop()
  // iPhone solo deja sonar audio si el primero arranca con un toque: se prepara ahora aunque
  // la primera noticia la lea la voz del dispositivo.
  if (!items[0].recorded) {
    if (!audio) audio = new Audio()
    audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='
    audio.play()?.catch?.(() => {})
  }
  queue = items
  queueAt = 0
  startQueued()
}

/** Al salir de una noticia se calla, salvo que se esté escuchando la lista. */
export function leaveStory(storyId) {
  if (!queue && state.storyId === storyId) stop()
}

export function play(storyId, segments, loc) {
  if (!supported() || !segments.length) return
  locale = loc
  token++
  clearTimeout(pauseTimer)
  window.speechSynthesis.cancel()
  stopAudio()
  emit({ mode: 'speech', storyId, segments, index: 0, rate: Number(read(RATE_KEY, '1')) || 1, voice: voiceFor()?.name || null, elapsed: 0, duration: 0 })
  speakSegment(0)
}

export function pause() {
  if (state.status !== 'playing') return
  if (state.mode === 'audio') {
    audio?.pause()
    return emit({ status: 'paused' })
  }
  token++
  clearTimeout(pauseTimer)
  window.speechSynthesis.cancel() // pausar/reanudar nativo falla en iOS: se retoma desde el párrafo
  emit({ status: 'paused' })
}

export function resume() {
  if (state.status !== 'paused') return
  if (state.mode === 'audio') {
    audio?.play()?.catch?.(() => {})
    return emit({ status: 'playing' })
  }
  speakSegment(state.index)
}

export function stop() {
  token++
  clearTimeout(pauseTimer)
  if (supported()) window.speechSynthesis.cancel()
  stopAudio()
  highlight(null)
  queue = null
  emit({ queue: null, status: 'idle', mode: 'speech', storyId: null, segments: [], index: 0, elapsed: 0, duration: 0 })
}

export function skip(delta) {
  if (delta > 0 && queue && state.index >= state.segments.length - 1) return finish()
  const i = Math.max(0, Math.min(state.segments.length - 1, state.index + delta))
  if (state.mode === 'audio') {
    if (!audio) return
    // Atrás al principio de la parte actual si ya lleva un rato sonando, como en los podcasts.
    const target = delta < 0 && audio.currentTime - state.segments[state.index].t > 2.5 ? state.index : i
    audio.currentTime = state.segments[target].t + 0.01
    highlight(state.segments[target].para)
    return emit({ index: target })
  }
  token++
  clearTimeout(pauseTimer)
  window.speechSynthesis.cancel()
  speakSegment(i)
}

export function cycleRate() {
  const steps = [1, 1.15, 1.3, 0.9]
  const rate = steps[(steps.indexOf(state.rate) + 1) % steps.length]
  write(RATE_KEY, String(rate))
  emit({ rate })
  if (state.mode === 'audio') {
    if (audio) audio.playbackRate = rate
    return
  }
  if (state.status === 'playing') skip(0)
}

/** Pasa a la siguiente de las mejores voces del idioma y sigue desde el párrafo actual. */
export function cycleVoice() {
  if (state.mode === 'audio') return
  const voices = rankedVoices(locale).slice(0, 6)
  if (voices.length < 2) return
  const i = voices.findIndex((v) => v.name === state.voice)
  const v = voices[(i + 1) % voices.length]
  write(VOICE_KEY, v.name)
  emit({ voice: v.name })
  if (state.status === 'playing') skip(0)
}

export const narratorSupported = supported

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function useNarrator() {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

// Las voces llegan tarde en Safari: se piden al cargar para tenerlas listas.
if (supported()) {
  window.speechSynthesis.getVoices()
  window.speechSynthesis.addEventListener?.('voiceschanged', () => emit({}))
}
