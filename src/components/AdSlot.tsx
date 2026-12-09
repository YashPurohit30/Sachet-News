import { cache } from 'react'
import type { Banner, Media } from '@/payload-types'
import { getPayloadClient } from '@/lib/site'

type Kind = 'top' | 'mid' | 'in'
export type AdPage = 'home' | 'category' | 'article' | 'author' | 'list'
type Placement = Banner['placement']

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

const idOf = (c: unknown) => (c && typeof c === 'object' ? (c as { id: number }).id : (c as number))
/** "desktop_left_728x90" -> { w: 728, h: 90 } */
const sizeOf = (p: string) => {
  const m = /_(\d+)x(\d+)$/.exec(p)
  return { w: Number(m?.[1] ?? 0), h: Number(m?.[2] ?? 0) }
}

/** Which placements fill which spot of the page. */
const DESKTOP: Record<Kind, Placement[]> = { top: ['desktop_left_728x90'], mid: ['desktop_left_728x180'], in: ['desktop_left_728x180'] }
const MOBILE: Record<Kind, Placement[]> = { top: ['mobile_center_300x50'], mid: ['mobile_center_300x250'], in: ['mobile_center_300x250', 'mobile_center_300x600'] }
const SIZE_TEXT = { desktop: { top: '728×90', mid: '728×180', in: '728×180' }, mobile: { top: '300×50', mid: '300×250', in: '300×250' } }

const matches = (b: Banner, page: AdPage, categoryIds: number[]) =>
  (!b.pages?.length || b.pages.includes(page)) && (!b.categories?.length || b.categories.some((c) => categoryIds.includes(idOf(c))))

function Live({ b, eager }: { b: Banner; eager?: boolean }) {
  const m = b.image as Media | null
  const { w, h } = sizeOf(b.placement)
  if (!m || typeof m !== 'object' || !m.url) return null
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={m.url} alt={m.alt || b.name} width={w} height={h} loading={eager ? 'eager' : 'lazy'} className="mx-auto block h-auto max-w-full" style={{ aspectRatio: `${w} / ${h}` }} />
  )
  return (
    <div className="ad ad-live" style={{ width: w, maxWidth: '100%', minHeight: 0, aspectRatio: `${w} / ${h}` }} role="complementary" aria-label="विज्ञापन">
      {b.url ? <a href={b.url} target="_blank" rel="sponsored noopener" className="block size-full">{img}</a> : img}
    </div>
  )
}

function Placeholder({ kind, device }: { kind: Kind; device: 'desktop' | 'mobile' }) {
  return (
    <div className={`ad ad-${kind}`} role="complementary" aria-label="विज्ञापन">
      <span>विज्ञापन की जगह · {SIZE_TEXT[device][kind]}</span>
    </div>
  )
}

/**
 * Fixed-size ad slot in the main column. Desktop (≥640px) shows the Desktop·Left banner, mobile shows the Mobile·Center banner;
 * where there is no banner, the reserved placeholder stays (no layout shift, later AdSense / Ad Manager).
 */
export async function AdSlot({ kind, page, categoryIds = [] }: { kind: Kind; page: AdPage; categoryIds?: number[] }) {
  const banners = (await activeBanners()).filter((x) => matches(x, page, categoryIds))
  const d = banners.find((x) => DESKTOP[kind].includes(x.placement))
  const m = MOBILE[kind].map((p) => banners.find((x) => x.placement === p)).find(Boolean)
  return (
    <>
      <div className="hidden sm:block">{d ? <Live b={d} eager={kind === 'top'} /> : <Placeholder kind={kind} device="desktop" />}</div>
      <div className="sm:hidden">{m ? <Live b={m} eager={kind === 'top'} /> : <Placeholder kind={kind} device="mobile" />}</div>
    </>
  )
}

/** Desktop · Right column banners for a page (shown as a side rail on large screens). Empty = no rail. */
export async function railBanners(page: AdPage, categoryIds: number[] = []): Promise<Banner[]> {
  return (await activeBanners()).filter((x) => x.placement.startsWith('desktop_right_') && matches(x, page, categoryIds))
}

export function AdRail({ items }: { items: Banner[] }) {
  if (!items.length) return null
  return (
    <aside className="hidden lg:block" aria-label="विज्ञापन">
      <div className="sticky top-20 flex flex-col items-center gap-4 pt-4">
        {items.map((b) => (
          <Live key={b.id} b={b} />
        ))}
      </div>
    </aside>
  )
}
