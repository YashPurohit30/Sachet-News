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
export const organizationLd = (logo?: string) => ({
  '@context': 'https://schema.org',
  '@type': 'NewsMediaOrganization',
  '@id': `${SITE_URL}/#org`,
  name: SITE_NAME,
  alternateName: 'सचेत न्यूज़',
  url: SITE_URL,
  ...(logo ? { logo: { '@type': 'ImageObject', url: logo } } : {}),
  publishingPrinciples: `${SITE_URL}/page/editorial-policy`,
  correctionsPolicy: `${SITE_URL}/page/correction-policy`,
  ethicsPolicy: `${SITE_URL}/page/editorial-policy`,
  actionableFeedbackPolicy: `${SITE_URL}/page/grievance-redressal`,
  sameAs: [] as string[], // fill with real social profile URLs at launch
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

/** NewsArticle for type=article; LiveBlogPosting (with liveBlogUpdate) for type=live. Only visible content. */
export function articleLd(a: Article, cat: Category, author: Author) {
  const url = articleUrl(cat.slug, a.slug)
  const image = [img(a.heroImage)].filter(Boolean)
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
    articleSection: cat.name,
    author: [author.isDesk ? { '@type': 'Organization', name: author.name } : { '@type': 'Person', name: author.name, url: authorUrl(author.slug) }],
    publisher: { '@id': `${SITE_URL}/#org` },
  }
  if (a.type !== 'live') return { ...base, articleBody: lexicalToText(a.body).slice(0, 5000) || undefined }
  const updates = [...(a.liveUpdates ?? [])].sort((x, y) => +new Date(y.postedAt) - +new Date(x.postedAt))
  return {
    ...base,
    coverageStartTime: iso(updates.at(-1)?.postedAt) ?? published,
    liveBlogUpdate: updates.map((u) => ({ '@type': 'BlogPosting', datePublished: iso(u.postedAt), articleBody: u.text, headline: u.text.slice(0, 110) })),
  }
}

export const authorLd = (au: Author) => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: { '@type': 'Person', name: au.name, url: authorUrl(au.slug), jobTitle: au.role ?? undefined, description: au.bio, sameAs: (au.social ?? []).map((s) => s.url) },
})

export const categoryPageLd = (c: Category) => ({ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.name, url: categoryUrl(c.slug), inLanguage: 'hi-IN' })
