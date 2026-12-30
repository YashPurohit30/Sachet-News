'use client'
import React, { useEffect, useRef, useState } from 'react'
import type { BannerRow } from './BannersManager'

/**
 * Banners screen → "Any size" tab (Raghav 2026-12-30): ads of any picture size, shown full width at their own shape,
 * several stacked in one spot. Each ad picks its screens (Desktop + Mobile / Desktop only / Mobile only), so one upload
 * can run on both. The website sends phones a smaller WebP copy by itself (AdSlot.tsx → FlexAds).
 */
export type FlexApi = { dirty: () => number; save: () => Promise<number> }
type Spot = 'any_story_middle' | 'any_story_end' | 'any_page_top'
type DeviceChoice = 'both' | 'desktop' | 'mobile'

const SPOTS: { spot: Spot; title: string; where: (cat: string | null) => string }[] = [
  { spot: 'any_story_middle', title: 'Inside the story', where: (c) => `After the 2nd paragraph of ${c ? `${c} stories` : 'every story'}` },
  { spot: 'any_story_end', title: 'End of the story', where: (c) => `After the text of ${c ? `${c} stories` : 'every story'}, before "ये भी पढ़ें"` },
  { spot: 'any_page_top', title: 'Top of the page', where: (c) => (c ? `Top of the ${c} category page` : 'Top of category, latest and author pages') },
]
const DEVICES: { v: DeviceChoice; label: string }[] = [
  { v: 'both', label: 'Desktop + Mobile' },
  { v: 'desktop', label: 'Desktop only' },
  { v: 'mobile', label: 'Mobile only' },
]
const MAX_MB = 10
export const isFlex = (placement: string) => placement.startsWith('any_')
const scopeOf = (r: BannerRow) => (r.categories.length ? String(r.categories[0]) : 'all')

type Draft = { spot: Spot; scope: string; file: File | null; preview: string | null; device: DeviceChoice; url: string; exp: string; active: boolean; dirty: boolean; error: string }
const dateOnly = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '')
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null)
const draftOf = (r: BannerRow): Draft => ({
  spot: r.placement as Spot, scope: scopeOf(r), file: null, preview: r.imageUrl, device: (r.device ?? 'both') as DeviceChoice,
  url: r.url, exp: dateOnly(r.expiresAt), active: r.active, dirty: false, error: '',
})

async function api(path: string, init: RequestInit) {
  const r = await fetch(`/api${path}`, { credentials: 'include', ...init })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.errors?.[0]?.message || j?.error || `Error ${r.status}`)
  return j
}
const isPicture = (f: File) =>
  new Promise<void>((res, rej) => {
    const u = URL.createObjectURL(f)
    const i = new Image()
    i.onload = () => { res(); URL.revokeObjectURL(u) }
    i.onerror = () => { rej(new Error('This file is not a picture.')); URL.revokeObjectURL(u) }
    i.src = u
  })

