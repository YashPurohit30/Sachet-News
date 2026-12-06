import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'
import Image from 'next/image'
import Link from 'next/link'
import { getStories } from '@/lib/extras'
import { Empty } from '@/components/Cards'
import type { Media } from '@/payload-types'

export const revalidate = 120
export async function generateMetadata(): Promise<Metadata> {
  const stories = await getStories(1)
  // No stories yet → thin page → noindex.
  return pageMeta({ title: 'वेब स्टोरी (Web Stories)', description: 'तस्वीरों में ताज़ा ख़बरें – सचेत न्यूज़ की वेब स्टोरी: देश, दुनिया, मनोरंजन और खेल की बड़ी ख़बरें कुछ स्लाइड में।', canonical: '/web-stories', noindex: stories.length === 0 })
}

export default async function StoriesPage() {
  const stories = await getStories(24)
  const heading = <h1 className="mt-4 mb-3 text-[clamp(24px,5vw,34px)] font-extrabold">वेब स्टोरी</h1>
  if (!stories.length) return <>{heading}<Empty title="वेब स्टोरी जल्द आएगी" /></>
  return (
    <>
      {heading}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {stories.map((s) => {
          const c = s.cover as Media | null
          return (
            <Link key={s.id} href={`/web-stories/${s.slug}`} className="relative block aspect-[9/16] overflow-hidden rounded-xl bg-chip">
              {c?.url && <Image src={c.sizes?.card?.url || c.url} alt={c.alt} fill sizes="(max-width:720px) 50vw, 25vw" className="object-cover" />}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2.5 pt-8 text-sm leading-snug font-bold text-white">{s.title}</span>
            </Link>
          )
        })}
      </div>
    </>
  )
}
