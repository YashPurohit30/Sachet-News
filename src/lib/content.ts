import type { Article, Author, Category, Media } from '@/payload-types'
import { istDayStart } from './flash'
import { getPayloadClient } from './site'

export const STATE_SLUGS = ['uttar-pradesh', 'madhya-pradesh', 'delhi-ncr', 'uttarakhand', 'bihar', 'haryana']
/** Order of the category blocks on the home page (client request 2026-12-03). */
export const HOME_BLOCKS = ['world', 'india', 'crime', 'utility', 'politics', 'sports', 'entertainment', 'business']

const COLORS: [string, string][] = [['#1d3557', '#e63946'], ['#264653', '#2a9d8f'], ['#3a0ca3', '#4cc9f0'], ['#6a4c93', '#ff595e'], ['#14213d', '#fca311'], ['#003049', '#d62828'], ['#2b2d42', '#8d99ae'], ['#5f0f40', '#fb8b24'], ['#1b4332', '#74c69d'], ['#03045e', '#00b4d8'], ['#7f5539', '#ddb892'], ['#432818', '#bb9457'], ['#7b2cbf', '#ff9e00']]

/** Plain, serialisable story summary passed to components (including client components). */
export type Card = {
  id: number
  title: string
  summary: string
  href: string
  cat: string
  catSlug: string
  /** primary + additional category slugs (for home state tabs / blocks) */
  cats: string[]
  /** Lead position (featuredRank), 99 when not set */
  rank: number
  author: string
  /** Author page, or null when the writer's name is hidden on the story */
  authorHref: string | null
  live: boolean
  breaking: boolean
  trending: boolean
  featured: boolean
  video: boolean
  at: string
  img: string | null
  /** bigger photo for the home lead story (1280 px), falls back to the card photo */
  imgBig: string | null
  alt: string
  a: string
  b: string
}

export function toCard(art: Article): Card | null {
  const c = typeof art.category === 'object' ? (art.category as Category) : null
  if (!c) return null
  const au = typeof art.author === 'object' ? (art.author as Author) : null
  const m = typeof art.heroImage === 'object' ? (art.heroImage as Media | null) : null
  const [a, b] = COLORS[art.id % COLORS.length]
  return {
    id: art.id, title: art.title, summary: art.summary ?? art.title, href: `/${c.slug}/${art.slug}`, cat: c.name, catSlug: c.slug,
    cats: [c.slug, ...(art.additionalCategories ?? []).flatMap((x) => (typeof x === 'object' && x ? [x.slug] : []))], rank: art.featuredRank ?? 99,
    author: art.hideAuthor ? 'सचेत टुडे डेस्क' : au?.name ?? '', authorHref: !art.hideAuthor && au?.slug ? `/author/${au.slug}` : null, live: art.type === 'live' && !art.liveEnded, breaking: !!art.breaking, trending: !!art.trending, featured: !!art.featured,
    video: !!art.videoUrl, at: art.publishedAt ?? art.createdAt, img: m?.sizes?.card?.url || m?.url || null, imgBig: m?.sizes?.hero?.url || m?.url || null, alt: m?.alt ?? '', a, b,
  }
}

export async function getCategories(): Promise<Category[]> {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'categories', sort: 'order', limit: 100, depth: 0, pagination: false })).docs
}

export async function getSettings() {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 1 })
}

export async function getLatest(limit = 60): Promise<Card[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 2, limit, sort: '-publishedAt', where: { _status: { equals: 'published' } } })
  return docs.map(toCard).filter((x): x is Card => !!x)
}

/** Display Order stories (Admin → Display Order), in their order, however old they are: the only stories at the top of the home page. */
export async function getDisplayOrder(limit = 20): Promise<Card[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 2, limit, sort: 'featuredRank', where: { _status: { equals: 'published' }, featured: { equals: true } } })
  return docs.map(toCard).filter((x): x is Card => !!x)
}

export async function getBreaking(limit = 8): Promise<Card[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 2, limit, sort: '-publishedAt', where: { _status: { equals: 'published' }, breaking: { equals: true } } })
  return docs.map(toCard).filter((x): x is Card => !!x)
}

/** Today's News Flash headlines (India time), newest first. */
export async function getFlashes(limit = 8) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'news-flashes', depth: 0, limit, sort: '-createdAt', where: { createdAt: { greater_than_equal: istDayStart() } }, overrideAccess: true })
  return docs.map((d) => ({ id: d.id, headline: d.headline, createdAt: d.createdAt }))
}

export async function getLiveCount(): Promise<number> {
  const payload = await getPayloadClient()
  return (await payload.count({ collection: 'articles', where: { _status: { equals: 'published' }, type: { equals: 'live' }, liveEnded: { not_equals: true } } })).totalDocs
}
