import { SITE_NAME, SITE_URL, articleUrl, getPayloadClient } from '@/lib/site'

export const revalidate = 300
const x = (s: string) => s.replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[m]!)

export async function GET() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 1, limit: 50, sort: '-publishedAt', where: { _status: { equals: 'published' }, noindex: { not_equals: true } } })
  const items = docs
    .map((a) => {
      const c = typeof a.category === 'object' ? a.category : null
      if (!c) return ''
      const u = articleUrl(c.slug, a.slug)
      return `<item><title>${x(a.title)}</title><link>${x(u)}</link><guid isPermaLink="true">${x(u)}</guid><pubDate>${new Date(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate><category>${x(c.name)}</category><description>${x(a.summary)}</description></item>`
    })
    .join('')
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>सच के साथ, हर पल सचेत</description><language>hi-IN</language>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
