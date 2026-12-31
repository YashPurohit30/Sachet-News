'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useRef, useState } from 'react'
import FlexBanners, { type FlexApi } from './FlexBanners'
import BannerHistory from './BannerHistory'
import { api, dateOnly, endOfDay, pastExpiry, retire } from './bannerApi'

export type BannerRow = { id: number | string; placement: string; url: string; expiresAt: string | null; active: boolean; imageUrl: string | null; categories: number[]; device?: string | null }
export type BannerCategory = { id: number; name: string }

type Device = 'desktop' | 'mobile'
type Tab = Device | 'any' | 'history'
type Column = { key: 'left' | 'right' | 'center'; title: string; sizes: string[] }
const LAYOUT: Record<Device, Column[]> = {
  desktop: [
    { key: 'left', title: 'Left Column', sizes: ['728x90', '728x180'] },
    { key: 'right', title: 'Right Column', sizes: ['300x50', '300x250', '300x600'] },
  ],
  mobile: [{ key: 'center', title: 'Center', sizes: ['300x50', '300x250', '300x600'] }],
}
/** Where a placement shows (AdSlot.tsx): "all" = every page with that slot, else one category's page and its stories.
 *  Home and in-story slots are off since 2026-12-26, so those sizes show nowhere for now. */
const OFF = 'Not on the website at the moment (home page and in-story ads are off)'
const whereOf = (p: string, cat: string | null) => {
  if (p === 'desktop_left_728x90' || p === 'mobile_center_300x50') return cat ? `Top of the ${cat} category page` : 'Top of category, latest and author pages'
  if (p.startsWith('desktop_right_')) return cat ? `Side column of the ${cat} page and ${cat} stories` : 'Side column of story and list pages'
  return OFF
}
/** "all" = banner with no category; else the id of its (first) category. */
const scopeOf = (r: BannerRow) => (r.categories.length ? String(r.categories[0]) : 'all')
const nice = (placement: string) => placement.replace(/_/g, ' ')

/** What is typed for one placement. Kept for all placements, so changing size or tab never loses it; Save stores every changed one. */
type Draft = { file: File | null; preview: string | null; url: string; exp: string; active: boolean; dirty: boolean; error: string }

const draftOf = (r?: BannerRow): Draft => ({ file: null, preview: r?.imageUrl ?? null, url: r?.url ?? '', exp: dateOnly(r?.expiresAt ?? null), active: r?.active ?? true, dirty: false, error: '' })

/** Reads the picture's real size so a wrong-size banner is refused before upload. */
const imageSize = (f: File) =>
  new Promise<{ w: number; h: number }>((res, rej) => {
    const u = URL.createObjectURL(f)
    const i = new Image()
    i.onload = () => { res({ w: i.naturalWidth, h: i.naturalHeight }); URL.revokeObjectURL(u) }
    i.onerror = () => { rej(new Error('This file is not a picture.')); URL.revokeObjectURL(u) }
    i.src = u
  })

/** Small drawing of the screen with the banner's place in blue. */
function Pic({ device, col, size }: { device: Device; col: Column['key']; size: string }) {
  const h = Number(size.split('x')[1])
  const grey = 'var(--theme-elevation-150)'
  if (device === 'mobile')
    return (
      <svg viewBox="0 0 30 52" width="30" height="52" aria-hidden="true">
        <rect x="1" y="1" width="28" height="50" rx="3" fill="var(--theme-elevation-0)" stroke="var(--theme-elevation-400)" />
        <rect x="4" y="16" width="22" height="26" fill={grey} />
        <rect x="4" y="6" width="22" height={h === 50 ? 4 : h === 250 ? 13 : 24} fill="var(--sn-bn-blue)" />
      </svg>
    )
  return (
    <svg viewBox="0 0 64 48" width="60" height="45" aria-hidden="true">
      <rect x="1" y="1" width="62" height="36" fill="var(--theme-elevation-0)" stroke="var(--theme-elevation-400)" strokeWidth="1.5" />
      <path d="M32 37v8M22 46h20" stroke="var(--theme-elevation-400)" strokeWidth="2" />
      <rect x="5" y="12" width="36" height="21" fill={grey} />
      <rect x="45" y="5" width="14" height="28" fill={grey} />
      {col === 'left' ? <rect x="5" y="5" width="36" height={h === 90 ? 4 : 9} fill="var(--sn-bn-blue)" /> : <rect x="45" y="5" width="14" height={h === 50 ? 4 : h === 250 ? 12 : 24} fill="var(--sn-bn-blue)" />}
    </svg>
  )
}

