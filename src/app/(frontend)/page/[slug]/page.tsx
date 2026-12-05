import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { SITE_URL, getPayloadClient } from '@/lib/site'

export const revalidate = 300
type Props = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug }, _status: { equals: 'published' } }, limit: 1, depth: 0 })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug)
  if (!p) return { robots: { index: false } }
  return { title: p.title, description: p.metaDescription || undefined, alternates: { canonical: `${SITE_URL}/page/${p.slug}` } }
}

export default async function InfoPage({ params }: Props) {
  const p = await load((await params).slug)
  if (!p) notFound()
  return (
    <article>
      <h1>{p.title}</h1>
      <RichText data={p.content} />
    </article>
  )
}
