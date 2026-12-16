import type { Media } from '@/payload-types'
import { SITE_NAME, SITE_URL, articleUrl, getPayloadClient } from '@/lib/site'
import { LOGO_URL, mediaUrl } from '@/lib/schema'

export const revalidate = 300
const x = (s: string) => s.replace(/[<>&"']/g, (m) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[m]!)

// RSS 2.0 for readers, aggregators and Google News / Publisher Center feeds.
export async function GET() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 1, limit: 50, sort: '-publishedAt', where: { _status: { equals: 'published' }, noindex: { not_equals: true } } })
  const items = docs
    .filter((a) => !a.canonicalUrl) // syndicated copies belong to the original publisher
    .map((a) => {
      const c = typeof a.category === 'object' ? a.category : null
      if (!c) return ''
      const u = articleUrl(c.slug, a.slug)
      const img = mediaUrl(a.heroImage as Media | null)
      return `<item><title>${x(a.title)}</title><link>${x(u)}</link><guid isPermaLink="true">${x(u)}</guid><pubDate>${new Date(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate><category>${x(c.name)}</category><description>${x(a.summary ?? a.title)}</description>${img ? `<media:content url="${x(img)}" medium="image"/>` : ''}</item>`
    })
    .join('')
  const built = new Date(docs[0]?.modifiedAt ?? docs[0]?.publishedAt ?? Date.now()).toUTCString()
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${SITE_NAME} – सचेत न्यूज़</title><link>${SITE_URL}</link><atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/><description>आपका जागरुकता, देश की ताकत – ताज़ा हिंदी ख़बरें</description><language>hi-IN</language><lastBuildDate>${built}</lastBuildDate><image><url>${LOGO_URL}</url><title>${SITE_NAME} – सचेत न्यूज़</title><link>${SITE_URL}</link></image>${items}</channel></rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