// open each column on a size that already has a banner in this scope
const sizesFor = (rows: BannerRow[], scope: string) =>
  Object.fromEntries((Object.keys(LAYOUT) as Device[]).flatMap((d) => LAYOUT[d].map((c) => [`${d}_${c.key}`, c.sizes.find((s) => rows.some((r) => r.placement === `${d}_${c.key}_${s}` && scopeOf(r) === scope)) ?? c.sizes[0]])))

export default function BannersManager({ initial, categories = [] }: { initial: BannerRow[]; categories?: BannerCategory[] }) {
  const [tab, setTab] = useState<Tab>('desktop')
  const flex = useRef<FlexApi | null>(null)
  const [rows, setRows] = useState(initial)
  // Drafts are keyed "scope|placement", so typing in one category is kept while another is open; one Save stores all.
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const [scope, setScope] = useState('all')
  const catName = (s: string) => (s === 'all' ? null : categories.find((c) => String(c.id) === s)?.name ?? `category ${s}`)
  const keyOf = (p: string, s = scope) => `${s}|${p}`
  const rowOf = (p: string, s = scope) => rows.find((r) => r.placement === p && scopeOf(r) === s)
  const [sizes, setSizes] = useState<Record<string, string>>(() => sizesFor(initial, 'all'))
  const openScope = (s: string) => {
    setScope(s)
    setSizes(sizesFor(rows, s))
  }
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Banners' }]), [setStepNav])

  const get = (p: string) => drafts[keyOf(p)] ?? draftOf(rowOf(p))
  const set = (p: string, change: Partial<Draft>) => {
    setMsg(null)
    const k = keyOf(p)
    setDrafts((all) => ({ ...all, [k]: { ...(all[k] ?? draftOf(rowOf(p))), dirty: true, error: '', ...change } }))
  }
  const dirty = Object.keys(drafts).filter((p) => drafts[p].dirty)
  useEffect(() => {
    if (!dirty.length) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty.length])

  const pick = async (p: string, f: File | undefined) => {
    if (!f) return
    const [w, h] = p.split('_').pop()!.split('x').map(Number)
    const wasDirty = get(p).dirty
    try {
      const s = await imageSize(f)
      if (s.w !== w || s.h !== h) throw new Error(`This picture is ${s.w}×${s.h}. It must be exactly ${w}×${h} px.`)
      set(p, { file: f, preview: URL.createObjectURL(f) })
    } catch (e) {
      set(p, { error: (e as Error).message, dirty: wasDirty })
    }
  }

  const save = async () => {
    setMsg(null)
    if (!dirty.length && !flex.current?.dirty()) return setMsg({ ok: true, t: 'Nothing to save: no changes made.' })
    setBusy(true)
    let failed = 0
    for (const k of dirty) {
      const [s, p] = k.split('|')
      const d = drafts[k]
      const row = rowOf(p, s)
      try {
        if (!d.file && !row) throw new Error('Add a banner image first.')
        if (d.url && !/^https?:\/\/\S+$/.test(d.url)) throw new Error('Banner URL must start with http:// or https://')
        const past = pastExpiry(d.exp, row?.expiresAt ?? null)
        if (past) throw new Error(past)
        let image: number | string | undefined
        if (d.file) {
          const fd = new FormData()
          fd.append('file', d.file)
          fd.append('_payload', JSON.stringify({ alt: `Banner ${nice(p)}`, credit: 'Advertisement' }))
          image = (await api('/media', { method: 'POST', body: fd })).doc.id
        }
        // An existing banner keeps its own name, pages and categories; a new one gets the open scope's category.
        const cat = catName(s)
        const fresh = { name: `Banner ${nice(p)}${cat ? ` · ${cat}` : ''}`, placement: p, categories: s === 'all' ? [] : [Number(s)] }
        // A new picture on a saved banner starts a new banner and the old one goes to History, so History shows every picture that ran.
        const keep = row && !image
        const data = { ...(keep ? {} : fresh), url: d.url || null, expiresAt: endOfDay(d.exp), active: d.active, ...(image ? { image } : {}) }
        const { doc } = await api(`/banners${keep ? `/${row.id}` : ''}?depth=1`, { method: keep ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        if (row && !keep) await retire(row.id)
        const saved: BannerRow = {
          id: doc.id, placement: p, url: doc.url ?? '', expiresAt: doc.expiresAt ?? null, active: doc.active !== false, imageUrl: doc.image?.url ?? null,
          categories: (doc.categories ?? []).map((c: { id: number } | number) => (typeof c === 'object' ? c.id : c)),
        }
        setRows((l) => (row ? l.map((x) => (x.id === row.id ? saved : x)) : [...l, saved]))
        setDrafts((all) => ({ ...all, [k]: draftOf(saved) }))
      } catch (e) {
        failed++
        setDrafts((all) => ({ ...all, [k]: { ...all[k], error: (e as Error).message } }))
        // show the problem: open the scope, tab and size it belongs to
        const [device, col, size] = p.split('_')
        setScope(s)
        setTab(device as Device)
        setSizes((s) => ({ ...s, [`${device}_${col}`]: size }))
      }
    }
    // "Any size" ads; a failed one stays in its tab with its red note
    const flexFailed = flex.current ? await flex.current.save() : 0
    if (flexFailed && !failed) setTab('any')
    failed += flexFailed
    setBusy(false)
    setMsg(failed ? { ok: false, t: `${failed} banner not saved. See the red note below.` } : { ok: true, t: 'Saved. The website shows it within a minute.' })
  }

  const remove = async (p: string) => {
    const row = rowOf(p)
    if (!window.confirm('Remove this banner from the website? It stays in History.')) return
    setBusy(true)
    setMsg(null)
    try {
      if (row) await retire(row.id)
      const left = rows.filter((x) => x.id !== row?.id)
      setRows(left)
      setDrafts((all) => ({ ...all, [keyOf(p)]: draftOf(left.find((x) => x.placement === p && scopeOf(x) === scope)) }))
      setMsg({ ok: true, t: 'Banner removed.' })
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
    setBusy(false)
  }

  return (
    <div className="sn-bn">
      <div className="sn-bn__bar">
        <div role="tablist" aria-label="Device">
          {(['desktop', 'mobile', 'any', 'history'] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className="sn-bn__tab" onClick={() => setTab(t)}>{{ desktop: 'Desktop', mobile: 'Mobile', any: 'Any size', history: 'History' }[t]}</button>
          ))}
        </div>
        {tab !== 'history' && <>
        <label className="sn-bn__scope">
          <span>Show on</span>
          <select value={scope} onChange={(e) => openScope(e.target.value)}>
            <option value="all">All pages{rows.some((r) => scopeOf(r) === 'all') ? ' ✓' : ''}</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>Only {c.name}{rows.some((r) => scopeOf(r) === String(c.id)) ? ' ✓' : ''}</option>
            ))}
          </select>
        </label>
        <button type="button" className="sn-bn__save" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        </>}
      </div>
      {tab === 'history' && <BannerHistory categories={categories} />}
      <p className="sn-bn__hint" hidden={tab === 'history'}>
        {tab === 'any' && 'Any picture size: the ad fits the screen width by itself, phones get a smaller and lighter copy, and one ad can run on desktop and mobile. '}
        {scope === 'all'
          ? 'These banners show on every page that has the slot. To show a banner only on one category, pick it under "Show on".'
          : `These banners show only on the ${catName(scope)} category page and ${catName(scope)} stories. There they replace the "All pages" banner of the same size; other pages keep the "All pages" banner.`}
      </p>
      <p role="status" hidden={tab === 'history'} className={`sn-bn__msg${msg && !msg.ok ? ' sn-bn__msg--bad' : ''}`}>{msg?.t}</p>

      {/* kept mounted while hidden, so typing in "Any size" survives a tab change */}
      <div hidden={tab !== 'any'}>
        <FlexBanners rows={rows} setRows={setRows} scope={scope} catName={catName} busy={busy} apiRef={flex} />
      </div>
      {(tab === 'desktop' || tab === 'mobile') && (
      <div className={`sn-bn__cols sn-bn__cols--${tab}`}>
        {LAYOUT[tab].map((c) => {
          const group = `${tab}_${c.key}`
          const size = sizes[group]
          const p = `${group}_${size}`
          const d = get(p)
          return (
            <section key={group} aria-label={c.title}>
              <header><Pic device={tab} col={c.key} size={c.sizes[0]} /><h2>{c.title}</h2></header>
              <div className="sn-bn__slot">
                <label className={`sn-bn__pic${d.preview ? ' sn-bn__pic--on' : ''}`}>
                  {d.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.preview} alt="Banner. Tap to change the image" />
                  ) : (
                    <>
                      <svg viewBox="0 0 48 40" width="48" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="1" y="1" width="38" height="30" rx="2" /><circle cx="11" cy="10" r="3" /><path d="M1 26l11-9 9 7 8-10 10 10" /><circle cx="38" cy="31" r="8" fill="var(--theme-elevation-50)" /><path d="M38 35v-8m-3 3l3-3 3 3" /></svg>
                      <span>Add Banner Image</span>
                    </>
                  )}
                  <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={(e) => { void pick(p, e.target.files?.[0]); e.target.value = '' }} />
                </label>
                <div>
                  <label htmlFor={`u-${group}`}>Banner URL (Optional)</label>
                  <input id={`u-${group}`} className="sn-bn__in" inputMode="url" placeholder="Enter URL" value={d.url} onChange={(e) => set(p, { url: e.target.value.trim() })} />
                  <label htmlFor={`e-${group}`}>Set Expiry date (Optional)</label>
                  <input id={`e-${group}`} className="sn-bn__in" type="date" value={d.exp} onChange={(e) => set(p, { exp: e.target.value })} />
                  {d.preview && (
                    <div className="sn-bn__more">
                      <label><input type="checkbox" checked={d.active} onChange={(e) => set(p, { active: e.target.checked })} /> Active</label>
                      <button type="button" disabled={busy} onClick={() => remove(p)}>Remove</button>
                    </div>
                  )}
                </div>
              </div>
              <p className="sn-bn__note">{size.replace('x', '×')} px · {whereOf(p, catName(scope))}{d.preview ? ' · tap the image to change it' : ''}</p>
              {d.error && <p role="alert" className="sn-bn__err">{d.error}</p>}
              <div className="sn-bn__sizes" role="group" aria-label={`${c.title} size`}>
                {c.sizes.map((s) => (
                  <button key={s} type="button" aria-pressed={s === size} onClick={() => setSizes((all) => ({ ...all, [group]: s }))}>
                    <Pic device={tab} col={c.key} size={s} />
                    <span>{s}{rowOf(`${group}_${s}`) ? ' ✓' : ''}</span>
                  </button>
                ))}
              </div>
            </section>
          )
        })}
      </div>
      )}
    </div>
  )
}
