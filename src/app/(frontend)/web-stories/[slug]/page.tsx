import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/site'
import type { Media } from '@/payload-types'

export const revalidate = 120
type Props = { params: Promise<{ slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'web-stories', where: { slug: { equals: slug }, _status: { equals: 'published' } }, depth: 2, limit: 1 })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await load((await params).slug)
  if (!s) return { robots: { index: false } }
  return { title: s.title, alternates: { canonical: `/web-stories/${s.slug}` } }
}

// Simple vertical story: slides stacked, swipe/scroll on phones. (Not AMP.)
export default async function StoryPage({ params }: Props) {
  const s = await load((await params).slug)
  if (!s) notFound()
  return (
    <div className="mx-auto max-w-[420px]">
      <nav className="mt-4 text-[13px] text-ink3"><Link className="font-semibold text-red" href="/web-stories">वेब स्टोरी</Link> › {s.title}</nav>
      <h1 className="my-3 text-2xl leading-tight font-extrabold">{s.title}</h1>
      {s.slides?.map((sl, i) => {
        const im = sl.image as Media | null
        return (
          <figure key={sl.id} className="relative mb-4 aspect-[9/16] overflow-hidden rounded-xl bg-chip">
            {im?.url && <Image src={im.sizes?.hero?.url || im.url} alt={im.alt} fill priority={i === 0} sizes="420px" className="object-cover" />}
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-4 pt-14 text-lg leading-snug font-bold text-white">{sl.text}</figcaption>
          </figure>
        )
      })}
    </div>
  )
}
