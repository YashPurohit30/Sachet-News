'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { Card } from '@/lib/content'
import { Ago } from '../Ago'
import { Thumb } from '../Thumb'

/** Lead slider (on desktop the 2 cards sit side by side): swipe/scroll-snap, dots, auto-advance 5 s (pauses on touch/hover; off with reduced motion). */
export function Slider({ items }: { items: Card[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const paused = useRef(false)
  const go = (n: number) => {
    const el = ref.current
    if (el) el.scrollTo({ left: n * el.clientWidth, behavior: 'smooth' })
  }
  useEffect(() => {
    if (items.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => {
      if (paused.current) return
      const el = ref.current
      if (!el) return
      go((Math.round(el.scrollLeft / el.clientWidth) + 1) % items.length)
    }, 5000)
    return () => clearInterval(id)
  }, [items.length])

  return (
    <div className="min-w-0" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)} onTouchStart={() => (paused.current = true)} onTouchEnd={() => setTimeout(() => (paused.current = false), 4000)}>
      <div ref={ref} className="slides" aria-label="बड़ी ख़बरें" onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {items.map((c, n) => {
          const badge = 'rounded-md bg-red px-2 py-[3px] font-latin text-xs font-extrabold text-white'
          // A full-size link behind the text makes the whole slide open the story; the overlay lets taps through
          // except on its own links (headline, category, author).
          return (
            <article key={c.id} className="slide">
              <Link href={c.href} tabIndex={-1} aria-hidden="true" className="absolute inset-0 z-[2]" />
              <Thumb c={c} priority={n === 0} sizes="(max-width: 1024px) 100vw, 700px" />
              <div className="ov pointer-events-none">
                {c.live || c.breaking ? (
                  <span className={badge}>{c.live ? '● LIVE' : 'BREAKING'}</span>
                ) : (
                  <Link href={`/${c.catSlug}`} className={`${badge} pointer-events-auto inline-block hover:underline`}>{c.cat}</Link>
                )}
                <h3 className="mt-2 mb-1 text-[clamp(21px,4.6vw,32px)] leading-[1.25] font-extrabold text-balance [text-shadow:0_1px_3px_rgba(0,0,0,.4)]">
                  <Link href={c.href} className="pointer-events-auto">
                    {c.live && <span className="mr-1 font-latin text-[#ffb3bf]">LIVE:</span>}
                    {c.title}
                  </Link>
                </h3>
                <div className="text-[13px] text-white/80">
                  {c.authorHref ? <Link href={c.authorHref} className="pointer-events-auto hover:underline">{c.author}</Link> : c.author} · <Ago at={c.at} />
                </div>
              </div>
            </article>
          )
        })}
      </div>
      {items.length > 1 && (
        <div className="dots lg:!hidden" role="group" aria-label="स्लाइड चुनें">
          {items.map((c, n) => <button key={c.id} type="button" aria-label={`स्लाइड ${n + 1}`} aria-current={n === i} onClick={() => go(n)} />)}
        </div>
      )}
    </div>
  )
}
