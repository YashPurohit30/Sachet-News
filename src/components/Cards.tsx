import Link from 'next/link'
import type { Card } from '@/lib/content'
import { Ago } from './Ago'
import { Thumb } from './Thumb'

export const Title = ({ c }: { c: Card }) => (
  <>
    {c.live && <span className="mr-1 font-latin font-extrabold text-red">LIVE:</span>}
    {c.title}
  </>
)

/** Plain row: small photo left (centred on the text), headline right, no category label. Same look as the home NewsCard row. */
export function RowN({ c }: { c: Card }) {
  return (
    <article className="flex items-center gap-3 border-b border-line py-3 last:border-0">
      <Link href={c.href} tabIndex={-1} aria-hidden="true" className="flex-none">
        <Thumb c={c} className="!w-28 !rounded-[10px]" sizes="112px" />
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] leading-[1.45] font-semibold">
          <Link href={c.href}><Title c={c} /></Link>
        </h3>
        <div className="mt-1 text-[13px] text-ink3"><Ago at={c.at} /></div>
      </div>
    </article>
  )
}

/**
 * Normal story under the home lead cards. Phone: compact row (small photo left, category + headline right), so it never
 * looks like a lead story. Tablet/desktop: small card with the photo on top.
 */
export function NewsCard({ c }: { c: Card }) {
  // The headline link covers the whole card (after:inset-0); the category label is its own link on top of it.
  return (
    <article className="relative border-b border-line last:border-0 sm:overflow-hidden sm:rounded-[14px] sm:border sm:bg-card sm:last:border">
      <div className="flex items-center gap-3 py-3 sm:block sm:py-0">
        <Thumb c={c} className="!w-28 flex-none !rounded-[10px] sm:!w-full sm:!rounded-none" sizes="(max-width: 640px) 112px, 300px" />
        <div className="min-w-0 flex-1 sm:px-3.5 sm:pt-3 sm:pb-3.5">
          {c.breaking || c.live ? (
            <span className="text-xs font-bold text-red">{c.live ? '● LIVE' : 'BREAKING'}</span>
          ) : (
            <Link href={`/${c.catSlug}`} className="relative z-[1] -my-1 inline-block py-1 text-xs font-bold text-navy hover:underline">{c.cat}</Link>
          )}
          <h3 className="mt-0.5 text-[15px] leading-[1.45] font-semibold sm:text-base sm:font-bold"><Link href={c.href} className="after:absolute after:inset-0"><Title c={c} /></Link></h3>
          <div className="mt-1 text-[13px] text-ink3"><Ago at={c.at} /></div>
        </div>
      </div>
    </article>
  )
}

/** Card with category tag over the photo (category / latest / search pages). */
export function StoryCard({ c, heading = 'h3', priority = false }: { c: Card; heading?: 'h2' | 'h3'; priority?: boolean }) {
  const H = heading
  // The headline link covers the whole card; the category label and the author are their own links on top of it.
  return (
    <article className="relative overflow-hidden rounded-[14px] border border-line bg-card">
      <Thumb c={c} tag tagLink className="!rounded-none" priority={priority} />
      <div className="px-3.5 pt-3 pb-3.5">
        <H className="text-base leading-[1.35] font-bold"><Link href={c.href} className="after:absolute after:inset-0"><Title c={c} /></Link></H>
        <div className="mt-1.5 text-[13px] text-ink3">
          {c.authorHref ? <Link href={c.authorHref} className="relative z-[1] hover:text-red hover:underline">{c.author}</Link> : c.author} · <Ago at={c.at} />
        </div>
      </div>
    </article>
  )
}

export function Section({ title, more, children, h1 = false }: { title: React.ReactNode; more?: { href: string; label: string }; children: React.ReactNode; h1?: boolean }) {
  const H = h1 ? 'h1' : 'h2' // the page's main heading uses the same look as section headings
  return (
    <section className="mt-[22px]">
      <div className="sh">
        <H>{title}</H>
        {more && <Link href={more.href}>{more.label}</Link>}
      </div>
      {children}
    </section>
  )
}

/** Home block: 1 big photo story + 2 plain rows + red "X की अन्य ख़बरें" button. */
export function CatBlock({ name, slug, items }: { name: string; slug: string; items: Card[] }) {
  if (!items.length) return null
  const [big, ...rest] = items
  return (
    <Section title={<Link href={`/${slug}`}>{name}</Link>}>
      <div className="rounded-[14px] border border-line bg-card px-3.5 pt-3 pb-[18px]">
        <Link href={big.href} className="block pb-3">
          <Thumb c={big} className="!aspect-[16/10]" sizes="(max-width: 900px) 100vw, 560px" />
          <h3 className="mt-2.5 text-[19px] leading-[1.4] font-extrabold"><Title c={big} /></h3>
          <div className="mt-1.5 text-[13px] text-ink3"><Ago at={big.at} /></div>
        </Link>
        {rest.map((c) => (
          <div key={c.id} className="border-t border-line"><RowN c={c} /></div>
        ))}
        <Link href={`/${slug}`} className="mx-auto mt-3.5 block w-max max-w-full rounded-full bg-red px-[30px] py-[13px] text-center font-bold text-white">
          {name} की अन्य ख़बरें
        </Link>
      </div>
    </Section>
  )
}

export function Ad({ kind }: { kind: 'top' | 'mid' | 'in' }) {
  const m = kind === 'top' ? '320×100' : '300×250'
  return (
    <div className={`ad ad-${kind}`} role="complementary" aria-label="विज्ञापन">
      <span className="sm:hidden">विज्ञापन की जगह · {m}</span>
      <span className="hidden sm:inline">विज्ञापन की जगह · {kind === 'in' ? '300×250' : '728×90'}</span>
    </div>
  )
}

export const Empty = ({ title, text }: { title: string; text?: string }) => (
  <div className="px-4 py-10 text-center text-ink3">
    <b className="mb-1.5 block text-lg text-ink">{title}</b>
    {text}
  </div>
)
