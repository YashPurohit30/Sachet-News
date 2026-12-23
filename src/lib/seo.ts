import type { Metadata } from 'next'
import { INDEXING_ALLOWED, SITE_NAME, SITE_NAME_HI, SITE_URL } from './site'

/** Branded 1200×630 fallback share image (route: src/app/og-default.png). */
export const DEFAULT_OG_IMAGE = { url: `${SITE_URL}/og-default.png`, width: 1200, height: 630, alt: `${SITE_NAME_HI} (${SITE_NAME})` }

/**
 * ONE place that decides indexing. Every page must use this (a page-level `robots` replaces the layout's).
 * - Staging / before launch (ALLOW_INDEXING != "true"): noindex, follow → SEO tools can crawl, Google never indexes.
 * - Live: index + large image previews (Discover), unless the story/page itself is marked noindex.
 */
export function robotsMeta(noindex = false): Metadata['robots'] {
  if (!INDEXING_ALLOWED || noindex) return { index: false, follow: true }
  return { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 }
}

const SUFFIX_LEN = ` – ${SITE_NAME_HI}`.length

type PageMetaInput = {
  title: string
  /** set when the title should NOT get the " – सचेत न्यूज़" suffix */
  absoluteTitle?: boolean
  description: string
  /** path or absolute URL of the canonical page */
  canonical: string
  noindex?: boolean
  type?: 'website' | 'article' | 'profile'
  images?: { url: string; width?: number; height?: number; alt?: string }[]
  ogTitle?: string
  ogDescription?: string
  twitterTitle?: string
  twitterDescription?: string
  extra?: Metadata
}

/** Complete, consistent metadata for a page: title, description, canonical, robots, Open Graph, X card. */
export function pageMeta(p: PageMetaInput): Metadata {
  const images = p.images?.length ? p.images : [DEFAULT_OG_IMAGE]
  const desc = clip(p.description, 160)
  const ogTitle = p.ogTitle || p.title
  const ogDesc = p.ogDescription || desc
  return {
    // Long titles drop the " – सचेत न्यूज़" suffix so the important words are not cut off in search results
    // (Google shows the site name separately anyway).
    title: p.absoluteTitle || p.title.length + SUFFIX_LEN > 70 ? { absolute: p.title } : p.title,
    description: desc,
    alternates: { canonical: p.canonical, types: { 'application/rss+xml': `${SITE_URL}/rss.xml` } },
    robots: robotsMeta(p.noindex),
    openGraph: { type: p.type ?? 'website', url: p.canonical, siteName: SITE_NAME, locale: 'hi_IN', title: ogTitle, description: ogDesc, images },
    twitter: { card: 'summary_large_image', title: p.twitterTitle || ogTitle, description: p.twitterDescription || ogDesc, images: images.map((i) => i.url) },
    ...p.extra,
  }
}

/** Cut text at a word boundary to fit meta description limits. */
export function clip(s: string | null | undefined, max: number) {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).trim() + '…'
}

/** " – पेज 2" suffix so paginated pages never share a title/description with page 1. */
export const pageSuffix = (page: number) => (page > 1 ? ` – पेज ${page}` : '')

/** "@handle" from an X/Twitter profile link ("https://x.com/SachetNews", "twitter.com/SachetNews") or "@SachetNews"; else undefined. */
export function xHandle(v?: string | null): string | undefined {
  const s = (v ?? '').trim()
  if (/^@[A-Za-z0-9_]{1,15}$/.test(s)) return s
  const m = s.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})(?:[/?#]|$)/i)
  return m && !['intent', 'share', 'home', 'i', 'search'].includes(m[1].toLowerCase()) ? `@${m[1]}` : undefined
}

/** The author's X handle from their profile links (Admin → Authors → Profile links), for twitter:creator. */
export const authorXHandle = (social?: { url?: string | null }[] | null) => (social ?? []).map((s) => xHandle(s.url)).find(Boolean)

