import { cache } from 'react'
import Image from 'next/image'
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
      removedAt: { exists: false }, // removed banners stay only in Banners → History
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

const matches = (b: Banner, page: AdPage, categoryIds: number[]) =>
  (!b.pages?.length || b.pages.includes(page)) && (!b.categories?.length || b.categories.some((c) => categoryIds.includes(idOf(c))))

/** Banners that fit this page, a category banner before an "all pages" one of the same placement (2026-12-30: an
 *  Uttarakhand banner replaces the general one on Uttarakhand pages only). Within each group the priority order stays. */
const fitting = async (page: AdPage, categoryIds: number[]) => {
  const list = (await activeBanners()).filter((x) => matches(x, page, categoryIds))
  return [...list.filter((x) => x.categories?.length), ...list.filter((x) => !x.categories?.length)]
}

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

/**
 * Ad slot in the main column. Desktop (≥720px) shows the Desktop·Left banner, mobile shows the Mobile·Center banner.
 * No running banner for a screen size = nothing at all on that screen (2026-12-26: the empty "विज्ञापन की जगह" boxes were
 * removed everywhere; the space appears only when a real banner is added in Banners).
 */
export async function AdSlot({ kind, page, categoryIds = [] }: { kind: Kind; page: AdPage; categoryIds?: number[] }) {
  const banners = await fitting(page, categoryIds)
  const d = banners.find((x) => DESKTOP[kind].includes(x.placement))
  const m = MOBILE[kind].map((p) => banners.find((x) => x.placement === p)).find(Boolean)
  if (!d && !m) return null
  return (
    <>
      {d && <div className="hidden sm:block"><Live b={d} eager={kind === 'top'} /></div>}
      {m && <div className="sm:hidden"><Live b={m} eager={kind === 'top'} /></div>}
    </>
  )
}

/** Desktop · Right column banners for a page (shown as a side rail on large screens), one per size: a category banner
 *  wins over the "all pages" banner of that size. Empty = no rail. */
export async function railBanners(page: AdPage, categoryIds: number[] = []): Promise<Banner[]> {
  const seen = new Set<string>()
  return (await fitting(page, categoryIds)).filter((x) => x.placement.startsWith('desktop_right_') && !seen.has(x.placement) && seen.add(x.placement))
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

export type FlexSpot = 'any_story_middle' | 'any_story_end' | 'any_page_top'

/**
 * "Any size" ads for one spot (Raghav 2026-12-30): any picture, full width (at most 760 px) at its own shape, stacked one
 * under the other. Category ads come first, then "all pages" ads (priority order inside each group). `device` picks the
 * screens: one upload can run on desktop and mobile. next/image sends each screen a WebP copy of its own width, so a heavy
 * upload stays light for phones; width/height keep the space reserved (no layout shift).
 */
export async function FlexAds({ spot, page, categoryIds = [], eager = false }: { spot: FlexSpot; page: AdPage; categoryIds?: number[]; eager?: boolean }) {
  const list = (await fitting(page, categoryIds)).filter((x) => x.placement === spot && typeof x.image === 'object' && x.image?.url)
  if (!list.length) return null
  const show = (d: Banner['device']) => (d === 'desktop' ? 'hidden sm:block' : d === 'mobile' ? 'block sm:hidden' : 'block')
  // the whole block hides on a screen where none of its ads shows, so no empty gap is left there
  const box = list.every((x) => x.device === 'desktop') ? 'hidden sm:flex' : list.every((x) => x.device === 'mobile') ? 'flex sm:hidden' : 'flex'
  return (
    <div className={`ad-flex mx-auto my-5 w-full max-w-[760px] flex-col gap-4 ${box}`} role="complementary" aria-label="विज्ञापन" data-spot={spot}>
      {list.map((b, n) => {
        const m = b.image as Media
        const img = (
          <Image src={m.url!} alt={m.alt || b.name} width={m.width || 1200} height={m.height || 600} sizes="(max-width: 760px) 100vw, 760px" loading={eager && n === 0 ? 'eager' : 'lazy'} className="block h-auto w-full rounded-lg" />
        )
        return (
          <div key={b.id} className={show(b.device)} data-device={b.device ?? 'both'}>
            <span className="mb-1 block text-center text-[11px] text-ink3">विज्ञापन</span>
            {b.url ? <a href={b.url} target="_blank" rel="sponsored noopener" className="block">{img}</a> : img}
          </div>
        )
      })}
    </div>
  )
}
