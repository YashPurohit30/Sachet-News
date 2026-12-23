import { describe, expect, it, vi } from 'vitest'

// site.ts imports the Payload config (for getPayloadClient); unit tests never touch the database.
vi.mock('@/payload.config', () => ({ default: {} }))

import { slugify } from '@/lib/slugify'
import { splitKeywords } from '@/lib/keywords'
import { youtubeId } from '@/lib/youtube'
import { authorXHandle, clip, pageMeta, pageSuffix, robotsMeta, xHandle } from '@/lib/seo'
import { iso, lexicalToText } from '@/lib/site'
import { articleLd, breadcrumbLd, claimReviewLd, organizationLd } from '@/lib/schema'
import { toCard } from '@/lib/content'
import { slugField } from '@/fields/slug'

describe('slugify (Hindi/English headline → URL)', () => {
  it('transliterates Hindi and drops the unwritten "a"', () => {
    expect(slugify('सोना सस्ता हुआ')).toBe('sona-sasta-hua')
    expect(slugify('सरकार')).toBe('sarkar')
  })
  it('keeps English words, lowercases, joins with single hyphens', () => {
    expect(slugify('IND vs ENG: India Wins!')).toBe('ind-vs-eng-india-wins')
    expect(slugify('  --Hello   World--  ')).toBe('hello-world')
  })
  it('turns & into "and" and drops apostrophes', () => {
    expect(slugify("Tom & Jerry's day")).toBe('tom-and-jerrys-day')
  })
  it('converts Devanagari digits', () => {
    expect(slugify('२०२६')).toBe('2026')
  })
  it('never exceeds the max length and never ends with a hyphen', () => {
    const s = slugify('a'.repeat(30) + ' ' + 'b'.repeat(30) + ' ' + 'c'.repeat(30), 70)
    expect(s.length).toBeLessThanOrEqual(70)
    expect(s.endsWith('-')).toBe(false)
  })
  it('returns only URL-safe characters for any input', () => {
    for (const t of ['भारत–पाक मैच 🏏 आज', 'क़ीमत ₹500 बढ़ी', 'ॐ ।। नमः', '']) expect(slugify(t)).toMatch(/^[a-z0-9-]*$/)
  })
})

describe('slug field (URL)', () => {
  const f = slugField() as unknown as { validate: (v: unknown) => true | string; hooks: { beforeValidate: ((a: { value: unknown }) => unknown)[] } }
  it('accepts clean lowercase slugs', () => {
    expect(f.validate('gold-price-today-falls')).toBe(true)
    expect(f.validate('ind-vs-eng-2026')).toBe(true)
  })
  it('rejects spaces, capitals, Hindi and double hyphens', () => {
    for (const bad of ['Gold Price', 'gold--price', 'सोना', '-gold', 'gold_price', '']) expect(f.validate(bad)).not.toBe(true)
  })
  it('drops a trailing hyphen before validation', () => {
    expect(f.hooks.beforeValidate[0]({ value: 'gold-price-' })).toBe('gold-price')
    expect(f.hooks.beforeValidate[0]({ value: 'gold-price---' })).toBe('gold-price')
  })
})

describe('Meta Keywords split', () => {
  it('splits a pasted comma list into separate keywords', () => {
    expect(splitKeywords(['Aadhaar Card, Update, आधार कार्ड अपडेट'])).toEqual(['Aadhaar Card', 'Update', 'आधार कार्ड अपडेट'])
  })
  it('handles semicolons, new lines and full-width commas', () => {
    expect(splitKeywords(['a; b\nc，d'])).toEqual(['a', 'b', 'c', 'd'])
  })
  it('drops empties and case-insensitive duplicates, keeps order', () => {
    expect(splitKeywords(['UIDAI, uidai', ' , ', 'UIDAI News', 'Aadhaar App'])).toEqual(['UIDAI', 'UIDAI News', 'Aadhaar App'])
  })
  it('is safe on odd values', () => {
    expect(splitKeywords([null, undefined, 5] as unknown[])).toEqual(['5'])
  })
})

