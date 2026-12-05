import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { SITE_NAME_HI, SITE_URL, categoryUrl, getPayloadClient } from '@/lib/site'
import { breadcrumbLd, categoryPageLd } from '@/lib/schema'

export const revalidate = 60
const PER_PAGE = 12
type Props = { params: Promise<{ category: string }>; searchParams: Promise<{ page?: string }> }

async function load(slug: string, page: number) {
  const payload = await getPayloadClient()
  const { docs: cats } = await payload.find({ collection: 'categories', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const cat = cats[0]
  if (!cat) return null
  const list = await payload.find({ collection: 'articles', depth: 0, limit: PER_PAGE, page, sort: '-publishedAt', where: { category: { equals: cat.id }, _status: { equals: 'published' } } })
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
  if (!data) notFound()
  const { cat, list } = data
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: cat.name, url: categoryUrl(cat.slug) }])} />
      <JsonLd data={categoryPageLd(cat)} />
      <nav className="crumbs" aria-label="ब्रेडक्रम्ब"><Link href="/">होम</Link> › {cat.name}</nav>
      <h1>{cat.name} की ख़बरें</h1>
      {cat.intro && <p className="dek">{cat.intro}</p>}
      {list.docs.length === 0 && <p className="meta">अभी इस सेक्शन में कोई ख़बर नहीं।</p>}
      {list.docs.map((a) => (
        <article key={a.id} className="card">
          <h2><Link href={`/${cat.slug}/${a.slug}`}>{a.type === 'live' && <span className="tag">LIVE: </span>}{a.title}</Link></h2>
          <p className="meta">{a.summary}</p>
        </article>
      ))}
      {/* Crawlable pagination links (not infinite scroll) */}
      <nav className="pager" aria-label="पेज">
        {list.hasPrevPage ? <Link href={page - 1 > 1 ? `/${cat.slug}?page=${page - 1}` : `/${cat.slug}`} rel="prev">← नई ख़बरें</Link> : <span />}
        {list.hasNextPage ? <Link href={`/${cat.slug}?page=${page + 1}`} rel="next">पुरानी ख़बरें →</Link> : <span />}
      </nav>
    </>
  )
}