export default function FlexBanners({ rows, setRows, scope, catName, busy, apiRef }: {
  rows: BannerRow[]
  setRows: React.Dispatch<React.SetStateAction<BannerRow[]>>
  scope: string
  catName: (s: string) => string | null
  busy: boolean
  apiRef: React.RefObject<FlexApi | null>
}) {
  // Drafts are keyed by banner id, or "new-<n>" for an ad not saved yet; typing survives tab and scope changes.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [fresh, setFresh] = useState<string[]>([])
  const counter = useRef(0)
  const rowById = (k: string) => rows.find((r) => String(r.id) === k)
  const get = (k: string): Draft => drafts[k] ?? draftOf(rowById(k)!)
  const set = (k: string, change: Partial<Draft>) => setDrafts((all) => ({ ...all, [k]: { ...(all[k] ?? draftOf(rowById(k)!)), dirty: true, error: '', ...change } }))
  const dirtyKeys = Object.keys(drafts).filter((k) => drafts[k].dirty)

  useEffect(() => {
    if (!dirtyKeys.length) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirtyKeys.length])

  const add = (spot: Spot) => {
    const k = `new-${++counter.current}`
    setFresh((l) => [...l, k])
    setDrafts((all) => ({ ...all, [k]: { spot, scope, file: null, preview: null, device: 'both', url: '', exp: '', active: true, dirty: false, error: '' } }))
  }

  const pick = async (k: string, f: File | undefined) => {
    if (!f) return
    try {
      await isPicture(f)
      if (f.size > MAX_MB * 1024 * 1024) throw new Error(`This picture is ${(f.size / 1024 / 1024).toFixed(1)} MB. Use one under ${MAX_MB} MB.`)
      set(k, { file: f, preview: URL.createObjectURL(f) })
    } catch (e) {
      setDrafts((all) => ({ ...all, [k]: { ...get(k), error: (e as Error).message } }))
    }
  }

  const save = async () => {
    let failed = 0
    for (const k of dirtyKeys) {
      const d = drafts[k]
      const row = rowById(k)
      try {
        if (!d.file && !row) throw new Error('Add the ad picture first.')
        if (d.url && !/^https?:\/\/\S+$/.test(d.url)) throw new Error('Banner URL must start with http:// or https://')
        let image: number | string | undefined
        if (d.file) {
          const fd = new FormData()
          fd.append('file', d.file)
          fd.append('_payload', JSON.stringify({ alt: 'Advertisement', credit: 'Advertisement' }))
          image = (await api('/media', { method: 'POST', body: fd })).doc.id
        }
        const cat = catName(d.scope)
        const title = SPOTS.find((x) => x.spot === d.spot)!.title
        const create = { name: `Ad · ${title}${cat ? ` · ${cat}` : ''}`, placement: d.spot, categories: d.scope === 'all' ? [] : [Number(d.scope)] }
        const data = { ...(row ? {} : create), device: d.device, url: d.url || null, expiresAt: endOfDay(d.exp), active: d.active, ...(image ? { image } : {}) }
        const { doc } = await api(`/banners${row ? `/${row.id}` : ''}?depth=1`, { method: row ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        const saved: BannerRow = {
          id: doc.id, placement: doc.placement, url: doc.url ?? '', expiresAt: doc.expiresAt ?? null, active: doc.active !== false, imageUrl: doc.image?.url ?? null,
          categories: (doc.categories ?? []).map((c: { id: number } | number) => (typeof c === 'object' ? c.id : c)), device: doc.device ?? 'both',
        }
        setRows((l) => (row ? l.map((x) => (x.id === row.id ? saved : x)) : [...l, saved]))
        setDrafts((all) => {
          const { [k]: _gone, ...rest } = all
          return { ...rest, [String(saved.id)]: draftOf(saved) }
        })
        if (!row) setFresh((l) => l.filter((x) => x !== k))
      } catch (e) {
        failed++
        setDrafts((all) => ({ ...all, [k]: { ...all[k], error: (e as Error).message } }))
      }
    }
    return failed
  }
  apiRef.current = { dirty: () => dirtyKeys.length, save }

  const remove = async (k: string) => {
    const row = rowById(k)
    if (!row) {
      setFresh((l) => l.filter((x) => x !== k))
      setDrafts(({ [k]: _gone, ...rest }) => rest)
      return
    }
    if (!window.confirm('Remove this ad from the website?')) return
    try {
      await api(`/banners/${row.id}`, { method: 'DELETE' })
      setRows((l) => l.filter((x) => x.id !== row.id))
      setDrafts(({ [k]: _gone, ...rest }) => rest)
    } catch (e) {
      setDrafts((all) => ({ ...all, [k]: { ...get(k), error: (e as Error).message } }))
    }
  }

  const cat = catName(scope)
  return (
    <div className="sn-fx">
      {SPOTS.map(({ spot, title, where }) => {
        const keys = [
          ...rows.filter((r) => r.placement === spot && scopeOf(r) === scope).map((r) => String(r.id)),
          ...fresh.filter((k) => drafts[k]?.spot === spot && drafts[k]?.scope === scope),
        ]
        return (
          <section key={spot} aria-label={title} className="sn-fx__spot">
            <h2>{title}{keys.length ? ` (${keys.length})` : ''}</h2>
            <p className="sn-bn__note">{where(cat)}. Several ads show one under the other.</p>
            <div className="sn-fx__list">
              {keys.map((k, n) => {
                const d = get(k)
                return (
                  <div key={k} className="sn-fx__card" data-testid={`ad-${spot}-${n}`}>
                    <label className={`sn-bn__pic sn-fx__pic${d.preview ? ' sn-bn__pic--on' : ''}`}>
                      {d.preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={d.preview} alt="Ad picture. Tap to change it" />
                      ) : (
                        <>
                          <svg viewBox="0 0 48 40" width="48" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="1" y="1" width="38" height="30" rx="2" /><circle cx="11" cy="10" r="3" /><path d="M1 26l11-9 9 7 8-10 10 10" /><circle cx="38" cy="31" r="8" fill="var(--theme-elevation-50)" /><path d="M38 35v-8m-3 3l3-3 3 3" /></svg>
                          <span>Add Ad Picture (any size)</span>
                        </>
                      )}
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={(e) => { void pick(k, e.target.files?.[0]); e.target.value = '' }} />
                    </label>
                    <div>
                      <fieldset className="sn-fx__dev">
                        <legend>Show on</legend>
                        {DEVICES.map((o) => (
                          <label key={o.v}><input type="radio" name={`dev-${k}`} value={o.v} checked={d.device === o.v} onChange={() => set(k, { device: o.v })} /> {o.label}</label>
                        ))}
                      </fieldset>
                      <label htmlFor={`fu-${k}`}>Banner URL (Optional)</label>
                      <input id={`fu-${k}`} className="sn-bn__in" inputMode="url" placeholder="Enter URL" value={d.url} onChange={(e) => set(k, { url: e.target.value.trim() })} />
                      <label htmlFor={`fe-${k}`}>Set Expiry date (Optional)</label>
                      <input id={`fe-${k}`} className="sn-bn__in" type="date" value={d.exp} onChange={(e) => set(k, { exp: e.target.value })} />
                      <div className="sn-bn__more">
                        {rowById(k) ? <label><input type="checkbox" checked={d.active} onChange={(e) => set(k, { active: e.target.checked })} /> Active</label> : <span />}
                        <button type="button" disabled={busy} onClick={() => remove(k)}>Remove</button>
                      </div>
                    </div>
                    {d.error && <p role="alert" className="sn-bn__err">{d.error}</p>}
                  </div>
                )
              })}
            </div>
            <button type="button" className="sn-fx__add" disabled={busy} onClick={() => add(spot)}>+ Add an ad here</button>
          </section>
        )
      })}
    </div>
  )
}
