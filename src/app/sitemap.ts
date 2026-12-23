import type { MetadataRoute } from 'next'
import type { Article, Media } from '@/payload-types'
import { SITE_URL, TOPIC_MIN_STORIES, articleUrl, authorUrl, categoryUrl, getPayloadClient, iso, topicUrl } from '@/lib/site'
import { mediaUrl } from '@/lib/schema'

export const revalidate = 600

/** Indexable = published, not marked noindex, and not canonicalised to another site (syndicated copy). */
const indexable = (a: Article) => !a.noindex && !a.canonicalUrl

// Canonical, indexable, 200-status URLs only (no empty categories / authors, no topics under TOPIC_MIN_STORIES – those pages are noindex).
// Article entries carry their main photo (image sitemap) and the real modified date.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const [cats, arts, authors, pages, stories] = await Promise.all([
    payload.find({ collection: 'categories', limit: 500, depth: 0, pagination: false }),
    payload.find({ collection: 'articles', limit: 5000, depth: 1, where: { _status: { equals: 'published' }, noindex: { not_equals: true } }, sort: '-publishedAt', pagination: false }),
    payload.find({ collection: 'authors', limit: 500, depth: 0, pagination: false, where: { isDesk: { not_equals: true } } }),
    payload.find({ collection: 'pages', limit: 100, depth: 0, pagination: false, where: { _status: { equals: 'published' } } }),
    payload.find({ collection: 'web-stories', limit: 500, depth: 1, pagination: false, where: { _status: { equals: 'published' } } }),
  ])
  const list = arts.docs.filter(indexable)
  const date = (a: Article) => iso(a.modifiedAt ?? a.publishedAt ?? a.updatedAt)
  const newestFor = (test: (a: Article) => boolean) => list.find(test)
  const catId = (c: unknown) => (c && typeof c === 'object' ? (c as { id: number }).id : c)

  const out: MetadataRoute.Sitemap = [{ url: SITE_URL, lastModified: list[0] ? date(list[0]) : undefined, changeFrequency: 'hourly', priority: 1 }]
  for (const c of cats.docs) {
    const newest = newestFor((a) => catId(a.category) === c.id || (a.additionalCategories ?? []).some((x) => catId(x) === c.id))
    if (newest) out.push({ url: categoryUrl(c.slug), lastModified: date(newest), changeFrequency: 'hourly', priority: 0.7 })
  }
  for (const a of list) {
    const c = typeof a.category === 'object' ? a.category : null
    if (!c) continue
    const img = mediaUrl(a.heroImage as Media | null)
    out.push({ url: articleUrl(c.slug, a.slug), lastModified: date(a), priority: 0.8, ...(img ? { images: [img] } : {}) })
  }
  for (const au of authors.docs) {
    const newest = newestFor((a) => catId(a.author) === au.id)
    if (newest) out.push({ url: authorUrl(au.slug), lastModified: date(newest), changeFrequency: 'weekly', priority: 0.3 })
  }
  // Topic pages: only topics with enough indexable stories (the same threshold that makes the page indexable).
  const topics = new Map<string, { n: number; newest: Article }>()
  for (const a of list) for (const t of a.tags ?? []) {
    const slug = typeof t === 'object' && t?.slug ? t.slug : null
    if (!slug) continue
    const e = topics.get(slug)
    if (e) e.n++
    else topics.set(slug, { n: 1, newest: a })
  }
  for (const [slug, { n, newest }] of topics) if (n >= TOPIC_MIN_STORIES) out.push({ url: topicUrl(slug), lastModified: date(newest), changeFrequency: 'daily', priority: 0.5 })
  for (const p of pages.docs) out.push({ url: `${SITE_URL}/page/${p.slug}`, lastModified: iso(p.updatedAt), changeFrequency: 'yearly', priority: 0.3 })
  for (const st of stories.docs) {
    const img = mediaUrl(st.cover as Media | null)
    out.push({ url: `${SITE_URL}/web-stories/${st.slug}`, lastModified: iso(st.updatedAt), priority: 0.4, ...(img ? { images: [img] } : {}) })
  }
  return out
}
