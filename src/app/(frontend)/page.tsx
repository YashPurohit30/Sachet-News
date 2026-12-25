import type { Metadata } from 'next'
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { SITE_NAME_HI, SITE_URL } from '@/lib/site'
import { JsonLd } from '@/components/JsonLd'
import { itemListLd, webPageLd } from '@/lib/schema'
import { CatBlock, Empty, Section } from '@/components/Cards'
import { AdSlot } from '@/components/AdSlot'
import { TopStories } from '@/components/home/TopStories'
import { StateCard } from '@/components/home/StateCard'
import { SubscribeBox } from '@/components/home/SubscribeBox'
import { getLatestHoroscope, getStories, dayLabel, signLabel } from '@/lib/extras'
import Image from 'next/image'
import type { Media } from '@/payload-types'
import { HOME_BLOCKS, STATE_SLUGS, getCategories, getLatest, getSettings } from '@/lib/content'

export const revalidate = 60
const HOME_TITLE = `${SITE_NAME_HI} – Hindi News, ताज़ा हिंदी ख़बरें, ब्रेकिंग न्यूज़`
const HOME_DESCRIPTION = 'सचेत टुडे पर पढ़ें देश, दुनिया, उत्तर प्रदेश, मध्य प्रदेश, बिहार, दिल्ली-एनसीआर, हरियाणा, खेल, बिजनेस और मनोरंजन की ताज़ा हिंदी ख़बरें और ब्रेकिंग न्यूज़। आपका जागरुकता, देश की ताकत।'
export const metadata: Metadata = pageMeta({ title: HOME_TITLE, absoluteTitle: true, description: HOME_DESCRIPTION, canonical: '/' })

export default async function HomePage() {
  const [all, cats, settings] = await Promise.all([getLatest(80), getCategories(), getSettings()])
  const [horo, stories] = await Promise.all([
    settings.homeSections?.showHoroscope ? getLatestHoroscope() : null,
    settings.homeSections?.showWebStories ? getStories(8) : [],
  ])
  const name = (slug: string) => cats.find((c) => c.slug === slug)?.name ?? slug
  const sections = settings.homeSections

  // Top: story no. 1 big = Display Order position 1 (else the newest Breaking story, else the newest story).
  // Then 12 small cards: the other Display Order stories in their order, then the newest. No story twice.
  const leads = all.filter((c) => c.featured).sort((x, y) => x.rank - y.rank)
  const lead = leads[0] ?? all.find((c) => c.breaking) ?? all[0]
  const rest = [...new Set([...leads, ...all])].filter((c) => c !== lead).slice(0, 12)
  const states = STATE_SLUGS.filter((s) => cats.some((c) => c.slug === s && c.showInMenu !== false)).map((slug) => ({ slug, name: name(slug), items: all.filter((c) => c.cats.includes(slug)).slice(0, 5) }))
  const blocks = HOME_BLOCKS.filter((s) => cats.some((c) => c.slug === s && c.showInMenu !== false)) // categories removed in the CMS (Show in menu) leave the home page too
  const trending = all.filter((c) => c.trending).slice(0, 5)

  if (!all.length) return <Empty title="अभी कोई ख़बर प्रकाशित नहीं हुई है" text="/admin में जाकर पहली ख़बर जोड़ें।" />

  return (
    <>
      <JsonLd data={webPageLd(HOME_TITLE, SITE_URL, HOME_DESCRIPTION)} />
      {lead && <JsonLd data={itemListLd([lead, ...rest], 'बड़ी ख़बरें')} />}
      {/* Page heading for search engines and screen readers; the design starts straight with the lead stories. */}
      <h1 className="sr-only">{`${SITE_NAME_HI}: ताज़ा हिंदी ख़बरें`}</h1>
      <AdSlot kind="top" page="home" />
      <section className="mt-[22px]" aria-labelledby="home-top">
        <h2 id="home-top" className="sr-only">बड़ी ख़बरें</h2>
        <TopStories lead={lead} rest={rest} />
      </section>

      {states.length > 0 && <Section title="राज्यवार ख़बरें"><StateCard tabs={states} /></Section>}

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
