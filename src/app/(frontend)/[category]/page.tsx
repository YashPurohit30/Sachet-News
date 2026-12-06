import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { StoryList } from '@/components/StoryList'
import { toCard, type Card } from '@/lib/content'
import { SITE_NAME_HI, SITE_URL, categoryUrl, getPayloadClient } from '@/lib/site'
import { followRedirect } from '@/lib/redirects'
import { breadcrumbLd, categoryPageLd } from '@/lib/schema'

export const revalidate = 60
const PER_PAGE = 12
type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ page?: string }> }

async function load(slug: string, page: number) {
  const payload = await getPayloadClient()
  const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const cat = cats[0]
  if (!cat) return null
  const list = await payload.find({ collection: 'articles', depth: 2, limit: PER_PAGE, page, sort: '-publishedAt', where: { _status: { equals: 'published' }, or: [{ category: { equals: cat.id } }, { additionalCategories: { in: [cat.id] } }] } })
  return { cat, list }
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { category } = await params
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const data = await load(category, page)
  if (!data) return { robots: { index: false } }
  const { cat } = data
  // Each paginated page is self-canonical (never all → page 1).
  const canonical = page > 1 ? `/${cat.slug}?page=${page}` : `/${cat.slug}`
  return {
    title: cat.metaTitle || `${cat.name} News in Hindi: ${cat.name} की ताज़ा ख़बरें`,
    description: cat.metaDescription || cat.intro || `${cat.name} से जुड़ी ताज़ा हिंदी ख़बरें – ${SITE_NAME_HI}।`,
    alternates: { canonical },
  }
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { category } = await params
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const data = await load(category, page)
  if (!data) {
    await followRedirect(`/${category}`)
    notFound()
  }
  const { cat, list } = data
  const items = list.docs.map(toCard).filter((x): x is Card => !!x)
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: cat.name, url: categoryUrl(cat.slug) }])} />
      <JsonLd data={categoryPageLd(cat)} />
      <nav className="mt-4 flex gap-1.5 text-[13px] text-ink3" aria-label="ब्रेडक्रम्ब"><Link className="font-semibold text-red" href="/">होम</Link> › {cat.name}</nav>
      <StoryList title={`${cat.name} की ख़बरें`} items={items} base={`/${cat.slug}`} page={page} hasNext={list.hasNextPage} hasPrev={list.hasPrevPage} intro={cat.intro} adPage="category" categoryIds={[cat.id]} />
    </>
  )
}
