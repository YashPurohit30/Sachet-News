'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Logo } from '../Logo'

type Cat = { slug: string; name: string; group?: string | null }

/** ☰ button + slide-in drawer. Closes on link, overlay, ✕ or Esc. */
export function MenuDrawer({ cats, hasLive }: { cats: Cat[]; hasLive: boolean }) {
  const [open, setOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open])

  // Utility sits at the top; Desh and Duniya are their own links; states and the rest stay in groups
  const TOP = ['utility']
  const top = cats.filter((c) => TOP.includes(c.slug))
  const rest = cats.filter((c) => !TOP.includes(c.slug))
  const by = (g: string) => rest.filter((c) => (c.group ?? 'other') === g)
  const close = () => setOpen(false)
  const Group = ({ label, items }: { label: string; items: Cat[] }) =>
    items.length ? (
      <details>
        <summary>{label}</summary>
        {items.map((c) => <Link key={c.slug} href={`/${c.slug}`} onClick={close}>{c.name}</Link>)}
      </details>
    ) : null

  return (
    <>
      <button className="grid size-11 place-items-center rounded-full hover:bg-white/15" aria-label="मेन्यू खोलें" aria-expanded={open} aria-controls="drawer" onClick={() => setOpen(true)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
      <div id="drawer" className={`drawer text-ink ${open ? 'open' : ''}`} onClick={(e) => e.target === e.currentTarget && close()}>
        <nav className="dpanel" aria-label="पूरा मेन्यू" aria-hidden={!open}>
          <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-4">
            <Link href="/" onClick={close} className="text-navy-ink"><span className="sr-only">Sachet News – होम</span><Logo /></Link>
            <button ref={closeRef} className="grid size-11 place-items-center rounded-full hover:bg-chip" aria-label="मेन्यू बंद करें" onClick={close}>✕</button>
          </div>
          <Link className="dl" href="/" onClick={close}>होम</Link>
          <Link className="dl" href="/latest" onClick={close}>ताज़ा ख़बरें</Link>
          {hasLive && <Link className="dl" href="/live" onClick={close}>● LIVE अपडेट</Link>}
          {top.map((c) => <Link key={c.slug} className="dl" href={`/${c.slug}`} onClick={close}>{c.name}</Link>)}
          {by('national').map((c) => <Link key={c.slug} className="dl" href={`/${c.slug}`} onClick={close}>{c.name}</Link>)}
          <Group label="राज्य" items={by('state')} />
          <Group label="अन्य" items={by('other')} />
          <div className="border-t border-line">
            <Link className="dl" href="/page/about-us" onClick={close}>हमारे बारे में</Link>
            <Link className="dl" href="/page/contact-us" onClick={close}>संपर्क करें</Link>
            <Link className="dl" href="/#subscribe" lang="en" onClick={close}>Subscribe</Link>
          </div>
        </nav>
      </div>
    </>
  )
}
