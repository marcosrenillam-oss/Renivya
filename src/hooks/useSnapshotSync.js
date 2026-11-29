import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getSnapshotMeta, syncSnapshot } from '@/lib/snapshotSync'

/**
 * Noticias al día: se descargan cada vez que abres la app o vuelves a ella (y cada 10 minutos
 * si la tienes abierta). Devuelve el estado para mostrar un aviso discreto.
 */
export function useSnapshotSync() {
  const qc = useQueryClient()
  const [state, setState] = useState('idle') // idle | syncing | updated
  useEffect(() => {
    let last = 0
    let busy = false
    // Con noticias ya guardadas, la primera descarga espera a que se pinte la portada.
    const notBefore = getSnapshotMeta() ? Date.now() + 1500 : 0
    let hide = 0
    const run = async () => {
      if (busy || document.visibilityState !== 'visible' || Date.now() - last < 15_000 || Date.now() < notBefore) return
      busy = true
      last = Date.now()
      setState('syncing')
      try {
        const { updated } = await syncSnapshot()
        if (updated) {
          await qc.invalidateQueries()
          setState('updated')
          clearTimeout(hide)
          hide = setTimeout(() => setState('idle'), 2200)
        } else setState('idle')
      } catch {
        setState('idle') // sin red: se sigue mostrando lo que ya hay en el dispositivo
      } finally {
        busy = false
      }
    }
    // Al abrir: primero se pinta lo que ya hay en el móvil y la descarga va justo después
    // (si no hay nada guardado todavía, se descarga ya).
    const first = notBefore ? setTimeout(run, 1600) : (run(), 0)
    const onVisible = () => document.visibilityState === 'visible' && run()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', run)
    window.addEventListener('focus', run)
    const id = setInterval(run, 10 * 60 * 1000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', run)
      window.removeEventListener('focus', run)
      clearInterval(id)
      clearTimeout(hide)
      clearTimeout(first)
    }
  }, [qc])
  return state
}