describe('youtubeId', () => {
  it('reads all normal YouTube link shapes', () => {
    for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://m.youtube.com/watch?feature=x&v=dQw4w9WgXcQ', 'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://youtube.com/embed/dQw4w9WgXcQ', 'https://www.youtube.com/live/dQw4w9WgXcQ'])
      expect(youtubeId(u)).toBe('dQw4w9WgXcQ')
  })
  it('rejects non-YouTube and look-alike links', () => {
    for (const u of ['https://vimeo.com/123', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', '', null, undefined]) expect(youtubeId(u)).toBeNull()
  })
})

describe('SEO helpers', () => {
  it('stays noindex while ALLOW_INDEXING is not "true" (pre-launch safety)', () => {
    if (process.env.ALLOW_INDEXING !== 'true') expect(robotsMeta()).toEqual({ index: false, follow: true })
    expect(robotsMeta(true)).toMatchObject({ index: false })
  })
  it('clip keeps short text and cuts long text at a word boundary with …', () => {
    expect(clip('  short   text ', 160)).toBe('short text')
    const long = 'शब्द '.repeat(60)
    const c = clip(long, 160)
    expect(c.length).toBeLessThanOrEqual(160)
    expect(c.endsWith('…')).toBe(true)
    expect(clip(null, 10)).toBe('')
  })
  it('pageSuffix only for page 2+', () => {
    expect(pageSuffix(1)).toBe('')
    expect(pageSuffix(3)).toBe(' – पेज 3')
  })
  it('pageMeta: canonical, description ≤160, OG + X card, long titles drop the site suffix', () => {
    const m = pageMeta({ title: 'x'.repeat(80), description: 'd '.repeat(200), canonical: 'https://example.com/a' })
    expect(m.alternates?.canonical).toBe('https://example.com/a')
    expect(String(m.description).length).toBeLessThanOrEqual(160)
    expect(m.title).toEqual({ absolute: 'x'.repeat(80) })
    expect((m.openGraph as { images: unknown[] }).images.length).toBeGreaterThan(0)
    expect((m.twitter as { card: string }).card).toBe('summary_large_image')
    expect(pageMeta({ title: 'छोटा', description: 'd', canonical: '/' }).title).toBe('छोटा')
  })
})

describe('site helpers', () => {
  it('lexicalToText flattens rich text', () => {
    const tree = { root: { children: [{ children: [{ text: 'पहला', type: 'text' }] }, { children: [{ text: 'दूसरा', type: 'text' }, { text: ' वाक्य', type: 'text' }] }] } }
    expect(lexicalToText(tree)).toBe('पहला दूसरा वाक्य')
    expect(lexicalToText(null)).toBe('')
  })
  it('iso gives India time with whole seconds and +05:30 (SEO audit: no milliseconds, no "Z")', () => {
    expect(iso('2026-12-17T14:03:06.903Z')).toBe('2026-12-17T19:33:06+05:30')
    expect(iso('2026-12-20T10:00:00+05:30')).toBe('2026-12-20T10:00:00+05:30')
    expect(iso('2026-12-31T20:00:00.000Z')).toBe('2027-01-01T01:30:00+05:30') // crosses midnight and the year in India
    expect(new Date(iso('2026-12-17T14:03:06.903Z')!).getTime()).toBe(new Date('2026-12-17T14:03:06.000Z').getTime()) // same instant
    expect(iso(null)).toBeUndefined()
    expect(iso('not a date')).toBeUndefined()
  })
  it('xHandle reads an X/Twitter handle from a profile link or @name', () => {
    expect(xHandle('https://x.com/SachetNews')).toBe('@SachetNews')
    expect(xHandle('https://twitter.com/sachet_today?lang=hi')).toBe('@sachet_today')
    expect(xHandle('x.com/@Raghav_T')).toBe('@Raghav_T')
    expect(xHandle('@SachetNews')).toBe('@SachetNews')
    expect(xHandle('https://x.com/intent/post?text=hi')).toBeUndefined()
    expect(xHandle('https://facebook.com/sachet')).toBeUndefined()
    expect(xHandle('')).toBeUndefined()
    expect(authorXHandle([{ url: 'https://linkedin.com/in/a' }, { url: 'https://x.com/RaghavT' }])).toBe('@RaghavT')
  })
})

// Minimal objects shaped like Payload docs
const cat = { id: 1, name: 'देश', slug: 'india' } as never
const author = { id: 1, name: 'Raghav Tiwari', slug: 'raghav-tiwari', role: 'संपादक', isDesk: false, bio: 'b' } as never
const desk = { id: 2, name: 'न्यूज़ डेस्क', slug: 'news-desk', isDesk: true, bio: 'b' } as never
const art = (over: Record<string, unknown> = {}) =>
  ({ id: 7, title: 'शीर्षक', slug: 'story-one', summary: 'सार', type: 'article', category: cat, author, publishedAt: '2026-12-20T04:30:00.000Z', createdAt: '2026-12-19T04:30:00.000Z', body: { root: { children: [{ children: [{ text: 'बॉडी', type: 'text' }] }] } }, ...over }) as never

describe('schema.org JSON-LD', () => {
  it('NewsArticle has headline ≤110, real dates, URL, publisher with logo, Person author', () => {
    const ld = articleLd(art({ title: 'क'.repeat(150) }), cat, author) as Record<string, unknown>
    expect(ld['@type']).toBe('NewsArticle')
    expect(String(ld.headline).length).toBeLessThanOrEqual(110)
    expect(ld.datePublished).toBe('2026-12-20T10:00:00+05:30')
    expect(ld.dateModified).toBe('2026-12-20T10:00:00+05:30')
    expect((ld.mainEntityOfPage as { '@id': string })['@id']).toMatch(/\/india\/story-one$/)
    expect((ld.publisher as { logo: { url: string } }).logo.url).toMatch(/logo\.png$/)
    expect((ld.author as { '@type': string }[])[0]['@type']).toBe('Person')
    expect(ld.articleBody).toBe('बॉडी')
  })
  it('a desk byline or "hide author" credits the organisation, never a fake person', () => {
    expect(((articleLd(art(), cat, desk) as { author: { '@type': string }[] }).author)[0]['@type']).toBe('Organization')
    expect(((articleLd(art({ hideAuthor: true }), cat, author) as { author: { '@type': string }[] }).author)[0]['@type']).toBe('Organization')
  })
  it('live story becomes LiveBlogPosting with updates newest first', () => {
    const ld = articleLd(art({ type: 'live', liveUpdates: [{ postedAt: '2026-12-20T05:00:00Z', text: 'पहला' }, { postedAt: '2026-12-20T06:00:00Z', text: 'दूसरा' }] }), cat, author) as Record<string, unknown>
    expect(ld['@type']).toBe('LiveBlogPosting')
    expect((ld.liveBlogUpdate as { articleBody: string }[]).map((u) => u.articleBody)).toEqual(['दूसरा', 'पहला'])
    expect(ld.coverageEndTime).toBeUndefined()
  })
  it('ClaimReview only when a real fact-check is filled in', () => {
    expect(claimReviewLd(art(), 'u')).toBeNull()
    expect(claimReviewLd(art({ factCheck: { claim: 'दावा', rating: 'false' } }), 'u')).toMatchObject({ '@type': 'ClaimReview', reviewRating: { ratingValue: 1 } })
  })
  it('organisation sameAs keeps only http(s) links', () => {
    expect(organizationLd(undefined, ['https://x.com/a', 'javascript:alert(1)', '']).sameAs).toEqual(['https://x.com/a'])
    expect('sameAs' in organizationLd()).toBe(false)
  })
  it('breadcrumb positions start at 1', () => {
    expect(breadcrumbLd([{ name: 'a', url: 'u1' }, { name: 'b', url: 'u2' }]).itemListElement.map((i) => i.position)).toEqual([1, 2])
  })
})

describe('toCard (story → card)', () => {
  it('builds the public URL from category + slug', () => {
    expect(toCard(art())).toMatchObject({ href: '/india/story-one', cat: 'देश', live: false, breaking: false, rank: 99, author: 'Raghav Tiwari', authorHref: '/author/raghav-tiwari' })
    expect(toCard(art({ hideAuthor: true })), 'hidden writer: desk name, no author link').toMatchObject({ author: 'सचेत न्यूज़ डेस्क', authorHref: null })
  })
  it('skips a story whose category is not loaded', () => {
    expect(toCard(art({ category: 5 }))).toBeNull()
  })
  it('an ended live story is not shown as LIVE', () => {
    expect(toCard(art({ type: 'live', liveEnded: true }))?.live).toBe(false)
    expect(toCard(art({ type: 'live' }))?.live).toBe(true)
  })
})
