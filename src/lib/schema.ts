import type { Article, Author, Category, Media } from '@/payload-types'
import { SITE_NAME, SITE_URL, articleUrl, authorUrl, categoryUrl, iso, lexicalToText } from './site'

const img = (m: unknown): string | undefined => {
  const media = m as Media | null | undefined
  if (!media || typeof media !== 'object') return undefined
  const u = media.sizes?.hero?.url || media.url
  return u ? (u.startsWith('http') ? u : SITE_URL + u) : undefined
}
export const mediaUrl = img

/** Organization that publishes the site (referenced by @id from every article). */
export const LOGO_URL = `${SITE_URL}/logo.png`
/** Inline publisher block (name + logo) so every article validates on its own, not only via @id. */
const publisher = () => ({ '@type': 'NewsMediaOrganization', '@id': `${SITE_URL}/#org`, name: SITE_NAME, url: SITE_URL, logo: { '@type': 'ImageObject', url: LOGO_URL, width: 512, height: 512 } })

export const organizationLd = (logo?: string, sameAs: string[] = []) => ({
  '@context': 'https://schema.org',
  '@type': 'NewsMediaOrganization',
  '@id': `${SITE_URL}/#org`,
  name: SITE_NAME,
  alternateName: 'सचेत न्यूज़',
  url: SITE_URL,
  logo: { '@type': 'ImageObject', url: logo || LOGO_URL },
  publishingPrinciples: `${SITE_URL}/page/editorial-policy`,
  correctionsPolicy: `${SITE_URL}/page/correction-policy`,
  ethicsPolicy: `${SITE_URL}/page/editorial-policy`,
  actionableFeedbackPolicy: `${SITE_URL}/page/grievance-redressal`,
  // Real social profile URLs from Site settings → social (only http(s) links).
  ...(sameAs.filter((u) => /^https?:\/\//.test(u)).length ? { sameAs: sameAs.filter((u) => /^https?:\/\//.test(u)) } : {}),
})

export const websiteLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  inLanguage: 'hi-IN',
  publisher: { '@id': `${SITE_URL}/#org` },
  potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
})

export const breadcrumbLd = (items: { name: string; url: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.url })),
})

/** Names of the populated additional categories (primary category stays first / canonical). */
const extraSections = (a: Article) => (a.additionalCategories ?? []).flatMap((c) => (typeof c === 'object' && c ? [c.name] : []))

/** NewsArticle for type=article; LiveBlogPosting (with liveBlogUpdate) for type=live. Only visible content. */
export function articleLd(a: Article, cat: Category, author: Author, editor?: Author | null) {
  const url = articleUrl(cat.slug, a.slug)
  // Google needs an image for article rich results; the branded default is used only when the story has none.
  const image = [img(a.heroImage) ?? `${SITE_URL}/og-default.png`]
  const published = iso(a.publishedAt)
  const modified = iso(a.modifiedAt) ?? published
  const base = {
    '@context': 'https://schema.org',
    '@type': a.type === 'live' ? 'LiveBlogPosting' : 'NewsArticle',
    headline: a.title.slice(0, 110),
    description: a.summary,
    inLanguage: 'hi-IN',
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    ...(image.length ? { image } : {}),
    datePublished: published,
    dateModified: modified,
    articleSection: extraSections(a).length ? [cat.name, ...extraSections(a)] : cat.name,
    author: [a.hideAuthor ? { '@type': 'Organization', name: SITE_NAME, url: SITE_URL } : author.isDesk ? { '@type': 'Organization', name: author.name, url: SITE_URL } : { '@type': 'Person', name: author.name, url: authorUrl(author.slug), ...(author.role ? { jobTitle: author.role } : {}) }],
    ...(editor ? { editor: { '@type': 'Person', name: editor.name } } : {}),
    ...(a.titleEn ? { alternativeHeadline: a.titleEn } : {}),
    ...(tagNames(a).length ? { keywords: tagNames(a).join(', ') } : {}),
    publisher: publisher(),
    isAccessibleForFree: true,
  }
  if (a.type !== 'live') return { ...base, articleBody: lexicalToText(a.body).slice(0, 5000) || undefined }
  const updates = [...(a.liveUpdates ?? [])].sort((x, y) => +new Date(y.postedAt) - +new Date(x.postedAt))
  return {
    ...base,
    coverageStartTime: iso(updates.at(-1)?.postedAt) ?? published,
    ...(a.liveEnded ? { coverageEndTime: iso(updates[0]?.postedAt) ?? modified } : {}),
    liveBlogUpdate: updates.map((u) => ({ '@type': 'BlogPosting', datePublished: iso(u.postedAt), articleBody: u.text, headline: u.text.slice(0, 110) })),
  }
}

export const authorLd = (au: Author) => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: { '@type': 'Person', name: au.name, url: authorUrl(au.slug), jobTitle: au.role ?? undefined, description: au.bio, ...(img(au.photo) ? { image: img(au.photo) } : {}), sameAs: (au.social ?? []).map((s) => s.url), worksFor: { '@id': `${SITE_URL}/#org` } },
})

/** The stories listed on a page, in order (home, category, topic). */
export const itemListLd = (items: { href: string; title: string }[], name?: string) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  ...(name ? { name } : {}),
  numberOfItems: items.length,
  itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}${c.href}`, name: c.title })),
})

/** Plain WebPage block for pages without a more specific type (home). */
export const webPageLd = (name: string, url: string, description: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': `${url}#webpage`,
  name,
  url,
  description,
  inLanguage: 'hi-IN',
  isPartOf: { '@id': `${SITE_URL}/#website` },
  publisher: { '@id': `${SITE_URL}/#org` },
})

export const topicPageLd = (name: string, url: string, description?: string | null) => ({ '@context': 'https://schema.org', '@type': 'CollectionPage', name, url, inLanguage: 'hi-IN', ...(description ? { description } : {}) })

export const categoryPageLd = (c: Category) => ({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url: categoryUrl(c.slug), inLanguage: 'hi-IN' })

const RATING: Record<string, [number, string]> = { true: [5, 'सही'], partly: [4, 'आंशिक रूप से सही'], unproven: [3, 'सबूत नहीं'], misleading: [2, 'भ्रामक'], false: [1, 'ग़लत'] }
/** ClaimReview – only when the editor filled a real fact-check (claim + verdict). */
export function claimReviewLd(a: Article, url: string) {
  const f = a.factCheck
  if (!f?.claim || !f.rating) return null
  const [value, name] = RATING[f.rating]
  return {
    '@context': 'https://schema.org',
    '@type': 'ClaimReview',
    url,
    claimReviewed: f.claim,
    datePublished: iso(a.publishedAt),
    author: { '@id': `${SITE_URL}/#org` },
    itemReviewed: { '@type': 'Claim', ...(f.claimant ? { author: { '@type': 'Person', name: f.claimant } } : {}) },
    reviewRating: { '@type': 'Rating', ratingValue: value, bestRating: 5, worstRating: 1, alternateName: name },
  }
}

/** Tag names of an article (tags are populated relationships). */
function tagNames(a: { tags?: unknown }): string[] {
  return ((a.tags as unknown[]) ?? []).flatMap((t) => (typeof t === 'object' && t && 'name' in t && typeof (t as { name: unknown }).name === 'string' ? [(t as { name: string }).name] : []))
}
