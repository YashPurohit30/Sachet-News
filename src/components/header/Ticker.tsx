import Link from 'next/link'
import type { TickerItem } from '@/lib/flash'

/**
 * Red "News Flash" bar (Raghav 2026-12-26): only the newest item (News Flash headline or breaking story), standing
 * still. The whole bar links to /news-flash, the full list with times. No arrow, no JavaScript.
 */
export function Ticker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null
  return (
    <div className="ticker bg-red text-sm text-white" aria-label="News Flash">
      <Link href="/news-flash" className="flex items-stretch hover:bg-red-d">
        <strong lang="en" className="flex flex-none items-center bg-red-d px-3 font-latin text-xs font-extrabold tracking-[0.5px]">● NEWS FLASH</strong>
        <span className="flex min-w-0 flex-1 items-center px-3 py-[9px] leading-[1.5] font-semibold">
          <span className="line-clamp-2 sm:line-clamp-1">{items[0].title}</span>
        </span>
      </Link>
    </div>
  )
}
