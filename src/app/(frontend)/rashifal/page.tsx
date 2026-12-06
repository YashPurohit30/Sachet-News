import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'
import { getLatestHoroscope, dayLabel, signLabel } from '@/lib/extras'
import { Empty } from '@/components/Cards'

export const revalidate = 300
export async function generateMetadata(): Promise<Metadata> {
  const h = await getLatestHoroscope()
  return pageMeta({ title: 'आज का राशिफल (Rashifal Today in Hindi)', description: 'मेष से मीन तक सभी 12 राशियों का आज का राशिफल हिंदी में – करियर, सेहत, परिवार और धन की भविष्यवाणी।', canonical: '/rashifal', noindex: !h })
}

export default async function Rashifal() {
  const h = await getLatestHoroscope()
  if (!h) return <><h1 className="mt-4 text-[clamp(24px,5vw,34px)] font-extrabold">आज का राशिफल</h1><Empty title="राशिफल जल्द आएगा" text="आज का राशिफल अभी प्रकाशित नहीं हुआ है।" /></>
  return (
    <div className="mx-auto max-w-[760px]">
      <h1 className="mt-4 mb-1 text-[clamp(24px,5vw,34px)] font-extrabold">आज का राशिफल</h1>
      <p className="mb-4 text-sm text-ink3">{dayLabel(h.date)}</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {h.signs?.map((s) => (
          <section key={s.id} className="rounded-xl border border-line bg-card p-3.5">
            <h2 className="mb-1 font-extrabold text-red">{signLabel[s.sign] ?? s.sign}</h2>
            <p className="text-[15px] leading-[1.7]">{s.text}</p>
          </section>
        ))}
      </div>
    </div>
  )
}
