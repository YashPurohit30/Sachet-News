import Link from 'next/link'
import type { Card } from '@/lib/content'
import { Empty, Section, StoryCard } from './Cards'
import { AdRail, AdSlot, FlexAds, railBanners, type AdPage } from './AdSlot'

/** Grid of story cards with crawlable prev/next links (used by category, latest, live, search).
 *  Headings: the list title is the page H1, the first story H2, every other story H3. */
export async function StoryList({ title, items, base, page = 1, hasNext = false, hasPrev = false, intro, adPage = 'list', categoryIds, h1 = false }: { h1?: boolean; adPage?: AdPage; categoryIds?: number[]; title: React.ReactNode; items: Card[]; base: string; page?: number; hasNext?: boolean; hasPrev?: boolean; intro?: string | null }) {
  const sep = base.includes('?') ? '&' : '?'
  const rail = await railBanners(adPage, categoryIds ?? [])
  const href = (p: number) => (p > 1 ? `${base}${sep}page=${p}` : base)
  return (
    <>
      <AdSlot kind="top" page={adPage} categoryIds={categoryIds} />
      <FlexAds spot="any_page_top" page={adPage} categoryIds={categoryIds} eager />
      <div className={rail.length ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-7' : undefined}>
      <div>
      <Section title={title} h1={h1}>
        {intro && <p className="mb-3.5 text-ink2">{intro}</p>}
        {items.length ? (
          <div className={`grid gap-3.5 sm:grid-cols-2 ${rail.length ? '' : 'lg:grid-cols-3'}`}>{items.map((c, n) => <StoryCard key={c.id} c={c} heading={h1 && n === 0 ? 'h2' : 'h3'} priority={n === 0} />)}</div>
        ) : (
          <Empty title="अभी इस सेक्शन में कोई ख़बर नहीं" text="जल्द ही नई ख़बरें जोड़ी जाएँगी।" />
        )}
        <nav className="mt-5 flex justify-between gap-3" aria-label="पेज">
          {hasPrev ? <Link rel="prev" href={href(page - 1)} className="rounded-xl bg-chip px-4 py-3 font-bold">← नई ख़बरें</Link> : <span />}
          {hasNext ? <Link rel="next" href={href(page + 1)} className="rounded-xl bg-chip px-4 py-3 font-bold">पुरानी ख़बरें →</Link> : <span />}
        </nav>
      </Section>
      </div>
      <AdRail items={rail} />
      </div>
    </>
  )
}
