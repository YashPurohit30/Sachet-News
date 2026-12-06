import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/**
 * Same rules on staging and live, so SEO tools (Rich Results Test, PageSpeed, Screaming Frog) can always crawl.
 * Before launch nothing gets indexed because every response carries noindex (meta tag + X-Robots-Tag header,
 * see lib/seo.ts and next.config.ts) – Google's recommended way, since robots.txt blocks crawling, not indexing.
 * Never block CSS, JS or images: /api/media/ holds the photos (local storage), so it is explicitly allowed.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/api/media/'], disallow: ['/admin', '/api/', '/search', '/subscribe'] }],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
  }
}
