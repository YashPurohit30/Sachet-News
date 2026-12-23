import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { StoryList } from '@/components/StoryList'
import { toCard, type Card } from '@/lib/content'
import { SITE_NAME_HI, SITE_URL, TOPIC_MIN_STORIES, getPayloadClient, topicUrl } from '@/lib/site'
import { followRedirect } from '@/lib/redirects'
import { breadcrumbLd, itemListLd, topicPageLd } from '@/lib/schema'
import { pageMeta, pageSuffix, robotsMeta } from '@/lib/seo'

// Topic page: every published story with one tag (like /topic/... on big news sites).
export const revalidate = 60
const PER_PAGE = 12
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

async function load(slug: string, page: number) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'tags', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true })
  const tag = docs[0]
  if (!tag) return null
  const list = await payload.find({ collection: 'articles', depth: 2, limit: PER_PAGE, page, sort: '-publishedAt', where: { _status: { equals: 'published' }, tags: { in: [tag.id] } } })
  return { tag, list }
}

const description = (name: string, own?: string | null) => own?.trim() || `${name} से जुड़ी सभी ताज़ा हिंदी ख़बरें, बड़ी अपडेट और ख़ास रिपोर्ट पढ़ें ${SITE_NAME_HI} पर।`

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const data = await load(slug, page)
  if (!data || data.list.totalDocs === 0) return { robots: robotsMeta(true) }
  const { tag, list } = data
  const name = tag.name.trim()
  return pageMeta({
    title: `${name} News in Hindi: ${name} से जुड़ी ताज़ा ख़बरें` + pageSuffix(page),
    description: description(name, tag.description) + pageSuffix(page),
    canonical: page > 1 ? `/topic/${tag.slug}?page=${page}` : `/topic/${tag.slug}`,
    // Too few stories = thin page → noindex until the topic has enough.
    noindex: list.totalDocs < TOPIC_MIN_STORIES,
  })
}

export default async function TopicPage({ params, searchParams }: Props) {
  const { slug } = await params
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const data = await load(slug, page)
  if (!data) {
    await followRedirect(`/topic/${slug}`)
    notFound()
  }
  const { tag, list } = data
  if (list.docs.length === 0) notFound() // no stories (or ?page=99) → real 404, not an empty page
  const items = list.docs.map(toCard).filter((x): x is Card => !!x)
  const name = tag.name.trim()
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name, url: topicUrl(tag.slug!) }])} />
      <JsonLd data={topicPageLd(name, topicUrl(tag.slug!), tag.description)} />
      <JsonLd data={itemListLd(items, `${name} से जुड़ी ख़बरें`)} />
      <nav className="mt-4 flex gap-1.5 text-[13px] text-ink3" aria-label="ब्रेडक्रम्ब"><Link className="font-semibold text-red" href="/">होम</Link> › टॉपिक › {name}</nav>
      <StoryList h1 title={`${name} से जुड़ी ख़बरें`} items={items} base={`/topic/${tag.slug}`} page={page} hasNext={list.hasNextPage} hasPrev={list.hasPrevPage} intro={tag.description || `${name} से जुड़ी सभी ख़बरें (${list.totalDocs})`} />
    </>
  )
}
