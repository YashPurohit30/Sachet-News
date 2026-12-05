import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { JsonLd } from '@/components/JsonLd'
import { SITE_URL, articleUrl, categoryUrl, getPayloadClient, iso } from '@/lib/site'
import { articleLd, breadcrumbLd, mediaUrl } from '@/lib/schema'
import type { Author, Category, Media } from '@/payload-types'

export const revalidate = 60
type Props = { params: Promise<{ category: string; slug: string }> }

async function load(slug: string) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'articles', where: { slug: { equals: slug }, _status: { equals: 'published' } }, depth: 2, limit: 1 })
  return docs[0] ?? null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const a = await load(slug)
  if (!a || typeof a.category !== 'object') return { robots: { index: false } }
  const cat = a.category as Category
  const image = mediaUrl((a.ogImage as Media) || a.heroImage)
  const url = articleUrl(cat.slug, a.slug)
  return {
    title: a.metaTitle || a.title,
    description: a.metaDescription || a.summary,
    alternates: { canonical: url }, // self-referencing canonical
    robots: a.noindex ? { index: false, follow: true } : undefined,
    openGraph: { type: 'article', url, title: a.metaTitle || a.title, description: a.metaDescription || a.summary, publishedTime: iso(a.publishedAt), modifiedTime: iso(a.modifiedAt) ?? iso(a.publishedAt), images: image ? [{ url: image, width: 1200, height: 675 }] : undefined },
    twitter: { card: 'summary_large_image' },
  }
}

const fmt = (d?: string | null) => (d ? new Intl.DateTimeFormat('hi-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(d)) + ' IST' : '')

export default async function ArticlePage({ params }: Props) {
  const { category, slug } = await params
  const a = await load(slug)
  if (!a || typeof a.category !== 'object' || typeof a.author !== 'object') notFound()
  const cat = a.category as Category
  const author = a.author as Author
  // Wrong category in URL → one-to-one permanent redirect to the canonical URL.
  if (cat.slug !== category) permanentRedirect(`/${cat.slug}/${a.slug}`)
  const hero = a.heroImage as Media | null | undefined
  const updates = [...(a.liveUpdates ?? [])].sort((x, y) => +new Date(y.postedAt) - +new Date(x.postedAt))
  const showModified = a.modifiedAt && a.publishedAt && a.modifiedAt !== a.publishedAt
  return (
    <article>
      <JsonLd data={articleLd(a, cat, author)} />
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: cat.name, url: categoryUrl(cat.slug) }, { name: a.title, url: articleUrl(cat.slug, a.slug) }])} />
      <nav className="crumbs" aria-label="ब्रेडक्रम्ब"><Link href="/">होम</Link> › <Link href={`/${cat.slug}`}>{cat.name}</Link></nav>
      {a.contentLabel && a.contentLabel !== 'staff' && <span className="tag">{({ agency: 'एजेंसी', opinion: 'राय (Opinion)', sponsored: 'Sponsored', ugc: 'पाठक की ओर से' } as Record<string, string>)[a.contentLabel]}</span>}
      <h1>{a.type === 'live' && <span className="tag">LIVE: </span>}{a.title}</h1>
      <p className="dek">{a.summary}</p>
      <p className="meta">
        {author.isDesk ? author.name : <Link href={`/author/${author.slug}`}>{author.name}</Link>} ·{' '}
        <time dateTime={iso(a.publishedAt)}>प्रकाशित: {fmt(a.publishedAt)}</time>
        {showModified && <> · <time dateTime={iso(a.modifiedAt)}>अपडेट: {fmt(a.modifiedAt)}</time></>}
      </p>
      {hero?.url && (
        <figure>
          <Image src={hero.sizes?.hero?.url || hero.url} alt={hero.alt} width={1200} height={675} priority sizes="(max-width: 860px) 100vw, 860px" />
          <figcaption className="meta">{[hero.caption, hero.credit].filter(Boolean).join(' · ')}</figcaption>
        </figure>
      )}
      {a.type === 'live' ? (
        <>
          {a.liveIntro && <RichText data={a.liveIntro} />}
          <h2>लाइव अपडेट</h2>
          <ol className="live-tl">
            {updates.map((u) => (
              <li key={u.id}>
                <time dateTime={iso(u.postedAt)}>{fmt(u.postedAt)}</time>
                <p>{u.text}</p>
              </li>
            ))}
          </ol>
        </>
      ) : (
        a.body && <RichText data={a.body} />
      )}
      {a.sources && a.sources.length > 0 && (
        <section><h2>स्रोत</h2><ul>{a.sources.map((s) => <li key={s.id}>{s.url ? <a href={s.url} rel="noopener nofollow">{s.label}</a> : s.label}</li>)}</ul></section>
      )}
      {a.corrections && a.corrections.length > 0 && (
        <section className="card"><h2>सुधार</h2>{a.corrections.map((c) => <p key={c.id}><b>{fmt(c.date)}:</b> {c.note}</p>)}</section>
      )}
      <p className="meta">ख़बर में कोई ग़लती दिखी? <Link href="/page/correction-policy">हमें बताएँ</Link></p>
    </article>
  )
}
