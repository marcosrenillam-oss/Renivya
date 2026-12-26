import { AnimatePresence, motion } from 'framer-motion'
import { ChevronsUpDown, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { useI18n } from '@/lib/i18n/I18nContext'
import { cycleRate, cycleVoice, nextStory, pause, rankedVoices, resume, skip, stop, useNarrator } from '@/lib/narrator'
import { haptic } from '@/lib/haptics'

const fmtRate = (r) => `${String(r).replace('.', ',')}×`

/**
 * Mini reproductor fijo sobre la barra inferior mientras suena una noticia:
 * qué parte se está contando, avance, párrafo anterior/siguiente, velocidad y voz.
 */
export default function ListenPlayer() {
  const { t, locale } = useI18n()
  const n = useNarrator()
  const open = n.status !== 'idle' && n.segments.length > 0
  const seg = n.segments[n.index]
  const audio = n.mode === 'audio'
  const progress = !open ? 0 : audio && n.duration ? Math.min(1, n.elapsed / n.duration) : (n.index + 1) / n.segments.length
  const voices = open && !audio ? rankedVoices(locale) : []
  const voiceName = audio ? t('listen.renivyaVoice') : (n.voice || '').replace(/\s*\(.*\)\s*/g, '').replace(/\b(premium|enhanced|mejorada?)\b/gi, '').trim()
  const tap = (fn) => () => {
    haptic()
    fn()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="region"
          aria-label={t('listen.player')}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-x-0 z-40 px-3"
          style={{ bottom: 'calc(env(safe-area-inset-bottom) + 64px)' }}
        >
          <div className="mx-auto max-w-xl border-2 border-foreground bg-background shadow-[4px_4px_0_hsl(var(--foreground)/0.9)]">
            <div className="h-[3px] bg-foreground/15">
              <div className={audio ? "h-full bg-destructive transition-[width] duration-300 ease-linear" : "h-full bg-destructive transition-[width] duration-500 ease-out"} style={{ width: `${progress * 100}%` }} />
            </div>
            <div className="flex items-center gap-1 py-1.5 pl-3 pr-1">
              <div className="min-w-0 flex-1">
                <p className="kicker truncate text-destructive">{n.queue ? t('brief.position', { pos: n.queue.pos, total: n.queue.total }) : seg?.label}</p>
                {n.queue ? (
                  <p className="truncate font-serif-text text-[13px] italic text-muted-foreground">{n.queue.title}</p>
                ) : (
                <button
                  type="button"
                  onClick={tap(cycleVoice)}
                  disabled={voices.length < 2}
                  title={t('listen.voiceTip')}
                  aria-label={t('listen.voice')}
                  className="flex max-w-full items-center gap-1 text-left font-serif-text text-[13px] italic text-muted-foreground disabled:cursor-default"
                >
                  <span className="truncate">{voiceName || t('read.listen')}</span>
                  {voices.length > 1 && <ChevronsUpDown className="h-3 w-3 shrink-0" aria-hidden="true" />}
                </button>
                )}
              </div>
              {n.queue && n.queue.pos < n.queue.total && (
                <button type="button" onClick={tap(nextStory)} className="h-11 shrink-0 px-1 text-[11px] font-bold uppercase tracking-[0.1em] text-destructive">
                  {t('brief.next')}
                </button>
              )}
              <button type="button" onClick={tap(cycleRate)} aria-label={t('listen.speed')} className="h-11 min-w-[44px] px-1 text-[12px] font-bold tabular-nums">
                {fmtRate(n.rate)}
              </button>
              <button type="button" onClick={tap(() => skip(-1))} aria-label={t('listen.prev')} className="flex h-11 w-10 items-center justify-center">
                <SkipBack className="h-[18px] w-[18px]" />
              </button>
              <button
                type="button"
                onClick={tap(n.status === 'playing' ? pause : resume)}
                aria-label={n.status === 'playing' ? t('read.pause') : t('read.resume')}
                className="flex h-11 w-11 items-center justify-center bg-foreground text-background"
              >
                {n.status === 'playing' ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              </button>
              <button type="button" onClick={tap(() => skip(1))} aria-label={t('listen.next')} className="flex h-11 w-10 items-center justify-center">
                <SkipForward className="h-[18px] w-[18px]" />
              </button>
              <button type="button" onClick={tap(stop)} aria-label={t('read.stop')} className="flex h-11 w-9 items-center justify-center text-muted-foreground">
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
