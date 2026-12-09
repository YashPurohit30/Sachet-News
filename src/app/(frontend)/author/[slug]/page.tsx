import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { AdSlot } from '@/components/AdSlot'
import { SITE_URL, authorUrl, getPayloadClient } from '@/lib/site'
import { authorLd, breadcrumbLd, mediaUrl } from '@/lib/schema'
import { pageMeta, robotsMeta } from '@/lib/seo'
import { Section, RowN } from '@/components/Cards'
import { toCard, type Card } from '@/lib/content'

export const revalidate = 300
export async function generateStaticParams() {
  return []
}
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
  if (!d) return { robots: robotsMeta(true) }
  // Empty author pages are thin content → noindex until there is at least one published story.
  const photo = typeof d.au.photo === 'object' ? mediaUrl(d.au.photo) : undefined
  return pageMeta({ title: `${d.au.name} – लेखक / Author`, description: d.au.bio, canonical: authorUrl(d.au.slug), noindex: d.list.totalDocs === 0, type: 'profile', images: photo ? [{ url: photo }] : undefined })
}

export default async function AuthorPage({ params }: Props) {
  const d = await load((await params).slug)
  if (!d) notFound()
  const { au, list } = d
  return (
    <>
      <JsonLd data={authorLd(au)} />
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: au.name, url: authorUrl(au.slug) }])} />
      <AdSlot kind="top" page="author" />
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
