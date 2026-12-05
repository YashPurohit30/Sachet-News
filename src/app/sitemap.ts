import type { MetadataRoute } from 'next'
import { SITE_URL, articleUrl, authorUrl, categoryUrl, getPayloadClient } from '@/lib/site'

export const revalidate = 600

// Canonical, indexable, 200-status URLs only.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()
  const [cats, arts, authors, pages] = await Promise.all([
    payload.find({ collection: 'categories', limit: 500, depth: 0, pagination: false }),
    payload.find({ collection: 'articles', limit: 5000, depth: 1, where: { _status: { equals: 'published' }, noindex: { not_equals: true } }, sort: '-publishedAt', pagination: false }),
    payload.find({ collection: 'authors', limit: 500, depth: 0, pagination: false, where: { isDesk: { not_equals: true } } }),
    payload.find({ collection: 'pages', limit: 100, depth: 0, pagination: false, where: { _status: { equals: 'published' } } }),
  ])
  const stories = await payload.find({ collection: 'web-stories', limit: 500, depth: 0, pagination: false, where: { _status: { equals: 'published' } } })
  const out: MetadataRoute.Sitemap = [{ url: SITE_URL, changeFrequency: 'hourly', priority: 1 }]
  for (const c of cats.docs) out.push({ url: categoryUrl(c.slug), changeFrequency: 'hourly', priority: 0.7 })
  for (const a of arts.docs) {
    const c = typeof a.category === 'object' ? a.category : null
    if (c) out.push({ url: articleUrl(c.slug, a.slug), lastModified: a.modifiedAt ?? a.publishedAt ?? a.updatedAt, priority: 0.8 })
  }
  for (const au of authors.docs) out.push({ url: authorUrl(au.slug), changeFrequency: 'weekly', priority: 0.3 })
  for (const p of pages.docs) out.push({ url: `${SITE_URL}/page/${p.slug}`, changeFrequency: 'yearly', priority: 0.3 })
  for (const st of stories.docs) out.push({ url: `${SITE_URL}/web-stories/${st.slug}`, lastModified: st.updatedAt, priority: 0.4 })
  return out
}
