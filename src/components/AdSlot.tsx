import { cache } from 'react'
import type { Banner, Media } from '@/payload-types'
import { getPayloadClient } from '@/lib/site'
import { Ad } from './Cards'

type Kind = 'top' | 'mid' | 'in'
export type AdPage = 'home' | 'category' | 'article' | 'list'

/** All currently running banners, fetched once per request. */
const activeBanners = cache(async (): Promise<Banner[]> => {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()
  const { docs } = await payload.find({
    collection: 'banners',
    depth: 1,
    limit: 100,
    sort: '-priority',
    where: {
      active: { equals: true },
      and: [
        { or: [{ startsAt: { exists: false } }, { startsAt: { less_than_equal: now } }] },
        { or: [{ expiresAt: { exists: false } }, { expiresAt: { greater_than: now } }] },
      ],
    },
  })
  return docs
})

const src = (m: unknown) => (m && typeof m === 'object' ? (m as Media).url ?? null : null)
const idOf = (c: unknown) => (c && typeof c === 'object' ? (c as { id: number }).id : (c as number))

/** Fixed-size ad slot: shows a matching banner from the CMS, otherwise the reserved placeholder. */
export async function AdSlot({ kind, page, categoryIds = [] }: { kind: Kind; page: AdPage; categoryIds?: number[] }) {
  const banners = await activeBanners()
  const b = banners.find(
    (x) =>
      x.slot === kind &&
      (!x.pages?.length || x.pages.includes(page)) &&
      (!x.categories?.length || x.categories.some((c) => categoryIds.includes(idOf(c)))),
  )
  const mobile = b && src(b.mobileImage)
  if (!b || !mobile) return <Ad kind={kind} />
  const desktop = src(b.desktopImage) || mobile
  const img = (
    <picture>
      <source media="(min-width: 720px)" srcSet={desktop} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={mobile} alt={(b.mobileImage as Media).alt || b.name} loading={kind === 'top' ? 'eager' : 'lazy'} className="size-full object-contain" />
    </picture>
  )
  return (
    <div className={`ad ad-${kind} ad-live`} role="complementary" aria-label="विज्ञापन">
      {b.url ? <a href={b.url} target="_blank" rel="sponsored noopener" className="block size-full">{img}</a> : img}
    </div>
  )
}
