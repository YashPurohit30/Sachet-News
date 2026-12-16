import type { Metadata } from 'next'
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { SITE_NAME_HI } from '@/lib/site'
import { CatBlock, Empty, RowN, Section } from '@/components/Cards'
import { AdSlot } from '@/components/AdSlot'
import { Slider } from '@/components/home/Slider'
import { StateCard } from '@/components/home/StateCard'
import { SubscribeBox } from '@/components/home/SubscribeBox'
import { getLatestHoroscope, getStories, dayLabel, signLabel } from '@/lib/extras'
import Image from 'next/image'
import type { Media } from '@/payload-types'
import { HOME_BLOCKS, STATE_SLUGS, getCategories, getLatest, getSettings } from '@/lib/content'

export const revalidate = 60
export const metadata: Metadata = pageMeta({
  title: `${SITE_NAME_HI} – Hindi News, ताज़ा हिंदी ख़बरें, ब्रेकिंग न्यूज़`,
  absoluteTitle: true,
  description: 'सचेत न्यूज़ पर पढ़ें देश, दुनिया, उत्तर प्रदेश, मध्य प्रदेश, बिहार, दिल्ली-एनसीआर, हरियाणा, खेल, बिजनेस और मनोरंजन की ताज़ा हिंदी ख़बरें और ब्रेकिंग न्यूज़। आपका जागरुकता, देश की ताकत।',
  canonical: '/',
})

export default async function HomePage() {
  const [all, cats, settings] = await Promise.all([getLatest(80), getCategories(), getSettings()])
  const [horo, stories] = await Promise.all([
    settings.homeSections?.showHoroscope ? getLatestHoroscope() : null,
    settings.homeSections?.showWebStories ? getStories(8) : [],
  ])
  const name = (slug: string) => cats.find((c) => c.slug === slug)?.name ?? slug
  const sections = settings.homeSections

  // Slider: Lead stories in the editor's order (Lead position 1, 2, …) → breaking → trending (max 4).
  const leads = all.filter((c) => c.featured).sort((x, y) => x.rank - y.rank)
  const slides = [...new Map([...leads, ...all.filter((c) => c.breaking), ...all.filter((c) => c.trending)].filter(Boolean).map((c) => [c!.id, c!])).values()].slice(0, 4)
  const rest = all.filter((c) => !slides.includes(c)).slice(0, 8)
  const states = STATE_SLUGS.filter((s) => cats.some((c) => c.slug === s && c.showInMenu !== false)).map((slug) => ({ slug, name: name(slug), items: all.filter((c) => c.cats.includes(slug)).slice(0, 5) }))
  const blocks = HOME_BLOCKS.filter((s) => cats.some((c) => c.slug === s && c.showInMenu !== false)) // categories removed in the CMS (Show in menu) leave the home page too
  const trending = all.filter((c) => c.trending).slice(0, 5)

  if (!all.length) return <Empty title="अभी कोई ख़बर प्रकाशित नहीं हुई है" text="/admin में जाकर पहली ख़बर जोड़ें।" />

  return (
    <>
      <AdSlot kind="top" page="home" />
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
      {stories && stories.length > 0 && (
        <Section title="वेब स्टोरी" more={{ href: '/web-stories', label: 'सभी देखें →' }}>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {stories.map((st) => { const c = st.cover as Media | null; return (
              <Link key={st.id} href={`/web-stories/${st.slug}`} className="relative block aspect-[9/16] w-[140px] flex-none overflow-hidden rounded-xl bg-chip">
                {c?.url && <Image src={c.sizes?.card?.url || c.url} alt={c.alt} fill sizes="140px" className="object-cover" />}
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-8 text-[13px] leading-snug font-bold text-white">{st.title}</span>
              </Link>) })}
          </div>
        </Section>
      )}
      {horo && horo.signs && (
        <Section title="आज का राशिफल" more={{ href: '/rashifal', label: 'सभी राशियाँ →' }}>
          <p className="mb-2 text-[13px] text-ink3">{dayLabel(horo.date)}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {horo.signs.map((x) => <Link key={x.id} href="/rashifal" className="rounded-xl border border-line bg-card py-3 text-center font-bold">{signLabel[x.sign] ?? x.sign}</Link>)}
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
        {blocks.map((slug) => <CatBlock key={slug} slug={slug} name={name(slug)} items={all.filter((c) => c.cats.includes(slug)).slice(0, 3)} />)}
      </div>
      <AdSlot kind="mid" page="home" />
      <SubscribeBox />
    </>
  )
}
