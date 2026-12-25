import Link from 'next/link'
import type { Card } from '@/lib/content'
import { Thumb } from '../Thumb'

/**
 * Top of the home page (client request 2026-12-25): story no. 1 big, the rest as small cards beside and below it.
 * Only photo + headline (+ a small category label, or LIVE / BREAKING instead of it); everything else is inside the story.
 *   Phone:    big story, then compact rows (small photo left, headline right).
 *   Tablet:   big story across the width, small cards with the photo on top, 3 per row.
 *   Desktop:  big story on the left (7 of 12 columns; the 4 side rows get 5), the first 4 small stories as rows beside it, the rest 4 per row below.
 * One list in reading order (no story is repeated); the headline link covers each card, the category label is its own link.
 */
export const SIDE = 4

function Label({ c }: { c: Card }) {
  if (c.live || c.breaking) return <span className="text-xs font-bold text-red">{c.live ? '● LIVE' : 'BREAKING'}</span>
  return <Link href={`/${c.catSlug}`} className="relative z-[1] -my-1 inline-block py-1 text-xs font-bold text-navy hover:underline">{c.cat}</Link>
}

function Lead({ c }: { c: Card }) {
  return (
    <article className="relative overflow-hidden rounded-[14px] border border-line bg-card sm:col-span-3 lg:col-span-7 lg:row-span-4">
      <Thumb c={c} big priority className="!rounded-none" sizes="(max-width: 1024px) 100vw, 680px" />
      <div className="px-3.5 pt-2.5 pb-4 lg:px-5 lg:pt-3.5 lg:pb-5">
        <Label c={c} />
        <h3 className="mt-0.5 text-[22px] leading-[1.35] font-extrabold text-pretty sm:text-[26px] lg:text-[30px]">
          <Link href={c.href} className="after:absolute after:inset-0">{c.title}</Link>
        </h3>
      </div>
    </article>
  )
}

function Small({ c, side }: { c: Card; side: boolean }) {
  return (
    <article className={`relative flex items-center gap-3 border-b border-line py-3 last:border-b-0 sm:block sm:overflow-hidden sm:rounded-[14px] sm:border sm:bg-card sm:py-0 sm:last:border-b ${side ? 'lg:col-span-5 lg:flex lg:items-center lg:gap-3 lg:p-2.5' : 'lg:col-span-3'}`}>
      <Thumb c={c} className={`!w-28 flex-none !rounded-[10px] sm:!w-full sm:!rounded-none ${side ? 'lg:!w-[168px] lg:!rounded-[10px]' : ''}`} sizes="(max-width: 720px) 112px, 300px" />
      <div className={`min-w-0 flex-1 sm:px-3.5 sm:pt-2.5 sm:pb-3.5 ${side ? 'lg:p-0' : ''}`}>
        <Label c={c} />
        <h3 className="mt-0.5 text-[15px] leading-[1.45] font-semibold sm:text-base sm:font-bold">
          <Link href={c.href} className="after:absolute after:inset-0">{c.title}</Link>
        </h3>
      </div>
    </article>
  )
}

export function TopStories({ lead, rest }: { lead: Card; rest: Card[] }) {
  return (
    <div data-top-stories className="sm:grid sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-12">
      <Lead c={lead} />
      {rest.length > 0 && (
        // Phone: the small stories sit in one card. From tablet up this wrapper disappears (display: contents) and each
        // small story becomes its own card in the grid.
        <div className="mt-3.5 rounded-[14px] border border-line bg-card px-3.5 sm:contents">
          {rest.map((c, n) => <Small key={c.id} c={c} side={n < SIDE} />)}
        </div>
      )}
    </div>
  )
}
