'use client'
import { useState } from 'react'
import { ICONS } from './Social'

const EXTRA: Record<string, React.ReactNode> = {
  telegram: <path d="M21 4 3 11l5.5 2 2 6 3-4 5 3.5zM8.5 13l9-6.5-7 7.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />,
  reddit: (
    <>
      <ellipse cx="12" cy="14.5" rx="8" ry="5.5" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="9" cy="14" r="1.2" fill="currentColor" />
      <circle cx="15" cy="14" r="1.2" fill="currentColor" />
      <path d="M12 9V4.5l3.5 1M9.5 17c1.5 1 3.5 1 5 0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="17.5" cy="5" r="1.6" fill="currentColor" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
}

/** Share a story: WhatsApp, Facebook, X, Telegram, Reddit and copy link (plain links, no third-party scripts). Reddit was removed on 2026-12-26 and put back the same day (Raghav). */
export function ShareBar({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false)
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)
  const links = [
    { key: 'whatsapp', label: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}`, icon: ICONS.whatsapp, bg: '#25D366' },
    { key: 'facebook', label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, icon: ICONS.facebook, bg: '#1877F2' },
    { key: 'x', label: 'X', href: `https://x.com/intent/post?text=${t}&url=${u}`, icon: ICONS.x, bg: '#000' },
    { key: 'telegram', label: 'Telegram', href: `https://t.me/share/url?url=${u}&text=${t}`, icon: EXTRA.telegram, bg: '#229ED9' },
    { key: 'reddit', label: 'Reddit', href: `https://www.reddit.com/submit?url=${u}&title=${t}`, icon: EXTRA.reddit, bg: '#FF4500' },
  ]
  const btn = 'grid size-11 flex-none place-items-center rounded-full text-white transition-opacity hover:opacity-85'
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }
  return (
    <div className="my-3 flex flex-wrap items-center gap-2" role="group" aria-label="ख़बर शेयर करें">
      <span className="mr-0.5 hidden text-[13px] font-bold text-ink3 sm:inline" aria-hidden="true">शेयर करें:</span>
      {links.map((l) => (
        <a key={l.key} href={l.href} target="_blank" rel="noopener nofollow" aria-label={`${l.label} पर शेयर करें`} title={l.label} className={btn} style={{ background: l.bg }}>
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">{l.icon}</svg>
        </a>
      ))}
      <button type="button" onClick={copy} aria-label="लिंक कॉपी करें" title="लिंक कॉपी करें" className={`${btn} bg-chip !text-ink2`}>
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">{EXTRA.link}</svg>
      </button>
      <span aria-live="polite" className="basis-full text-[13px] font-bold text-red empty:hidden sm:basis-auto">{copied ? 'लिंक कॉपी हो गया' : ''}</span>
    </div>
  )
}
