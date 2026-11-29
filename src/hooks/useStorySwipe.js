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
 * Deslizar horizontalmente en una noticia, como en el iPhone: a la izquierda, la siguiente
 * noticia; a la derecha, atrás (la noticia anterior si llegaste deslizando, o la portada).
 * La hoja gira un poco mientras se arrastra. Los gestos se escuchan en todo el documento y la
 * noticia se busca en cada toque: así funciona aunque se haya pintado después de cargar.
 * No se activa desde el borde izquierdo (ahí está el "volver" del sistema) ni sobre zonas con
 * desplazamiento propio.
 */
export function useStorySwipe(ref, { next }) {
  const navigate = useNavigate()
  useEffect(() => {
    let s = null
    let el = null
    const style = (dx) => {
      el.style.transition = 'none'
      el.style.transform = `perspective(1200px) translateX(${dx * 0.55}px) rotateY(${-dx / 40}deg)`
      el.style.opacity = String(1 - Math.min(Math.abs(dx) / 900, 0.35))
    }
    const reset = () => {
      if (!el) return
      el.style.transition = 'transform .3s cubic-bezier(.22,1,.36,1), opacity .3s'
      el.style.transform = ''
      el.style.opacity = ''
    }
    const down = (e) => {
      el = ref.current
      const t = e.touches[0]
      if (!el || e.touches.length !== 1 || !el.contains(e.target)) return
      if (t.clientX < 28 || t.clientX > window.innerWidth - 12) return
      if (e.target.closest?.('.no-scrollbar, [data-noswipe], input, textarea, canvas, [role="slider"]')) return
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
        if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.4) s.locked = true
      }
      if (s.locked) {
        // Sin siguiente noticia: resistencia (la hoja apenas se mueve).
        s.dx = dx < 0 && !next ? dx * 0.2 : dx
        style(s.dx)
      }
    }
    const up = () => {
      if (!s) return
      const { dx, locked } = s
      s = null
      const forward = dx < 0
      if (!locked || Math.abs(dx) < 80 || (forward && !next)) return reset()
      haptic()
      el.style.transition = 'transform .2s ease-in, opacity .2s'
      el.style.transform = `perspective(1200px) translateX(${forward ? '-60%' : '60%'}) rotateY(${forward ? 12 : -12}deg)`
      el.style.opacity = '0'
      const page = el
      setTimeout(() => {
        page.style.transition = 'none'
        page.style.transform = ''
        page.style.opacity = ''
        if (forward) {
          navigate(`/story/${next.id}`)
          window.scrollTo(0, 0)
        } else if (window.history.state?.idx > 0) navigate(-1)
        else navigate('/')
      }, 190)
    }
    document.addEventListener('touchstart', down, { passive: true })
    document.addEventListener('touchmove', move, { passive: true })
    document.addEventListener('touchend', up, { passive: true })
    document.addEventListener('touchcancel', up, { passive: true })
    return () => {
      document.removeEventListener('touchstart', down)
      document.removeEventListener('touchmove', move)
      document.removeEventListener('touchend', up)
      document.removeEventListener('touchcancel', up)
    }
  }, [ref, next, navigate])
}
