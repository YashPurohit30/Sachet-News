'use client'
import React, { useEffect, useState } from 'react'
import type { BannerCategory } from './BannersManager'
import { api } from './bannerApi'

/**
 * Banners screen → History (Raghav 2026-12-31): every ad ever added, newest first: its picture, where it ran, who added it
 * and when, its expiry, and who removed it and when. "Remove" and a new picture keep the old banner, so nothing is lost.
 * Loaded fresh each time the tab opens.
 */
type Doc = {
  id: number
  placement: string
  device?: string | null
  url?: string | null
  active?: boolean | null
  startsAt?: string | null
  expiresAt?: string | null
  removedAt?: string | null
  createdAt: string
  image?: { url?: string | null; width?: number | null; height?: number | null } | number | null
  categories?: ({ id: number } | number)[] | null
  createdBy?: { name?: string | null; email?: string | null } | number | null
  removedBy?: { name?: string | null; email?: string | null } | number | null
}
type Status = { key: 'running' | 'scheduled' | 'expired' | 'paused' | 'removed'; label: string }

const COL: Record<string, string> = { left: 'Left column', right: 'Right column', center: 'Center' }
const SPOT: Record<string, string> = { any_story_middle: 'Inside the story', any_story_end: 'End of the story', any_page_top: 'Top of the page' }
const DEV: Record<string, string> = { both: 'Desktop + Mobile', desktop: 'Desktop only', mobile: 'Mobile only' }
/** Sizes that show somewhere on the website (AdSlot.tsx); the others are saved but not on any page at the moment. */
const shown = (p: string) => p.startsWith('any_') || p.startsWith('desktop_right_') || p === 'desktop_left_728x90' || p === 'mobile_center_300x50'

const whereOf = (d: Doc) => {
  if (d.placement.startsWith('any_')) return `Any size · ${SPOT[d.placement] ?? d.placement} · ${DEV[d.device ?? 'both']}`
  const [device, col, size] = d.placement.split('_')
  return `${device === 'desktop' ? 'Desktop' : 'Mobile'} · ${COL[col] ?? col} · ${size.replace('x', '×')}`
}
const statusOf = (d: Doc, now: number): Status => {
  if (d.removedAt) return { key: 'removed', label: 'Removed' }
  if (d.expiresAt && +new Date(d.expiresAt) <= now) return { key: 'expired', label: 'Expired' }
  if (d.active === false) return { key: 'paused', label: 'Paused' }
  if (d.startsAt && +new Date(d.startsAt) > now) return { key: 'scheduled', label: 'Scheduled' }
  return { key: 'running', label: 'Running' }
}
const when = (iso?: string | null) =>
  iso ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(iso)) : ''
const who = (u: Doc['createdBy']) => (u && typeof u === 'object' ? u.name || u.email || '' : '')

export default function BannerHistory({ categories }: { categories: BannerCategory[] }) {
  const [docs, setDocs] = useState<Doc[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | Status['key']>('all')
  useEffect(() => {
    api('/banners?depth=1&limit=500&sort=-createdAt')
      .then((j) => setDocs(j.docs as Doc[]))
      .catch((e: Error) => setError(e.message))
  }, [])
  if (error) return <p role="alert" className="sn-bn__err">{error}</p>
  if (!docs) return <p className="sn-bn__hint">Loading history…</p>

  const now = Date.now()
  const catName = (c: { id: number } | number) => categories.find((x) => x.id === (typeof c === 'object' ? c.id : c))?.name ?? '?'
  const rows = docs.map((d) => ({ d, s: statusOf(d, now) }))
  const count = (k: Status['key']) => rows.filter((r) => r.s.key === k).length
  const list = filter === 'all' ? rows : rows.filter((r) => r.s.key === filter)
  const FILTERS: { k: 'all' | Status['key']; label: string }[] = [
    { k: 'all', label: `All (${rows.length})` },
    { k: 'running', label: `Running (${count('running')})` },
    { k: 'scheduled', label: `Scheduled (${count('scheduled')})` },
    { k: 'expired', label: `Expired (${count('expired')})` },
    { k: 'paused', label: `Paused (${count('paused')})` },
    { k: 'removed', label: `Removed (${count('removed')})` },
  ]

  return (
    <div className="sn-hi">
      <p className="sn-bn__hint">Every ad ever added, newest first: when it was added and by whom, till when it ran, and who removed it. Removed ads stay here.</p>
      <div className="sn-hi__filters" role="group" aria-label="Show">
        {FILTERS.filter((f) => f.k === 'all' || f.k === filter || count(f.k as Status['key'])).map((f) => (
          <button key={f.k} type="button" aria-pressed={filter === f.k} onClick={() => setFilter(f.k)}>{f.label}</button>
        ))}
      </div>
      {!list.length && <p className="sn-bn__hint">No ads here yet.</p>}
      <ol className="sn-hi__list">
        {list.map(({ d, s }) => {
          const img = d.image && typeof d.image === 'object' ? d.image : null
          const cats = (d.categories ?? []).map(catName)
          return (
            <li key={d.id} className="sn-hi__row" data-status={s.key}>
              <div className="sn-hi__pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {img?.url ? <img src={img.url} alt="" loading="lazy" /> : <span>No picture</span>}
              </div>
              <div className="sn-hi__info">
                <p className="sn-hi__where">
                  <b>{whereOf(d)}</b> <span className={`sn-hi__chip sn-hi__chip--${s.key}`}>{s.label}</span>
                </p>
                <p>Show on: {cats.length ? `Only ${cats.join(', ')}` : 'All pages'}{!shown(d.placement) && <em> · this size is not on the website at the moment</em>}</p>
                {d.url && <p className="sn-hi__url">Link: <a href={d.url} target="_blank" rel="noopener noreferrer">{d.url.replace(/^https?:\/\//, '')}</a></p>}
                <p>Added: {when(d.createdAt)}{who(d.createdBy) && ` · ${who(d.createdBy)}`}</p>
                {d.startsAt && <p>Starts: {when(d.startsAt)}</p>}
                {d.expiresAt && <p>Expiry: {when(d.expiresAt)}</p>}
                {d.removedAt && <p className="sn-hi__gone">Removed: {when(d.removedAt)}{who(d.removedBy) && ` · ${who(d.removedBy)}`}</p>}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
