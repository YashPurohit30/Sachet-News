import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { followRedirect } from '@/lib/redirects'
import { SITE_URL, getPayloadClient, lexicalToText } from '@/lib/site'
import { pageMeta, robotsMeta } from '@/lib/seo'

export const revalidate = 300
export async function generateStaticParams() {
  return []
}
type Props = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'pages', where: { slug: { equals: slug }, _status: { equals: 'published' } }, limit: 1, depth: 0 })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).slug)
  if (!p) return { robots: robotsMeta(true) }
  return pageMeta({ title: p.title, description: p.metaDescription || lexicalToText(p.content), canonical: `${SITE_URL}/page/${p.slug}` })
}

export default async function InfoPage({ params }: Props) {
  const slug = (await params).slug
  const p = await load(slug)
  if (!p) {
    await followRedirect(`/page/${slug}`)
    notFound()
  }
  return (
    <article className="mx-auto max-w-[760px]">
      <div className="sh mt-[22px]"><h1>{p.title}</h1></div>
      <div className="prose-hi rounded-[14px] border border-line bg-card p-4"><RichText data={p.content} /></div>
    </article>
  )
}
