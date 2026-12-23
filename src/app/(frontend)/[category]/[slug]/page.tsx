import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/ArticleView'
import { SITE_NAME_HI, articleUrl, authorUrl, getPayloadClient, iso } from '@/lib/site'
import { followRedirect } from '@/lib/redirects'
import { pageMeta, robotsMeta, authorXHandle } from '@/lib/seo'
import { splitKeywords } from '@/lib/keywords'
import { mediaUrl } from '@/lib/schema'
import type { Author, Category, Media } from '@/payload-types'

export const revalidate = 60
// Empty list = no pages built at deploy time, but every story is cached (ISR) after its first visit.
export async function generateStaticParams() {
  return []
}
type Props = { params: Promise<{ category: string; slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', where: { slug: { equals: slug }, _status: { equals: 'published' } }, depth: 2, limit: 1 })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const a = await load(slug)
  if (!a || typeof a.category !== 'object') return { robots: robotsMeta(true) }
  const cat = a.category as Category
  const m = ((a.ogImage as Media) || (a.heroImage as Media)) ?? null
  const image = mediaUrl(m)
  const url = articleUrl(cat.slug, a.slug)
  const tagNames = (a.tags ?? []).flatMap((t) => (typeof t === 'object' && t?.name?.trim() ? [t.name.trim()] : []))
  // <meta name="keywords">: the editor's Meta Keywords first, then the tags (no duplicates, any letter case).
  const keywords = splitKeywords([...(a.newsKeywords ?? []), ...tagNames]).slice(0, 20)
  const creator = !a.hideAuthor && typeof a.author === 'object' ? authorXHandle((a.author as Author).social) : undefined
  const base = pageMeta({
    title: a.metaTitle || a.title,
    description: a.metaDescription || a.summary || a.title,
    // Self-referencing canonical; an override only for genuinely syndicated copies (editor pastes the original URL).
    canonical: a.canonicalUrl || url,
    noindex: !!a.noindex,
    type: 'article',
    images: image ? [{ url: image, width: m?.sizes?.hero?.width ?? m?.width ?? undefined, height: m?.sizes?.hero?.height ?? m?.height ?? undefined, alt: m?.alt }] : undefined,
    ogTitle: a.ogTitle || a.metaTitle || a.title,
    ogDescription: a.ogDescription || undefined,
    twitterTitle: a.twitterTitle || undefined,
    twitterDescription: a.twitterDescription || undefined,
  })
  return {
    ...base,
    ...(keywords.length ? { keywords } : {}),
    authors: a.hideAuthor || typeof a.author !== 'object' ? [{ name: SITE_NAME_HI }] : [{ name: (a.author as Author).name, url: authorUrl((a.author as Author).slug) }],
    ...(creator ? { twitter: { ...base.twitter, creator } } : {}),
    openGraph: { ...base.openGraph, type: 'article', publishedTime: iso(a.publishedAt), modifiedTime: iso(a.modifiedAt) ?? iso(a.publishedAt), section: cat.name, tags: tagNames.length ? [...new Set(tagNames)] : undefined },
    ...(a.newsKeywords?.length ? { other: { news_keywords: a.newsKeywords.slice(0, 10).join(', ') } } : {}),
  }
}


export default async function ArticlePage({ params }: Props) {
  const { category, slug } = await params
  const a = await load(slug)
  if (!a || typeof a.category !== 'object' || typeof a.author !== 'object') {
    await followRedirect(`/${category}/${slug}`) // editor-defined 301/302 for moved stories
    notFound()
  }
  return <ArticleView a={a} category={category} />
}
