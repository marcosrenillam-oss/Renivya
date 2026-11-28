import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { client } from '@/api/client'
import { useAuth } from '@/lib/AuthContext'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCountryName } from '@/lib/countries'
import { formatDate } from '@/lib/format'
import { storyInLocale } from '../../../engine/translation.js'
import { storyInEdition } from '../../../engine/editions.js'

const TOTAL_MS = 2300
const LETTERS = 'Renivya'.split('')
const INK = [0.16, 1, 0.3, 1]

/** Los tres titulares que abren hoy la edición del lector (si ya hay noticias en el móvil). */
function useTodayHeadlines(edition, locale) {
  const [lines, setLines] = useState(null)
  useEffect(() => {
    let alive = true
    client.entities.Story.list('-renivya_score', 120)
      .then((rows) => {
        const top = rows
          .filter((s) => s.status !== 'archived' && storyInEdition(s, edition))
          .map((s) => storyInLocale(s, locale))
          .filter(Boolean)
          .slice(0, 3)
          .map((s) => ({ id: s.id, title: s.title, breaking: s.is_breaking }))
        if (alive) setLines(top)
      })
      .catch(() => alive && setLines([]))
    return () => {
      alive = false
    }
  }, [edition, locale])
  return lines
}

/**
 * Pantalla de carga "La rotativa": la cabecera se estampa letra a letra, se traza el filete,
 * y los titulares reales de hoy salen de la imprenta uno a uno. Después la hoja se retira
 * hacia arriba y descubre la portada. Un toque la salta.
 */
export default function SplashScreen({ onDone }) {
  const { t, locale } = useI18n()
  const { user } = useAuth()
  const edition = user?.country || 'ES'
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const headlines = useTodayHeadlines(edition, locale)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    const out = setTimeout(() => setLeaving(true), reduced ? 250 : TOTAL_MS - 450)
    return () => clearTimeout(out)
  }, [reduced])

  const date = formatDate(new Date(), locale, locale === 'en' ? 'dddd, D MMMM' : 'dddd, D [de] MMMM')
  // Sin noticias todavía (primera vez): líneas de imprenta en lugar de titulares.
  const rows = headlines?.length ? headlines : [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

  return (
    <motion.div
      className="grain fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-background px-7 pb-16 text-foreground"
      initial={false}
      animate={leaving ? { y: '-104%' } : { y: 0 }}
      transition={{ duration: reduced ? 0.2 : 0.5, ease: [0.7, 0, 0.84, 0] }}
      onAnimationComplete={() => leaving && onDone()}
      onClick={() => setLeaving(true)}
      aria-hidden="true"
    >
      <div className="w-full max-w-[380px]">
        {/* Filete superior */}
        <motion.div
          className="h-[4px] origin-left bg-foreground"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: reduced ? 0 : 0.5, ease: INK }}
        />

        {/* Cabecera estampada letra a letra */}
        <h1 className="flex justify-center pb-1 pt-3 font-masthead text-[68px] leading-none">
          {LETTERS.map((ch, i) => (
            <motion.span
              key={i}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.9, y: -10, filter: 'blur(8px)' }}
              animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ delay: reduced ? 0 : 0.12 + i * 0.055, duration: reduced ? 0.15 : 0.34, ease: INK }}
              className="inline-block"
            >
              {ch}
            </motion.span>
          ))}
        </h1>

        {/* Filete doble y fecha */}
        <motion.div
          className="origin-center border-y border-foreground py-[2px]"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: reduced ? 0 : 0.55, duration: reduced ? 0 : 0.45, ease: INK }}
        >
          <div className="h-px bg-foreground/60" />
        </motion.div>
        <motion.p
          className="mt-2 flex justify-between gap-3 whitespace-nowrap text-[10.5px] font-bold uppercase tracking-[0.16em]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: reduced ? 0 : 0.8, duration: 0.3 }}
        >
          <span>{date}</span>
          <span className="text-muted-foreground">{t('splash.edition', { country: getCountryName(edition, locale) })}</span>
        </motion.p>

        {/* Los titulares de hoy salen de la rotativa */}
        <div className="mt-5 space-y-3 border-t border-foreground pt-3">
          {rows.map((row, i) => (
            <motion.div
              key={row.id}
              className="relative"
              initial={{ clipPath: 'inset(0 100% 0 0)' }}
              animate={{ clipPath: 'inset(0 0% 0 0)' }}
              transition={{ delay: reduced ? 0 : 1.0 + i * 0.17, duration: reduced ? 0 : 0.42, ease: [0.45, 0, 0.2, 1] }}
            >
              {row.title ? (
                <p className={i === 0 ? 'line-clamp-3 font-display text-[26px] font-black leading-[1.08]' : 'line-clamp-2 font-display text-[15.5px] font-bold leading-snug'}>
                  {row.breaking && <span className="mr-1.5 align-middle text-[10px] font-bold uppercase tracking-[0.14em] text-destructive">{t('story.breaking')}</span>}
                  {row.title}
                </p>
              ) : (
                <div className="space-y-1.5">
                  <div className={i === 0 ? 'h-[14px] w-full bg-foreground/80' : 'h-[9px] w-full bg-foreground/55'} />
                  <div className={i === 0 ? 'h-[14px] w-3/4 bg-foreground/80' : 'h-[9px] w-2/3 bg-foreground/55'} />
                </div>
              )}
              {i < rows.length - 1 && <div className="mt-3 h-px bg-foreground/30" />}
            </motion.div>
          ))}
        </div>

        {/* El rodillo: un brillo de tinta fresca que barre la hoja */}
        {!reduced && (
          <motion.div
            className="pointer-events-none absolute inset-y-0 left-0 w-[45%] bg-gradient-to-r from-transparent via-foreground/[0.06] to-transparent"
            initial={{ x: '-120%' }}
            animate={{ x: '330%' }}
            transition={{ delay: 1.0, duration: 0.9, ease: 'easeInOut' }}
          />
        )}
      </div>
    </motion.div>
  )
}
