'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

export type BannerRow = { id: number | string; placement: string; url: string; expiresAt: string | null; active: boolean; imageUrl: string | null }

type Device = 'desktop' | 'mobile'
type Column = { key: 'left' | 'right' | 'center'; title: string; sizes: string[] }
const LAYOUT: Record<Device, Column[]> = {
  desktop: [
    { key: 'left', title: 'Left Column', sizes: ['728x90', '728x180'] },
    { key: 'right', title: 'Right Column', sizes: ['300x50', '300x250', '300x600'] },
  ],
  mobile: [{ key: 'center', title: 'Center', sizes: ['300x50', '300x250', '300x600'] }],
}
const WHERE: Record<string, string> = {
  desktop_left_728x90: 'Top of every page',
  desktop_left_728x180: 'Middle of the home page and inside stories',
  desktop_right_300x50: 'Side column of story and list pages',
  desktop_right_300x250: 'Side column of story and list pages',
  desktop_right_300x600: 'Side column of story and list pages',
  mobile_center_300x50: 'Top of every page',
  mobile_center_300x250: 'Middle of the home page and inside stories',
  mobile_center_300x600: 'Inside stories',
}
const nice = (placement: string) => placement.replace(/_/g, ' ')

/** What is typed for one placement. Kept for all placements, so changing size or tab never loses it; Save stores every changed one. */
type Draft = { file: File | null; preview: string | null; url: string; exp: string; active: boolean; dirty: boolean; error: string }

const dateOnly = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '') // yyyy-mm-dd, local
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null)
const draftOf = (r?: BannerRow): Draft => ({ file: null, preview: r?.imageUrl ?? null, url: r?.url ?? '', exp: dateOnly(r?.expiresAt ?? null), active: r?.active ?? true, dirty: false, error: '' })

async function api(path: string, init: RequestInit) {
  const r = await fetch(`/api${path}`, { credentials: 'include', ...init })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.errors?.[0]?.message || j?.error || `Error ${r.status}`)
  return j
}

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

export default function BannersManager({ initial }: { initial: BannerRow[] }) {
  const [tab, setTab] = useState<Device>('desktop')
  const [rows, setRows] = useState(initial)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const rowOf = (p: string) => rows.find((r) => r.placement === p)
  const [sizes, setSizes] = useState<Record<string, string>>(() =>
    // open each column on a size that already has a banner
    Object.fromEntries((Object.keys(LAYOUT) as Device[]).flatMap((d) => LAYOUT[d].map((c) => [`${d}_${c.key}`, c.sizes.find((s) => initial.some((r) => r.placement === `${d}_${c.key}_${s}`)) ?? c.sizes[0]]))),
  )
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Banners' }]), [setStepNav])

  const get = (p: string) => drafts[p] ?? draftOf(rowOf(p))
  const set = (p: string, change: Partial<Draft>) => {
    setMsg(null)
    setDrafts((all) => ({ ...all, [p]: { ...(all[p] ?? draftOf(rowOf(p))), dirty: true, error: '', ...change } }))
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
    if (!dirty.length) return setMsg({ ok: true, t: 'Nothing to save: no changes made.' })
    setBusy(true)
    let failed = 0
    for (const p of dirty) {
      const d = drafts[p]
      const row = rowOf(p)
      try {
        if (!d.file && !row) throw new Error('Add a banner image first.')
        if (d.url && !/^https?:\/\/\S+$/.test(d.url)) throw new Error('Banner URL must start with http:// or https://')
        let image: number | string | undefined
        if (d.file) {
          const fd = new FormData()
          fd.append('file', d.file)
          fd.append('_payload', JSON.stringify({ alt: `Banner ${nice(p)}`, credit: 'Advertisement' }))
          image = (await api('/media', { method: 'POST', body: fd })).doc.id
        }
        // An existing banner keeps its own name, pages and categories.
        const data = { ...(row ? {} : { name: `Banner ${nice(p)}`, placement: p }), url: d.url || null, expiresAt: endOfDay(d.exp), active: d.active, ...(image ? { image } : {}) }
        const { doc } = await api(`/banners${row ? `/${row.id}` : ''}?depth=1`, { method: row ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        const saved: BannerRow = { id: doc.id, placement: p, url: doc.url ?? '', expiresAt: doc.expiresAt ?? null, active: doc.active !== false, imageUrl: doc.image?.url ?? null }
        setRows((l) => (row ? l.map((x) => (x.id === row.id ? saved : x)) : [...l, saved]))
        setDrafts((all) => ({ ...all, [p]: draftOf(saved) }))
      } catch (e) {
        failed++
        setDrafts((all) => ({ ...all, [p]: { ...all[p], error: (e as Error).message } }))
        // show the problem: open the tab and size it belongs to
        const [device, col, size] = p.split('_')
        setTab(device as Device)
        setSizes((s) => ({ ...s, [`${device}_${col}`]: size }))
      }
    }
    setBusy(false)
    setMsg(failed ? { ok: false, t: `${failed} banner not saved. See the red note below.` } : { ok: true, t: 'Saved. The website shows it within a minute.' })
  }

  const remove = async (p: string) => {
    const row = rowOf(p)
    if (!window.confirm('Remove this banner from the website?')) return
    setBusy(true)
    setMsg(null)
    try {
      if (row) await api(`/banners/${row.id}`, { method: 'DELETE' })
      const left = rows.filter((x) => x.id !== row?.id)
      setRows(left)
      setDrafts((all) => ({ ...all, [p]: draftOf(left.find((x) => x.placement === p)) }))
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
          {(['desktop', 'mobile'] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className="sn-bn__tab" onClick={() => setTab(t)}>{t === 'desktop' ? 'Desktop' : 'Mobile'}</button>
          ))}
        </div>
        <button type="button" className="sn-bn__save" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      <p role="status" className={`sn-bn__msg${msg && !msg.ok ? ' sn-bn__msg--bad' : ''}`}>{msg?.t}</p>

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
              <p className="sn-bn__note">{size.replace('x', '×')} px · {WHERE[p]}{d.preview ? ' · tap the image to change it' : ''}</p>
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
    </div>
  )
}
