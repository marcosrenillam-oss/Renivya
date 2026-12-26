import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowLeft, Languages, Share2 } from 'lucide-react'
import CategoryChip from '@/components/story/CategoryChip'
import CountryFlags from '@/components/story/CountryFlags'
import EditorialStory from '@/components/story/EditorialStory'
import FeedError from '@/components/story/FeedError'
import Notice from '@/components/common/Notice'
import { getHeadline as getHeadlineText } from '@/lib/headline'
import SaveButton from '@/components/story/SaveButton'
import ListenButton from '@/components/reading/ListenButton'
import ClippingButton from '@/components/reading/ClippingButton'
import ReadingProgress from '@/components/reading/ReadingProgress'
import { markRead } from '@/lib/preferences'
import NextStory from '@/components/story/NextStory'
import StoryMiniMap from '@/components/story/StoryMiniMap'
import OriginalLinks from '@/components/story/OriginalLinks'
import { useStoryNeighbors, useStorySwipe } from '@/hooks/useStorySwipe'
import SourceRow from '@/components/story/SourceRow'
import StoryBreakdown from '@/components/story/StoryBreakdown'
import { StoryPhoto } from '@/components/front/NewsRow'
import Fold from '@/components/story/Fold'
import StoryStateBadge from '@/components/story/StoryStateBadge'
import StoryTimeline from '@/components/story/StoryTimeline'
import { toast } from '@/components/ui/use-toast'
import {
  getStory, listStoryMedia, listStorySources, listStoryUpdates, queryKeys,
} from '@/lib/dataService'
import { formatDateTime, readingMinutes } from '@/lib/format'
import { getStoryImage } from '@/lib/storyImage'
import { FollowButton, HeadlinesCompare, KnowBox, RelatedStories, UpdatedLine } from '@/components/story/StoryExtras'
import { useFollowing } from '@/lib/follow'
import { useEffect, useRef } from 'react'
import { getLanguageName } from '@/lib/languages'
import { contentLanguage, storyInLocale } from '../../engine/translation.js'
import { useI18n } from '@/lib/i18n/I18nContext'

