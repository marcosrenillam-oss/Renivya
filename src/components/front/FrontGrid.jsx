import { Link } from 'react-router-dom'
import FeatureCard from '@/components/front/FeatureCard'
import NewsRow, { StoryPhoto } from '@/components/front/NewsRow'
import { useI18n } from '@/lib/i18n/I18nContext'
import { getCategoryLabel } from '@/lib/categories'
import { formatRelativeTime } from '@/lib/format'
import { getStoryImage } from '@/lib/storyImage'
import { openStory } from '@/lib/storyTransition'
import { pullQuote, sourceNames } from '@/components/front/storyText'
import { useNavigate } from 'react-router-dom'

/** Media columna: foto arriba, sección y titular (para las parejas a dos columnas). */
function HalfCard({ story }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  return (
    <Link to={`/story/${story.id}`} onClick={(e) => openStory(e, navigate, story.id)} className="block py-4 active:opacity-70">
      <StoryPhoto story={story} className="mb-2 aspect-[4/3] w-full object-cover" />
      <p className={story.is_breaking ? 'kicker !text-destructive' : 'kicker'}>{story.is_breaking ? t('home.breaking') : getCategoryLabel(story.category, t)}</p>
      <h3 className="mt-0.5 font-display text-[17px] font-bold leading-[1.15]">{story.title}</h3>
      <p className="mt-1 text-[11px] italic text-muted-foreground">{sourceNames(story)[0]}</p>
    </Link>
  )
}

/** «En breve»: tres titulares de solo texto en un recuadro de rayas. */
function Briefs({ stories }) {
  const { t } = useI18n()
  return (
    <div className="my-4 border-y-[3px] border-double border-foreground py-2">
      <p className="text-center text-[11px] font-bold uppercase tracking-[0.24em]">{t('home.briefs')}</p>
      <ul className="mt-1 divide-y divide-foreground/30">
        {stories.map((s) => (
          <li key={s.id}>
            <Link to={`/story/${s.id}`} className="flex items-baseline gap-2 py-2 active:opacity-60">
              <span className="text-[9px]">■</span>
              <span className="flex-1">
                <span className="font-display text-[15.5px] font-bold leading-tight">{s.title}</span>
                <span className="ml-1.5 whitespace-nowrap text-[11px] italic text-muted-foreground">{formatRelativeTime(s.updated_date || s.published_at)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** «La imagen»: una foto a todo el ancho, con su titular debajo como pie. */
function PhotoBlock({ story }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  return (
    <Link to={`/story/${story.id}`} onClick={(e) => openStory(e, navigate, story.id)} className="-mx-4 block lg:mx-0 border-t border-foreground pt-4 active:opacity-80">
      <p className="kicker px-4 text-foreground lg:px-0">{t('home.photo')}</p>
      <StoryPhoto story={story} className="mt-2 aspect-[4/3] w-full object-cover [filter:grayscale(0.15)_contrast(1.06)]" />
      <p className="px-4 pb-4 pt-2 lg:px-0 font-display text-[20px] font-bold italic leading-snug">{story.title}</p>
    </Link>
  )
}

/** «La frase»: una cita destacada de una noticia del día, con comillas grandes. */
function QuoteBlock({ story, quote }) {
  const { t } = useI18n()
  return (
    <Link to={`/story/${story.id}`} className="my-4 block border-y-[3px] border-double border-foreground px-2 py-5 text-center active:opacity-70">
      <p className="kicker text-muted-foreground">{t('home.quote')}</p>
      <p className="mt-2 font-display text-[23px] italic leading-snug">
        <span className="mr-0.5 font-black">«</span>
        {quote}
        <span className="ml-0.5 font-black">»</span>
      </p>
      <p className="mx-auto mt-3 max-w-xs text-[12px] text-muted-foreground">— {story.title}</p>
    </Link>
  )
}

/**
 * Resto de la portada maquetado como un periódico: se alternan una gran noticia a todo el
 * ancho, una pareja a dos columnas, un recuadro de breves y columnas normales.
 */
export default function FrontGrid({ stories }) {
  const blocks = []
  const queue = [...stories]
  const take = (pred) => {
    const i = queue.findIndex(pred)
    return i === -1 ? null : queue.splice(i, 1)[0]
  }
  const hasPhoto = (s) => Boolean(getStoryImage(s))
  const rows = (n) => {
    for (const s of queue.splice(0, n)) blocks.push(<div key={`r${s.id}`} className="border-t border-foreground"><NewsRow story={s} /></div>)
  }
  // Ritmo de periódico: gran noticia · pareja · breves · imagen · filas · frase · filas…
  const PATTERN = ['feature', 'pair', 'briefs', 'photo', 'rows2', 'quote', 'rows3']
  let step = 0
  let guard = 0
  while (queue.length && guard++ < 500) {
    const kind = PATTERN[step % PATTERN.length]
    step++
    if (kind === 'feature') {
      const s = take(hasPhoto) || queue.shift()
      blocks.push(<div key={`f${s.id}`} className="border-t border-foreground"><FeatureCard story={s} /></div>)
    } else if (kind === 'pair') {
      if (queue.filter(hasPhoto).length < 2) continue
      const a = take(hasPhoto)
      const b = take(hasPhoto)
      blocks.push(
        <div key={`p${a.id}`} className="grid grid-cols-2 border-t border-foreground">
          <div className="pr-3">
            <HalfCard story={a} />
          </div>
          <div className="border-l border-foreground/40 pl-3">
            <HalfCard story={b} />
          </div>
        </div>
      )
    } else if (kind === 'briefs') {
      if (queue.length < 4) continue
      blocks.push(<Briefs key={`b${queue[0].id}`} stories={queue.splice(0, 4)} />)
    } else if (kind === 'photo') {
      const s = take(hasPhoto)
      if (s) blocks.push(<PhotoBlock key={`i${s.id}`} story={s} />)
    } else if (kind === 'quote') {
      const s = take((x) => pullQuote(x))
      if (s) blocks.push(<QuoteBlock key={`q${s.id}`} story={s} quote={pullQuote(s)} />)
    } else if (kind === 'rows2') rows(2)
    else rows(3)
  }
  // Los primeros bloques se pintan ya; el resto, al acercarse (desplazamiento fino en móviles).
  // «La imagen» sale a sangre (márgenes negativos) y no se envuelve: la contención la recortaría.
  // En el ordenador, columnas que se rellenan sin huecos (en el móvil, una debajo de otra).
  return <div className="lg:columns-3 lg:gap-x-8 xl:columns-4 2xl:columns-5 lg:[column-rule:1px_solid_hsl(var(--foreground)/0.25)] lg:[&>*]:break-inside-avoid lg:[&_.cv-auto]:[content-visibility:visible]">{blocks.map((b, i) => (i < 3 || String(b.key).startsWith('i') ? b : <div key={b.key} className="cv-auto">{b}</div>))}</div>
}
