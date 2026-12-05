import Link from 'next/link'
import { Ad, CatBlock, Empty, RowN, Section } from '@/components/Cards'
import { Slider } from '@/components/home/Slider'
import { StateCard } from '@/components/home/StateCard'
import { SubscribeBox } from '@/components/home/SubscribeBox'
import { HOME_BLOCKS, STATE_SLUGS, getCategories, getLatest, getSettings } from '@/lib/content'

export const revalidate = 60

export default async function HomePage() {
  const [all, cats, settings] = await Promise.all([getLatest(80), getCategories(), getSettings()])
  const name = (slug: string) => cats.find((c) => c.slug === slug)?.name ?? slug
  const sections = settings.homeSections

  // Slider: lead story → breaking → trending (max 4). Live posts rank with breaking.
  const slides = [...new Map([all.find((c) => c.featured), ...all.filter((c) => c.breaking), ...all.filter((c) => c.trending)].filter(Boolean).map((c) => [c!.id, c!])).values()].slice(0, 4)
  const rest = all.filter((c) => !slides.includes(c)).slice(0, 8)
  const states = STATE_SLUGS.filter((s) => cats.some((c) => c.slug === s)).map((slug) => ({ slug, name: name(slug), items: all.filter((c) => c.catSlug === slug).slice(0, 5) }))
  const blocks = HOME_BLOCKS.filter((s) => cats.some((c) => c.slug === s))
  const trending = all.filter((c) => c.trending).slice(0, 5)

  if (!all.length) return <Empty title="अभी कोई ख़बर प्रकाशित नहीं हुई है" text="/admin में जाकर पहली ख़बर जोड़ें।" />

  return (
    <>
      <Ad kind="top" />
      <section className="mt-[22px] grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Slider items={slides} />
        <aside className="self-start rounded-[14px] border border-line bg-card px-3.5 py-1" aria-label="ताज़ा ख़बरें">
          <div className="sh !mt-3.5 !mb-1"><h2>ताज़ा ख़बरें</h2><Link href="/latest">सभी देखें →</Link></div>
          {rest.map((c) => <RowN key={c.id} c={c} />)}
        </aside>
      </section>

      {states.length > 0 && <Section title="राज्यवार ख़बरें"><StateCard tabs={states} /></Section>}
      <SubscribeBox />

      {sections?.showRates && settings.rates && settings.rates.length > 0 && (
        <Section title="आज के भाव">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {settings.rates.map((r) => (
              <div key={r.id} className="rounded-xl border border-line bg-card p-3">
                <small className="block text-[13px] text-ink3">{r.label}</small>
                <b className="block font-latin text-xl whitespace-nowrap">{r.value}</b>
                <i className="text-[13px] font-bold whitespace-nowrap not-italic">{r.change}</i>
              </div>
            ))}
          </div>
        </Section>
      )}
      {sections?.showTrending && trending.length > 0 && (
        <Section title="ट्रेंडिंग">
          <ol className="rounded-[14px] border border-line bg-card px-3.5">
            {trending.map((c, n) => (
              <li key={c.id} className="flex gap-3 border-b border-line py-3 last:border-0">
                <span className="min-w-8 text-[22px] leading-none font-extrabold text-red">{String(n + 1).padStart(2, '0')}</span>
                <Link href={c.href} className="text-[15px] leading-[1.4] font-semibold">{c.title}</Link>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <div className="grid gap-x-[22px] md:grid-cols-2">
        {blocks.map((slug) => <CatBlock key={slug} slug={slug} name={name(slug)} items={all.filter((c) => c.catSlug === slug).slice(0, 3)} />)}
      </div>
      <Ad kind="mid" />
      <SubscribeBox />
    </>
  )
}
