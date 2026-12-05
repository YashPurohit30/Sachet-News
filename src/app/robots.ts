import type { MetadataRoute } from 'next'
import { INDEXING_ALLOWED, SITE_URL } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  if (!INDEXING_ALLOWED) return { rules: { userAgent: '*', disallow: '/' } } // staging: block everything
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/search'] }], // never block CSS/JS/images
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
  }
}
