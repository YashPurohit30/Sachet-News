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
          const H = n ? 'h2' : 'h1'
          return (
            <Link key={c.id} href={c.href} className="slide">
              <Thumb c={c} priority={n === 0} sizes="(max-width: 1024px) 100vw, 700px" />
              <div className="ov">
                <span className="rounded-md bg-red px-2 py-[3px] font-latin text-xs font-extrabold text-white">{c.live ? '● LIVE' : c.breaking ? 'BREAKING' : n ? c.cat : 'बड़ी ख़बर'}</span>
                <H className="mt-2 mb-1 text-[clamp(21px,4.6vw,32px)] leading-[1.25] font-extrabold text-balance [text-shadow:0_1px_3px_rgba(0,0,0,.4)]">
                  {c.live && <span className="mr-1 font-latin text-[#ffb3bf]">LIVE:</span>}
                  {c.title}
                </H>
                <div className="text-[13px] text-white/80">{c.author} · <Ago at={c.at} /></div>
              </div>
            </Link>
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
