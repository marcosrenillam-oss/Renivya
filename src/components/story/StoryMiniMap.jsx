import { useEffect, useMemo, useRef, useState } from 'react'
import { getCountryCoordinates } from '@/lib/countryCoordinates'
import { getCountryName } from '@/lib/countries'
import { useI18n } from '@/lib/i18n/I18nContext'

// Puntos de tierra (Natural Earth, dominio público). Sin three.js: un lienzo 2D basta.
let landPromise = null
const loadLand = () =>
  (landPromise ??= fetch(`${import.meta.env.BASE_URL}geo/land-dots.json`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j) => j.points)
    .catch((e) => {
      landPromise = null
      throw e
    }))

const token = (name) => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return raw ? `hsl(${raw.split(' ').join(', ')})` : '#888'
}

/**
 * "Dónde ocurre": minimapa de puntos, del mismo estilo que el globo, centrado en el país (o los
 * países) de la noticia. El primero se marca en rojo si es de última hora.
 */
export default function StoryMiniMap({ story }) {
  const { t, locale } = useI18n()
  const canvasRef = useRef(null)
  const [land, setLand] = useState(null)
  const key = (story.countries || []).join(',')
  const places = useMemo(() => (key ? key.split(',') : []).map((c) => ({ code: c, at: getCountryCoordinates(c) })).filter((p) => p.at).slice(0, 4), [key])

  useEffect(() => {
    if (places.length) loadLand().then(setLand).catch(() => {})
  }, [places.length])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !land || !places.length) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    // Encuadre: todos los países con margen; como mínimo 60° de ancho.
    const lats = places.map((p) => p.at[0])
    const lngs = places.map((p) => p.at[1])
    const cLat = (Math.min(...lats) + Math.max(...lats)) / 2
    const cLng = (Math.min(...lngs) + Math.max(...lngs)) / 2
    const spanLng = Math.min(340, Math.max(60, (Math.max(...lngs) - Math.min(...lngs)) * 1.6))
    const scale = w / spanLng
    const x = (lng) => w / 2 + (lng - cLng) * scale
    const y = (lat) => h / 2 - (lat - cLat) * scale
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = token('--muted-foreground')
    ctx.globalAlpha = 0.55
    const r = Math.max(0.9, scale * 0.42)
    for (let i = 0; i < land.length; i += 2) {
      const px = x(land[i + 1])
      const py = y(land[i])
      if (px < -2 || px > w + 2 || py < -2 || py > h + 2) continue
      ctx.beginPath()
      ctx.arc(px, py, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    places.forEach((p, i) => {
      const px = x(p.at[1])
      const py = y(p.at[0])
      const color = i === 0 && story.is_breaking ? token('--destructive') : i === 0 ? '#f07a10' : '#f5c518'
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(px, py, 11, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(px, py, 4.5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = token('--foreground')
      ctx.font = '700 10px Inter, sans-serif'
      ctx.textAlign = px > w - 90 ? 'right' : 'left'
      ctx.fillText(getCountryName(p.code, locale).toUpperCase(), px + (ctx.textAlign === 'right' ? -16 : 16), py + 3.5)
    })
  }, [land, places, story.is_breaking, locale])

  if (!places.length) return null
  return (
    <figure>
      <p className="kicker text-foreground">{t('story.where')}</p>
      <canvas ref={canvasRef} className="mt-1 h-[150px] w-full border-y border-foreground" role="img" aria-label={places.map((p) => getCountryName(p.code, locale)).join(', ')} />
    </figure>
  )
}
