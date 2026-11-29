import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listStories, queryKeys, STORY_SORT } from '@/lib/dataService'
import { useI18n } from '@/lib/i18n/I18nContext'
import { useAuth } from '@/lib/AuthContext'
import { storyInLocale } from '../../../engine/translation.js'
import { storyCountries, storyInEdition } from '../../../engine/editions.js'
import { mergeNearDuplicates } from '../../../engine/dedupe.js'
import { hiddenSections, inHiddenSection } from '@/lib/preferences'

export { storyInEdition, storyCountries }

/** Orden de portada: relevancia, con un ligero empuje a lo más reciente. */
export function frontRank(story, now = Date.now()) {
  const at = Date.parse(story.updated_date || story.published_at || '') || now
  const hours = Math.max(0, (now - at) / 3_600_000)
  return (story.renivya_score ?? 0) * (1 / (1 + hours / 36)) + (story.is_breaking ? 12 : 0)
}

export function byFront(a, b) {
  return frontRank(b) - frontRank(a) || String(a.id).localeCompare(String(b.id))
}

// Preparar las historias (idioma, tipografía, duplicados) es caro con cientos de ellas: se hace
// una sola vez por versión de los datos y se comparte entre todas las pantallas que las usan.
let prepared = { data: null, locale: null, hidden: null, stories: [] }
function prepare(data, locale, hidden) {
  if (prepared.data === data && prepared.locale === locale && prepared.hidden === hidden) return prepared.stories
  const stories = mergeNearDuplicates((data || []).map((s) => storyInLocale(s, locale)).filter((s) => s && !inHiddenSection(s, hidden)))
  prepared = { data, locale, hidden, stories }
  return stories
}
let editionCache = { stories: null, edition: null, out: [] }
function forEdition(stories, edition) {
  if (editionCache.stories === stories && editionCache.edition === edition) return editionCache.out
  const out = stories.filter((s) => storyInEdition(s, edition)).sort(byFront)
  editionCache = { stories, edition, out }
  return out
}

/**
 * Todas las historias vivas, ya en el idioma del lector. Las que no están enteras en ese
 * idioma (ni original ni traducción) no aparecen: nunca se mezclan idiomas.
 */
export function useNews() {
  const { locale } = useI18n()
  const hidden = hiddenSections.use()
  const q = useQuery({
    queryKey: queryKeys.stories({ scope: 'all' }),
    queryFn: () => listStories({ sort: STORY_SORT.score, limit: 1000 }),
    staleTime: 60_000,
  })
  // Las secciones que el lector ha ocultado no aparecen (salvo en la búsqueda).
  const stories = useMemo(() => prepare(q.data, locale, hidden), [q.data, locale, hidden])
  return { ...q, stories, total: q.data?.length ?? 0 }
}

/** País de la edición del lector (por defecto España). */
export function useEdition() {
  const { user } = useAuth()
  return user?.country || 'ES'
}

/** Historias de la edición del lector (su prensa + lo que ocurre en su país), en orden de portada. */
export function useEditionNews() {
  const edition = useEdition()
  const news = useNews()
  const stories = useMemo(() => forEdition(news.stories, edition), [news.stories, edition])
  return { ...news, edition, stories }
}