/** Mientras carga: la silueta de la página (antetítulo, titular, entradilla, foto y columnas). */
function DetailSkeleton() {
  return (
    <div aria-hidden="true" className="safe-x mx-auto max-w-3xl pt-8">
      <div className="rule-thick" />
      <div className="skeleton mt-2 h-3 w-24" />
      <div className="skeleton mt-4 h-9 w-full" />
      <div className="skeleton mt-2 h-9 w-4/5" />
      <div className="skeleton mt-5 h-4 w-full" />
      <div className="skeleton mt-2 h-4 w-11/12" />
      <div className="skeleton mt-6 aspect-[3/2] w-full" />
      <div className="mt-6 grid grid-cols-2 gap-4">
        {[0, 1].map((c) => (
          <div key={c} className="space-y-2">
            {[100, 96, 100, 88, 94].map((w, i) => (
              <div key={i} className="skeleton h-3" style={{ width: `${w}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function StoryDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { t, locale } = useI18n()
  const { scrollY } = useScroll()
  const heroY = useTransform(scrollY, [0, 600], [0, -30])

  const storyQ = useQuery({ queryKey: queryKeys.story(id), queryFn: () => getStory(id), retry: false })
  const { markSeen } = useFollowing()
  useEffect(() => {
    if (!storyQ.data) return
    markSeen(storyQ.data)
    markRead(storyQ.data.id)
  }, [storyQ.data, markSeen])
  const articleRef = useRef(null)
  const neighbors = useStoryNeighbors(id)
  useStorySwipe(articleRef, neighbors)
  const sourcesQ = useQuery({ queryKey: queryKeys.storySources(id), queryFn: () => listStorySources(id), enabled: storyQ.isSuccess })
  const updatesQ = useQuery({ queryKey: queryKeys.storyUpdates(id), queryFn: () => listStoryUpdates(id), enabled: storyQ.isSuccess })
  const mediaQ = useQuery({ queryKey: queryKeys.storyMedia(id), queryFn: () => listStoryMedia(id), enabled: storyQ.isSuccess })

  if (storyQ.isLoading) return <DetailSkeleton />
  if (storyQ.isError) {
    const notFound = (storyQ.error?.status ?? storyQ.error?.response?.status) === 404
    return (
      <div className="safe-x mx-auto max-w-xl pt-10">
        {notFound ? (
          <Notice kicker={t('notice.story')} title={t('story.notFound')} action={t('notFound.home')} to="/" />
        ) : (
          <FeedError onRetry={storyQ.refetch} />
        )}
      </div>
    )
  }

  // La historia se lee entera en el idioma del lector (original o traducción completa), nunca mezclada.
  const story = storyInLocale(storyQ.data, locale)
  if (!story) {
    return (
      <div className="safe-x mx-auto max-w-xl pt-10">
        <Notice kicker={t('notice.story')} title={t('story.notAvailable')} action={t('notFound.home')} to="/" />
      </div>
    )
  }
  const isTranslated = story.is_translated
  const original = contentLanguage(storyQ.data)
  const image = getStoryImage(story, mediaQ.data || [])
  const minutes = readingMinutes(story.summary, story.body)

  async function onShare() {
    // La página de la noticia con vista previa (titular, entradilla y foto) para el chat.
    const url = `${window.location.origin}${import.meta.env.BASE_URL}story/${story.id}/`
    try {
      if (navigator.share) await navigator.share({ title: story.title, url })
      else {
        await navigator.clipboard.writeText(url)
        toast({ title: t('story.linkCopied') })
      }
    } catch {
      /* el usuario canceló */
    }
  }

  return (
    <>
    <ReadingProgress targetRef={articleRef} minutes={minutes} />
    <article ref={articleRef} className="relative mx-auto max-w-6xl lg:max-w-none touch-pan-y touch-pinch-zoom">
      <header className="safe-x mx-auto max-w-3xl pt-2 lg:max-w-none">
        <button onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))} className="mb-3 inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {t('story.back')}
        </button>
        <div className="rule-thick" />
        <div className="flex flex-wrap items-center gap-2 py-1.5">
          <CategoryChip category={story.category} className="!text-foreground" />
          <StoryStateBadge story={story} />
        </div>
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="border-t border-foreground pt-3 font-display text-[34px] font-black leading-[1.05] tracking-[-0.015em] lg:text-[58px]">
          {getHeadlineText(story)}
        </motion.h1>
        <p className="mt-3 font-serif-text text-[1.2rem] italic leading-[1.5] text-foreground/85">{story.summary}</p>
        <UpdatedLine story={story} />
        {storyQ.data?.offline && <p className="mt-2 border-l-2 border-foreground pl-2.5 font-serif-text text-[13.5px] italic text-muted-foreground">{t('read.offlineCopy')}</p>}
        {story.image_url && (
          <figure className="mt-5 overflow-hidden">
            <motion.div style={{ y: heroY }} className="overflow-hidden">
              <StoryPhoto story={story} eager transition className="aspect-[3/2] w-full object-cover lg:max-h-[65vh] [filter:grayscale(0.1)_contrast(1.05)]" />
            </motion.div>
            {(image?.credit || image?.sourceName) && <figcaption className="mt-1.5 border-b border-foreground/30 pb-1.5 text-[11px] italic text-muted-foreground">{t('story.imageCredit', { credit: image.credit || image.sourceName })}</figcaption>}
          </figure>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-foreground py-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted-foreground">
            <time dateTime={story.published_at}>{formatDateTime(story.published_at, locale)}</time>
            <span aria-hidden="true">·</span>
            <span>{t('story.readingTime', { min: minutes })}</span>
            <span aria-hidden="true">·</span>
            <span>{story.source_count === 1 ? t('story.sourcesOne') : t('story.sources', { count: story.source_count })}</span>
            {(story.countries || []).length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <CountryFlags countries={story.countries} max={4} withNames />
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SaveButton storyId={story.id} withLabel />
            <FollowButton story={story} />
            <ListenButton story={story} />
            <ClippingButton story={story} />
            <button onClick={onShare} className="inline-flex items-center gap-1.5 border border-foreground/40 px-3 py-1.5 text-xs font-medium text-foreground/80">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              {t('story.share')}
            </button>
          </div>
        </div>

        <StoryBreakdown story={story} className="mt-4" />
        <OriginalLinks story={story} />
        <KnowBox story={story} />

        {isTranslated && (
          <div className="mt-4 flex flex-wrap items-center gap-2 font-serif-text text-[14px] italic text-muted-foreground">
            <Languages className="h-4 w-4" aria-hidden="true" />
            <span>{t('story.translated', { language: getLanguageName(original, locale).toLowerCase() })}</span>
          </div>
        )}
        {story.insufficient_info && <p className="mt-4 border-l-2 border-foreground pl-3 font-serif-text text-[14px] italic text-muted-foreground">{t('story.insufficient')}</p>}
        {story.has_corrections && <p className="mt-4 border-l-2 border-destructive pl-3 font-serif-text text-[14px] italic">{t('story.correction')}</p>}
      </header>

      <div className="safe-x mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-12">
        <div className="mx-auto w-full max-w-3xl lg:max-w-none">
          <EditorialStory
            story={story}
            hideKeyPoints
            folds={
              <>
                <HeadlinesCompare story={story} sources={sourcesQ.data || []} />
                {((story.timeline || []).length > 0 || (updatesQ.data || []).length > 0) && (
                  <Fold id="timeline" title={(story.timeline || []).length ? t('story.timeline') : t('story.history')} count={(story.timeline || []).length + (updatesQ.data || []).length}>
                    <StoryTimeline events={story.timeline} updates={updatesQ.data || []} />
                  </Fold>
                )}
                {(sourcesQ.data || []).length > 0 && (
                  <Fold id="sources" title={t('story.sourceList')} count={sourcesQ.data.length} hint={[...new Set(sourcesQ.data.map((x) => x.source_name))].slice(0, 4).join(' · ')}>
                    <ul className="divide-y">
                      {sourcesQ.data.map((s) => (
                        <SourceRow key={s.id} source={s} />
                      ))}
                    </ul>
                  </Fold>
                )}
              </>
            }
          />
        </div>

        <aside className="space-y-8 lg:sticky lg:top-32 lg:self-start">
          <StoryMiniMap story={story} />
          <RelatedStories story={story} />
          <NextStory story={neighbors.next} />
        </aside>
      </div>
    </article>
    </>
  )
}
