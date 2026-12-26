'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export type NavItem = { href: string; label: string; live?: boolean }

/** Horizontally scrolling section chips; plain <a> links so every section is crawlable. */
export function CatChips({ items }: { items: NavItem[] }) {
  const path = usePathname()
  const active = (h: string) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/'))
  return (
    <nav className="cats mx-auto flex max-w-[1180px] gap-1.5 overflow-x-auto px-3.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="सेक्शन">
      {items.map((i) =>
        // होम is a plain link: tapping it on the home page loads the newest page (a client-side Link would do nothing there)
        i.href === '/' ? (
          <a key={i.href} href="/" aria-current={active(i.href) ? 'page' : undefined}>{i.label}</a>
        ) : (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined} className={i.live ? 'font-extrabold' : ''}>
            {i.live && <i className="ldot" />}
            {i.label}
          </Link>
        ),
      )}
    </nav>
  )
}
