import Link from 'next/link'
import type { TickerItem } from '@/lib/flash'

/** Breaking ticker: breaking stories (links) and News Flash headlines (plain text). The list is duplicated so the CSS
 *  marquee loops seamlessly; pauses on hover, touch and keyboard focus. */
export function Ticker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null
  const run = (hidden: boolean) =>
    items.map((c) =>
      c.href ? (
        <Link key={`${hidden}-${c.id}`} href={c.href} tabIndex={hidden ? -1 : undefined} aria-hidden={hidden || undefined}>
          <span>{c.title}</span>
        </Link>
      ) : (
        <span key={`${hidden}-${c.id}`} data-flash aria-hidden={hidden || undefined}>
          <span>{c.title}</span>
        </span>
      ),
    )
  return (
    <div className="ticker flex items-center overflow-hidden bg-red text-sm text-white" aria-label="Breaking News">
      <strong lang="en" className="z-[1] flex-none bg-red-d px-3 py-[9px] font-latin text-xs font-extrabold tracking-[0.5px]">● BREAKING NEWS</strong>
      <div className="flex-1 overflow-hidden pl-3.5">
        <div className="track">{run(false)}{run(true)}</div>
      </div>
    </div>
  )
}
