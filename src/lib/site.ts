import { getPayload } from 'payload'
import config from '@/payload.config'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
export const SITE_NAME = 'Sachet Today'
export const SITE_NAME_HI = 'सचेत टुडे'
/** Stays false until launch: whole site is noindex + robots Disallow (staging safety). */
export const INDEXING_ALLOWED = process.env.ALLOW_INDEXING === 'true'
/** Google tag (Google Analytics) container from the client's Google account. Loaded on the public pages of the live
 *  site only (INDEXING_ALLOWED), never in /admin, local or test runs, so visits are counted only from real readers. */
export const GOOGLE_TAG_ID = 'GTM-N4DMZW8G'

export const getPayloadClient = async () => getPayload({ config: await config })

export const articleUrl = (categorySlug: string, slug: string) => `${SITE_URL}/${categorySlug}/${slug}`
export const categoryUrl = (slug: string) => `${SITE_URL}/${slug}`
export const authorUrl = (slug: string) => `${SITE_URL}/author/${slug}`
export const topicUrl = (slug: string) => `${SITE_URL}/topic/${slug}`
/** A topic page with fewer published stories than this is noindex and not in the sitemap (thin page). */
export const TOPIC_MIN_STORIES = 3

/** Plain text from a Lexical rich-text tree (for descriptions / articleBody). */
export function lexicalToText(node: unknown): string {
  const n = node as { root?: unknown; children?: unknown[]; text?: string } | null
  if (!n) return ''
  const root = (n.root ?? n) as { children?: unknown[]; text?: string }
  if (typeof root.text === 'string') return root.text
  return (root.children ?? []).map((c) => lexicalToText(c)).join(' ').replace(/\s+/g, ' ').trim()
}

/** ISO 8601 in India time with whole seconds, e.g. 2026-12-17T19:33:06+05:30 (same instant as the UTC value; the
 *  format SEO tools and Google News expect – no milliseconds, no "Z"). Used for meta tags, schema and <time>. */
export const iso = (d?: string | null) => {
  if (!d) return undefined
  const t = new Date(d).getTime()
  if (Number.isNaN(t)) return undefined
  return new Date(t + 330 * 60_000).toISOString().slice(0, 19) + '+05:30'
}
