import type { Metadata } from 'next'
import { robotsMeta } from '@/lib/seo'
import { Empty } from '@/components/Cards'
import { StoryList } from '@/components/StoryList'
import { toCard, type Card } from '@/lib/content'
import { getPayloadClient } from '@/lib/site'

export const dynamic = 'force-dynamic'
type Props = { searchParams: Promise<{ q?: string }> }

// Search results are never indexed (robots.txt also disallows /search).
export const metadata: Metadata = { title: 'खोजें', description: 'सचेत न्यूज़ पर हिंदी या English में ख़बरें खोजें।', robots: robotsMeta(true), alternates: { canonical: '/search' } }

export default async function SearchPage({ searchParams }: Props) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 80)
  let items: Card[] = []
  if (q) {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({ collection: 'articles', depth: 2, limit: 24, sort: '-publishedAt', where: { _status: { equals: 'published' }, or: [{ title: { like: q } }, { summary: { like: q } }, { 'tags.name': { like: q } }, { slug: { like: q.toLowerCase().replace(/\s+/g, '-') } }] } })
    items = docs.map(toCard).filter((x): x is Card => !!x)
  }
  return (
    <>
      {!(q && items.length) && <h1 className="mt-5 text-2xl font-extrabold">{q ? `खोज: “${q}”` : 'ख़बरें खोजें'}</h1>}
      <form action="/search" role="search" className="mt-5 flex gap-2">
        <input name="q" defaultValue={q} type="search" autoFocus aria-label="ख़बरें खोजें" placeholder="ख़बरें खोजें… (हिंदी या English)" autoComplete="off" className="flex-1 rounded-[10px] border border-line bg-card px-3.5 py-3 text-base" />
        <button className="rounded-[10px] bg-red px-5 font-bold text-white">खोजें</button>
      </form>
      {q ? (items.length ? <StoryList h1 title={`खोज परिणाम: “${q}”`} items={items} base={`/search?q=${encodeURIComponent(q)}`} /> : <Empty title="कोई ख़बर नहीं मिली" text="कोई और शब्द आज़माएँ – हिंदी या English दोनों में खोज सकते हैं।" />) : null}
    </>
  )
}
