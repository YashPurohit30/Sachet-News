import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { JsonLd } from '@/components/JsonLd'
import { AdSlot, FlexAds } from '@/components/AdSlot'
import { SITE_NAME_HI, SITE_URL, authorUrl, getPayloadClient } from '@/lib/site'
import { authorLd, breadcrumbLd, mediaUrl } from '@/lib/schema'
import { authorXHandle, pageMeta, pageSuffix, robotsMeta } from '@/lib/seo'
import { Empty, Section, RowN } from '@/components/Cards'
import { toCard, type Card } from '@/lib/content'
import type { Media } from '@/payload-types'

export const revalidate = 300
const PER_PAGE = 20
// No generateStaticParams: the page reads ?page=, so it renders per request (like category and topic pages).
// With generateStaticParams it would be pre-rendered as static and fail in production (DYNAMIC_SERVER_USAGE).
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> }

async function load(slug: string, page: number) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'authors', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const au = docs[0]
  if (!au) return null
  const list = await payload.find({ collection: 'articles', where: { author: { equals: au.id }, _status: { equals: 'published' } }, depth: 2, limit: PER_PAGE, page, sort: '-publishedAt' })
  return { au, list }
}

const pageOf = async (sp: Props['searchParams']) => Math.max(1, Number((await sp).page) || 1)

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const page = await pageOf(searchParams)
  const d = await load((await params).slug, page)
  if (!d) return { robots: robotsMeta(true) }
  const photo = typeof d.au.photo === 'object' ? mediaUrl(d.au.photo) : undefined
  const creator = authorXHandle(d.au.social)
  const meta = pageMeta({
    title: `${d.au.name}${d.au.role ? `, ${d.au.role}` : ''} – लेखक / Author` + pageSuffix(page),
    description: d.au.bio + pageSuffix(page),
    canonical: page > 1 ? `/author/${d.au.slug}?page=${page}` : `/author/${d.au.slug}`,
    // Empty author pages are thin content → noindex until there is at least one published story.
    noindex: d.list.totalDocs === 0,
    type: 'profile',
    images: photo ? [{ url: photo }] : undefined,
  })
  return creator ? { ...meta, twitter: { ...meta.twitter, creator } } : meta
}

export default async function AuthorPage({ params, searchParams }: Props) {
  const page = await pageOf(searchParams)
  const d = await load((await params).slug, page)
  if (!d) notFound()
  const { au, list } = d
  if (page > 1 && list.docs.length === 0) notFound()
  const photo = typeof au.photo === 'object' ? (au.photo as Media | null) : null
  const items = list.docs.map(toCard).filter((x): x is Card => !!x)
  const href = (p: number) => (p > 1 ? `/author/${au.slug}?page=${p}` : `/author/${au.slug}`)
  return (
    <>
      <JsonLd data={authorLd(au)} />
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: au.name, url: authorUrl(au.slug) }])} />
      <AdSlot kind="top" page="author" />
      <FlexAds spot="any_page_top" page="author" eager />
      <div className="mx-auto mt-[22px] max-w-[760px]">
        <nav className="mb-3 flex gap-1.5 text-[13px] text-ink3" aria-label="ब्रेडक्रम्ब"><Link className="font-semibold text-red" href="/">होम</Link> › लेखक › {au.name}</nav>
        <header className="flex flex-col gap-4 rounded-[14px] border border-line bg-card p-4 sm:flex-row sm:items-start">
          {photo?.url ? (
            <Image src={photo.sizes?.card?.url || photo.url} alt={photo.alt || au.name} width={96} height={96} priority className="size-24 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid size-24 shrink-0 place-items-center rounded-full bg-red text-4xl font-extrabold text-white" aria-hidden="true">{au.name[0]}</span>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] leading-tight font-extrabold">{au.name}</h1>
            {au.role && <p className="mt-0.5 font-bold text-red">{au.role}</p>}
            <p className="mt-1 text-[13px] text-ink3">{`${SITE_NAME_HI} · ${list.totalDocs} ख़बरें`}</p>
            <h2 className="mt-2 text-base leading-[1.7] font-normal text-ink2">{au.bio}</h2>
            {(au.social ?? []).length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2" aria-label="प्रोफ़ाइल लिंक">
                {(au.social ?? []).map((s) => (
                  <li key={s.id ?? s.url}><a href={s.url} rel="me noopener" target="_blank" className="inline-flex min-h-10 items-center rounded-full border border-line px-3.5 text-[14px] font-semibold text-ink2 hover:border-red hover:text-red">{s.label}</a></li>
                ))}
              </ul>
            )}
          </div>
        </header>
        <Section title="इनकी ख़बरें">
          {items.length ? (
            <div className="rounded-[14px] border border-line bg-card px-3.5">{items.map((c) => <RowN key={c.id} c={c} />)}</div>
          ) : (
            <Empty title="अभी कोई ख़बर नहीं" text="इनकी ख़बरें प्रकाशित होते ही यहाँ दिखेंगी।" />
          )}
          {(list.hasPrevPage || list.hasNextPage) && (
            <nav className="mt-5 flex justify-between gap-3" aria-label="पेज">
              {list.hasPrevPage ? <Link rel="prev" href={href(page - 1)} className="rounded-xl bg-chip px-4 py-3 font-bold">← नई ख़बरें</Link> : <span />}
              {list.hasNextPage ? <Link rel="next" href={href(page + 1)} className="rounded-xl bg-chip px-4 py-3 font-bold">पुरानी ख़बरें →</Link> : <span />}
            </nav>
          )}
        </Section>
      </div>
    </>
  )
}
