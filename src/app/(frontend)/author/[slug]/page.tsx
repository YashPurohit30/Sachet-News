import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { SITE_URL, authorUrl, getPayloadClient } from '@/lib/site'
import { authorLd, breadcrumbLd } from '@/lib/schema'

export const revalidate = 300
type Props = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'authors', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const au = docs[0]
  if (!au) return null
  const list = await payload.find({ collection: 'articles', where: { author: { equals: au.id }, _status: { equals: 'published' } }, depth: 1, limit: 30, sort: '-publishedAt' })
  return { au, list }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).slug)
  if (!d) return { robots: { index: false } }
  // Empty author pages are thin content → noindex until there is at least one published story.
  return { title: `${d.au.name} – लेखक`, description: d.au.bio.slice(0, 160), alternates: { canonical: authorUrl(d.au.slug) }, robots: d.list.totalDocs === 0 ? { index: false, follow: true } : undefined }
}

export default async function AuthorPage({ params }: Props) {
  const d = await load((await params).slug)
  if (!d) notFound()
  const { au, list } = d
  return (
    <>
      <JsonLd data={authorLd(au)} />
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: au.name, url: authorUrl(au.slug) }])} />
      <h1>{au.name}</h1>
      {au.role && <p className="tag">{au.role}</p>}
      <p>{au.bio}</p>
      <h2>इनकी ख़बरें</h2>
      {list.docs.map((a) => {
        const c = typeof a.category === 'object' ? a.category : null
        return c ? <article key={a.id} className="card"><h3><Link href={`/${c.slug}/${a.slug}`}>{a.title}</Link></h3></article> : null
      })}
    </>
  )
}
