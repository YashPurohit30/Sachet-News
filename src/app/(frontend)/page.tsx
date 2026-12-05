import Link from 'next/link'
import { getPayloadClient } from '@/lib/site'

export const revalidate = 60

export default async function HomePage() {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', depth: 1, limit: 12, sort: '-publishedAt', where: { _status: { equals: 'published' } } })
  return (
    <>
      <h1>ताज़ा ख़बरें</h1>
      {docs.length === 0 && <p className="meta">अभी कोई ख़बर प्रकाशित नहीं हुई है। /admin में जाकर पहली ख़बर जोड़ें।</p>}
      {docs.map((a) => {
        const c = typeof a.category === 'object' ? a.category : null
        if (!c) return null
        return (
          <article key={a.id} className="card">
            <h2><Link href={`/${c.slug}/${a.slug}`}>{a.type === 'live' && <span className="tag">LIVE: </span>}{a.title}</Link></h2>
            <div className="meta">{c.name}</div>
          </article>
        )
      })}
    </>
  )
}
