import { SITE_NAME, articleUrl, getPayloadClient } from '@/lib/site'

export const revalidate = 300

const x = (s: string) => s.replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[m]!)

// Google News sitemap: ONLY stories published in the last 2 days, with accurate date, title and language.
export async function GET() {
  const payload = await getPayloadClient()
  const since = new Date(Date.now() - 48 * 3600 * 1000).toISOString()
  const { docs } = await payload.find({
    collection: 'articles',
    depth: 1,
    limit: 1000,
    sort: '-publishedAt',
    where: { _status: { equals: 'published' }, noindex: { not_equals: true }, publishedAt: { greater_than: since } },
  })
  const items = docs
    .filter((a) => !a.canonicalUrl) // syndicated copies are not our original reporting
    .map((a) => {
      const c = typeof a.category === 'object' ? a.category : null
      if (!c || !a.publishedAt) return ''
      return `<url><loc>${x(articleUrl(c.slug, a.slug))}</loc><news:news><news:publication><news:name>${SITE_NAME}</news:name><news:language>hi</news:language></news:publication><news:publication_date>${new Date(a.publishedAt).toISOString()}</news:publication_date><news:title>${x(a.title)}</news:title></news:news></url>`
    })
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${items}</urlset>`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 's-maxage=300, stale-while-revalidate=600' } })
}
