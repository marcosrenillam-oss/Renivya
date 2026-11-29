import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/lib/ThemeContext'
import { useI18n } from '@/lib/i18n/I18nContext'
import { loadLandDots } from '@/lib/worldGeo'
import { layoutCallouts } from '@/lib/worldCallouts'
import { getCountryName } from '@/lib/countries'
import { GlobeScene } from '@/components/world/WorldScene'
import { cn } from '@/lib/utils'

/** Globo 3D con etiquetas HTML de los países más activos en la cara visible. */
export default function WorldGlobe({ countries = [], selected, onSelect, focus = null, dimmed = null, className }) {
  const { t, locale } = useI18n()
  const { resolvedTheme } = useTheme()
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const onSelectRef = useRef(onSelect)
  const [callouts, setCallouts] = useState([])
  onSelectRef.current = onSelect

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let frameCount = 0
    const scene = new GlobeScene(canvasRef.current, {
      reducedMotion: reduced,
      onPick: (code) => onSelectRef.current?.(code),
      onFrame: () => {
        if (++frameCount % 6 === 0) setCallouts(layoutCallouts(scene.project().filter((p) => !scene.dimmed || scene.dimmed.has(p.code))))
      },
    })
    sceneRef.current = scene
    // Solo se dibuja mientras se ve (al bajar a la lista, el globo se para y el desplazamiento va fino).
    const io = new IntersectionObserver(([e]) => scene.setActive(e.isIntersecting && document.visibilityState === 'visible'), { threshold: 0.05 })
    io.observe(wrapRef.current)
    const onVis = () => scene.setActive(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    loadLandDots().then((pts) => sceneRef.current === scene && scene.setLand(pts)).catch(() => {})
    const ro = new ResizeObserver(([entry]) => scene.resize(entry.contentRect.width, entry.contentRect.height))
    ro.observe(wrapRef.current)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      ro.disconnect()
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => {
    sceneRef.current?.applyTheme()
  }, [resolvedTheme])

  useEffect(() => {
    sceneRef.current?.setMarkers(countries.map((c) => ({ code: c.code, intensity: c.intensity, breaking: c.breaking })))
  }, [countries])

  useEffect(() => {
    sceneRef.current?.setSelected(selected)
    if (selected) sceneRef.current?.focus(selected)
  }, [selected])

  // Región elegida: el globo gira hacia ella y apaga el resto.
  useEffect(() => {
    if (focus && !selected) sceneRef.current?.focus(focus)
  }, [focus]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    sceneRef.current?.setDimmed(dimmed)
  }, [dimmed, countries])

  return (
    <div ref={wrapRef} className={cn('relative touch-none select-none', className)}>
      <canvas ref={canvasRef} className="h-full w-full cursor-grab active:cursor-grabbing" aria-label={t('world.dragHint')} role="img" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {callouts.map((c) => (
          <span
            key={c.code}
            className={cn(
              'absolute -translate-x-1/2 -translate-y-[170%] whitespace-nowrap border border-foreground px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] transition-opacity',
              c.code === selected ? 'bg-foreground text-background' : 'bg-background text-foreground'
            )}
            style={{ left: c.x, top: c.y }}
          >
            {getCountryName(c.code, locale)}
          </span>
        ))}
      </div>
      <p className="pointer-events-none text-[11px] italic absolute bottom-2 left-1/2 w-full -translate-x-1/2 px-4 text-center text-muted-foreground/80">{t('world.dragHint')}</p>
    </div>
  )
}
