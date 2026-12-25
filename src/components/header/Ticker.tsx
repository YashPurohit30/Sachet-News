import Link from 'next/link'
import type { TickerItem } from '@/lib/flash'

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

function Line({ c, clamp }: { c: TickerItem; clamp?: boolean }) {
  const text = <span className={clamp ? 'line-clamp-2 sm:line-clamp-1' : undefined}>{c.title}</span>
  return c.href ? <Link href={c.href} className="hover:underline">{text}</Link> : <span data-flash>{text}</span>
}

/**
 * Red Breaking bar (Raghav 2026-12-26): only the newest item shows, standing still (no sideways scrolling); "और N" opens
 * the full list below the bar (newest first, the one in the bar included). Breaking stories are links, News Flash headlines plain text. No JavaScript (<details>).
 */
export function Ticker({ items }: { items: TickerItem[] }) {
  if (!items.length) return null
  const [first, ...rest] = items
  return (
    <div className="ticker relative bg-red text-sm text-white" aria-label="Breaking News">
      <div className="flex items-stretch">
        <strong lang="en" className="z-[1] flex flex-none items-center bg-red-d px-3 font-latin text-xs font-extrabold tracking-[0.5px]">● BREAKING NEWS</strong>
        <div className="flex min-w-0 flex-1 items-center px-3 py-[9px] leading-[1.5] font-semibold">
          <Line c={first} clamp />
        </div>
        {rest.length > 0 && (
          <details className="tick-more flex-none">
            <summary aria-label={`बाकी ${rest.length} ब्रेकिंग ख़बरें`} className="flex h-full min-h-11 cursor-pointer list-none items-center gap-1 border-l border-white/25 px-3 text-xs font-bold whitespace-nowrap select-none">
              और {rest.length}
              <svg viewBox="0 0 24 24" className="tick-chev size-4" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </summary>
            <ul className="absolute inset-x-0 top-full z-40 max-h-[60vh] overflow-y-auto bg-red-d shadow-[0_8px_18px_rgba(0,0,0,0.25)]">
              {/* the newest one again, in full: on a phone the bar cuts it after 2 lines */}
              {items.map((c) => (
                <li key={c.id} className="wrap flex gap-3 border-t border-white/15 py-2.5 leading-[1.6]">
                  <time dateTime={c.at} className="flex-none pt-px font-latin text-xs text-white/75">{time(c.at)}</time>
                  <Line c={c} />
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  )
}
