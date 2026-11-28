import { useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { byFront, useEditionNews, useNews } from '@/lib/news/useNews'
import { haptic } from '@/lib/haptics'

/** Anterior y siguiente noticia según el orden de la portada (o del mundo si no es de tu edición). */
export function useStoryNeighbors(id) {
  const edition = useEditionNews()
  const all = useNews()
  return useMemo(() => {
    let list = edition.stories
    if (!list.some((s) => s.id === id)) list = [...all.stories].sort(byFront)
    const i = list.findIndex((s) => s.id === id)
    return { prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null }
  }, [edition.stories, all.stories, id])
}

/**
 * Deslizar horizontalmente en una noticia: a la izquierda, la siguiente; a la derecha, la
 * anterior. La página gira un poco mientras se arrastra, como al pasar una hoja.
 * No se activa desde el borde (ahí está "volver") ni sobre zonas con desplazamiento propio.
 */
export function useStorySwipe(ref, { prev, next }) {
  const navigate = useNavigate()
  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    let s = null
    const style = (dx) => {
      el.style.transition = 'none'
      el.style.transform = `perspective(1200px) translateX(${dx * 0.55}px) rotateY(${-dx / 40}deg)`
      el.style.opacity = String(1 - Math.min(Math.abs(dx) / 900, 0.35))
    }
    const reset = () => {
      el.style.transition = 'transform .3s cubic-bezier(.22,1,.36,1), opacity .3s'
      el.style.transform = ''
      el.style.opacity = ''
    }
    const down = (e) => {
      const t = e.touches[0]
      if (e.touches.length !== 1 || t.clientX < 28 || t.clientX > window.innerWidth - 12) return
      if (e.target.closest?.('.no-scrollbar, [data-noswipe], input, textarea, canvas')) return
      s = { x: t.clientX, y: t.clientY, dx: 0, locked: false }
    }
    const move = (e) => {
      if (!s) return
      const t = e.touches[0]
      const dx = t.clientX - s.x
      const dy = t.clientY - s.y
      if (!s.locked) {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
          s = null
          return
        }
        if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.6) s.locked = true
      }
      if (s.locked) {
        // Sin destino en esa dirección: resistencia (la hoja apenas se mueve).
        const target = dx < 0 ? next : prev
        s.dx = target ? dx : dx * 0.2
        style(s.dx)
      }
    }
    const up = () => {
      if (!s) return
      const { dx, locked } = s
      s = null
      const target = dx < 0 ? next : prev
      if (!locked || Math.abs(dx) < 90 || !target) return reset()
      haptic()
      el.style.transition = 'transform .2s ease-in, opacity .2s'
      el.style.transform = `perspective(1200px) translateX(${dx < 0 ? "-60%" : "60%"}) rotateY(${dx < 0 ? 12 : -12}deg)`
      el.style.opacity = '0'
      setTimeout(() => {
        el.style.transition = 'none'
        el.style.transform = ''
        el.style.opacity = ''
        navigate(`/story/${target.id}`, { replace: true })
        window.scrollTo(0, 0)
      }, 190)
    }
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchmove', move, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', up, { passive: true })
    return () => {
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', up)
    }
  }, [ref, prev, next, navigate])
}
