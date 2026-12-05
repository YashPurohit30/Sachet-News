'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { Card } from '@/lib/content'
import { RowN } from '../Cards'

type Tab = { slug: string; name: string; items: Card[] }

/** राज्यवार ख़बरें: state tabs switch a list of up to 5 plain rows. Last tab is remembered on the device. */
export function StateCard({ tabs }: { tabs: Tab[] }) {
  const [sel, setSel] = useState(tabs[0]?.slug)
  useEffect(() => {
    const s = localStorage.getItem('sn-state')
    if (s && tabs.some((t) => t.slug === s)) setSel(s)
  }, [tabs])
  const cur = tabs.find((t) => t.slug === sel) ?? tabs[0]
  if (!cur) return null
  return (
    <div className="rounded-[14px] border border-line bg-card px-3.5 pt-3 pb-3.5">
      <div role="group" aria-label="राज्य चुनें" className="flex items-center gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => (
          <button key={t.slug} type="button" aria-pressed={t.slug === sel} onClick={() => { setSel(t.slug); localStorage.setItem('sn-state', t.slug) }}
            className={`flex min-h-10 flex-none items-center rounded-full border px-3.5 text-sm font-bold whitespace-nowrap ${t.slug === sel ? 'border-red bg-red text-white' : 'border-line bg-card text-ink'}`}>
            {t.name}
          </button>
        ))}
      </div>
      <div>
        {cur.items.length ? cur.items.map((c) => <RowN key={c.id} c={c} />) : (
          <div className="px-4 py-8 text-center text-ink3"><b className="mb-1 block text-ink">अभी इस राज्य की कोई ख़बर नहीं</b>जल्द ही नई ख़बरें जोड़ी जाएँगी।</div>
        )}
      </div>
      <Link href={`/${cur.slug}`} className="mt-1.5 block rounded-xl bg-chip p-3 text-center font-bold text-red">{cur.name} की और ख़बरें →</Link>
    </div>
  )
}
