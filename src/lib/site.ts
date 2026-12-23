import { getPayload } from 'payload'
import config from '@/payload.config'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
export const SITE_NAME = 'Sachet News'
export const SITE_NAME_HI = 'सचेत न्यूज़'
/** Stays false until launch: whole site is noindex + robots Disallow (staging safety). */
export const INDEXING_ALLOWED = process.env.ALLOW_INDEXING === 'true'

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

export const iso = (d?: string | null) => (d ? new Date(d).toISOString() : undefined)
