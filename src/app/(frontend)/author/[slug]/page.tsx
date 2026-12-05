import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { SITE_URL, authorUrl, getPayloadClient } from '@/lib/site'
import { authorLd, breadcrumbLd } from '@/lib/schema'
import { Section, RowN } from '@/components/Cards'
import { toCard, type Card } from '@/lib/content'

export const revalidate = 300
type Props = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'authors', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const au = docs[0]
  if (!au) return null
  const list = await payload.find({ collection: 'articles', where: { author: { equals: au.id }, _status: { equals: 'published' } }, depth: 2, limit: 30, sort: '-publishedAt' })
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
      <div className="mx-auto mt-[22px] max-w-[760px]">
        <h1 className="text-3xl leading-tight font-extrabold">{au.name}</h1>
        {au.role && <p className="font-bold text-red">{au.role}</p>}
        <p className="mt-2 text-ink2">{au.bio}</p>
        <Section title="इनकी ख़बरें">
          <div className="rounded-[14px] border border-line bg-card px-3.5">{list.docs.map(toCard).filter((x): x is Card => !!x).map((c) => <RowN key={c.id} c={c} />)}</div>
        </Section>
      </div>
    </>
  )
}
