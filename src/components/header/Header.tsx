import Link from 'next/link'
import { getBreaking, getCategories, getLiveCount, getSettings } from '@/lib/content'
import { Logo } from '../Logo'
import { CatChips, type NavItem } from './CatChips'
import { DateBar } from './DateBar'
import { MenuDrawer } from './MenuDrawer'
import { Ticker } from './Ticker'

export async function Header() {
  const [allCats, liveCount, settings] = await Promise.all([getCategories(), getLiveCount(), getSettings()])
  const cats = allCats.filter((c) => c.showInMenu !== false) // removed from the menu in the CMS (Show in menu)
  const breaking = settings.homeSections?.showTicker === false ? [] : await getBreaking(8)
  const items: NavItem[] = [
    { href: '/', label: 'होम' },
    { href: '/latest', label: 'ताज़ा ख़बरें' },
    ...(liveCount ? [{ href: '/live', label: 'LIVE', live: true }] : []),
    ...cats.map((c) => ({ href: `/${c.slug}`, label: c.name })),
  ]
  return (
    <>
      <DateBar />
      <header className="sticky top-0 z-50 bg-card shadow-[0_1px_0_var(--line)]">
        <div className="bg-navy text-white">
          <div className="wrap flex h-16 items-center gap-2">
            <MenuDrawer cats={cats.map((c) => ({ slug: c.slug, name: c.name, group: c.group }))} hasLive={liveCount > 0} />
            <div className="flex-1" />
            <Link href="/"><span className="sr-only">Sachet News – सचेत न्यूज़ होम</span><Logo /></Link>
            <div className="flex-1" />
            <Link href="/search" aria-label="खोजें" className="grid size-11 place-items-center rounded-full hover:bg-white/15">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </Link>
          </div>
        </div>
        <CatChips items={items} />
        <Ticker items={breaking} />
      </header>
    </>
  )
}
