'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const I = (d: string) => <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d={d} /></svg>
const TABS = [
  { href: '/', label: 'होम', icon: I('M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z') },
  { href: '/latest', label: 'ताजा', icon: I('M4 6h16M4 12h16M4 18h10') },
  { href: '/search', label: 'खोजें', icon: <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg> },
]

/** App-style bottom bar on phones (hidden ≥1024px). Saved-stories tab comes with reader bookmarks. */
export function BottomNav() {
  const path = usePathname()
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[60] flex border-t border-line bg-card lg:hidden" style={{ height: 'calc(var(--bh) + env(safe-area-inset-bottom))', paddingBottom: 'env(safe-area-inset-bottom)' }} aria-label="ऐप नेविगेशन">
      {TABS.map((t) => {
        const on = t.href === '/' ? path === '/' : path.startsWith(t.href)
        return (
          t.href === '/' ? (
            // plain link: on the home page it reloads the newest page
            <a key={t.href} href="/" aria-current={on ? 'page' : undefined} className={`flex flex-1 flex-col items-center justify-center gap-[3px] text-[11px] font-semibold ${on ? 'text-red' : 'text-ink3'}`}>
              {t.icon}
              <span>{t.label}</span>
            </a>
          ) : (
            <Link key={t.href} href={t.href} aria-current={on ? 'page' : undefined} className={`flex flex-1 flex-col items-center justify-center gap-[3px] text-[11px] font-semibold ${on ? 'text-red' : 'text-ink3'}`}>
              {t.icon}
              <span>{t.label}</span>
            </Link>
          )
        )
      })}
    </nav>
  )
}
