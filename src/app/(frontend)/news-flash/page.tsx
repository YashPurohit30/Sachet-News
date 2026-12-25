import type { Metadata } from 'next'
import Link from 'next/link'
import { getBreaking, getFlashes } from '@/lib/content'
import { mergeTicker } from '@/lib/flash'
import { pageMeta } from '@/lib/seo'
import { iso } from '@/lib/site'

export const revalidate = 60

const IST = 'Asia/Kolkata'
const today = () => new Intl.DateTimeFormat('hi-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: IST }).format(new Date())
const dayKey = (d: string | Date) => new Intl.DateTimeFormat('en-CA', { timeZone: IST }).format(new Date(d))
const time = (d: string) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: IST })
const shortDate = (d: string) => new Intl.DateTimeFormat('hi-IN', { day: 'numeric', month: 'short', timeZone: IST }).format(new Date(d))

async function load() {
  const [stories, flashes] = await Promise.all([getBreaking(30), getFlashes(100)])
  return mergeTicker(stories, flashes, 130)
}

export async function generateMetadata(): Promise<Metadata> {
  const items = await load()
  return pageMeta({
    title: `News Flash ${today()}: आज की बड़ी ख़बरें`,
    description: 'सचेत टुडे News Flash: आज की ब्रेकिंग ख़बरें और ताज़ा अपडेट, समय के साथ एक जगह।',
    canonical: '/news-flash',
    noindex: items.length === 0, // an empty list (just after midnight) is not worth indexing
  })
}

/** /news-flash (Raghav 2026-12-26): everything in the red bar, in full, newest first, with times. Today's News Flash
 *  headlines (plain text) and breaking stories (links); the list starts empty again at 12 am India time. */
export default async function NewsFlashPage() {
  const items = await load()
  const now = dayKey(new Date())
  return (
    <div className="mx-auto max-w-[760px]">
      <nav className="mt-4 flex flex-wrap gap-1.5 text-[13px] text-ink3" aria-label="ब्रेडक्रम्ब">
        <Link className="font-semibold text-red" href="/">होम</Link> › <span>News Flash</span>
      </nav>
      <h1 className="mt-2 mb-4 text-[clamp(24px,5vw,34px)] leading-[1.3] font-extrabold">
        <span lang="en">News Flash</span> {today()}
      </h1>
      {items.length === 0 ? (
        <p className="rounded-[14px] border border-line bg-card px-4 py-6 text-ink2">अभी कोई News Flash नहीं है। नई ख़बरें आते ही यहां दिखेंगी।</p>
      ) : (
        <ol data-flash-page className="rounded-[14px] border border-line bg-card px-4">
          {items.map((c) => (
            <li key={c.id} className="flex gap-3 border-b border-line py-3.5 last:border-b-0">
              <time dateTime={iso(c.at)} className="w-[62px] flex-none pt-0.5 font-latin text-[13px] font-bold text-red">
                {time(c.at)}
                {dayKey(c.at) !== now && <span className="block text-[11px] font-semibold text-ink3">{shortDate(c.at)}</span>}
              </time>
              <h2 className="text-[17px] leading-[1.6] font-bold">
                {c.href ? <Link href={c.href} className="hover:text-red hover:underline">{c.title}</Link> : c.title}
              </h2>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
