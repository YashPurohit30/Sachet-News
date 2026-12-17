'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

export type BannerRow = { id: number | string; placement: string; url: string; expiresAt: string | null; active: boolean; imageUrl: string | null }
export type Announcement = { enabled: boolean; text: string; url: string; expiresAt: string | null }

type Section = { key: string; title: string; sizes: string[] }
const LAYOUT: Record<'desktop' | 'mobile', Section[]> = {
  desktop: [
    { key: 'left', title: 'Left', sizes: ['728x90', '728x180'] },
    { key: 'right', title: 'Right', sizes: ['300x50', '300x250', '300x600'] },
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

const dateOnly = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '') // yyyy-mm-dd, local
const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null)

const card: React.CSSProperties = { border: '1px solid var(--theme-elevation-150)', borderRadius: 12, padding: 14, marginBottom: 16 }
const btn: React.CSSProperties = { minHeight: 40, padding: '0 16px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600 }
const input: React.CSSProperties = { width: '100%', minHeight: 40, padding: '0 10px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-input-bg, var(--theme-bg))', color: 'var(--theme-text)', boxSizing: 'border-box' }
const label: React.CSSProperties = { display: 'block', fontWeight: 600, margin: '12px 0 4px' }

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

function Slot({ placement, row, onSaved, onRemoved }: { placement: string; row?: BannerRow; onSaved: (b: BannerRow) => void; onRemoved: (id: number | string) => void }) {
  const [w, h] = placement.split('_').pop()!.split('x').map(Number)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(row?.imageUrl ?? null)
  const [url, setUrl] = useState(row?.url ?? '')
  const [exp, setExp] = useState(dateOnly(row?.expiresAt ?? null))
  const [active, setActive] = useState(row?.active ?? true)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const pick = async (f: File | null) => {
    setMsg(null)
    if (!f) return
    try {
      const s = await imageSize(f)
      if (s.w !== w || s.h !== h) return setMsg({ ok: false, t: `This picture is ${s.w}×${s.h}. It must be exactly ${w}×${h} px.` })
    } catch (e) {
      return setMsg({ ok: false, t: (e as Error).message })
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const save = async () => {
    setMsg(null)
    if (!file && !row) return setMsg({ ok: false, t: 'Upload a banner picture first.' })
    if (url && !/^https?:\/\/\S+$/.test(url)) return setMsg({ ok: false, t: 'Banner URL must start with http:// or https://' })
    setBusy(true)
    try {
      let image: number | string | undefined
      if (file) {
        const fd = new FormData()
        fd.append('file', file)
        fd.append('_payload', JSON.stringify({ alt: `Banner ${placement.replace(/_/g, ' ')}`, credit: 'Advertisement' }))
        image = (await api('/media', { method: 'POST', body: fd })).doc.id
      }
      const data = { name: `Banner ${placement.replace(/_/g, ' ')}`, placement, url: url || null, expiresAt: endOfDay(exp), active, ...(image ? { image } : {}) }
      const j = await api(`/banners${row ? `/${row.id}` : ''}?depth=1`, { method: row ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      const d = j.doc
      onSaved({ id: d.id, placement, url: d.url ?? '', expiresAt: d.expiresAt ?? null, active: d.active !== false, imageUrl: d.image?.url ?? null })
      setFile(null)
      setMsg({ ok: true, t: 'Saved. The website shows it within a minute.' })
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
    setBusy(false)
  }

  const remove = async () => {
    if (!row || !window.confirm('Remove this banner? The slot goes back to the empty placeholder.')) return
    setBusy(true)
    try {
      await api(`/banners/${row.id}`, { method: 'DELETE' })
      onRemoved(row.id)
      setPreview(null)
      setFile(null)
      setUrl('')
      setExp('')
      setMsg({ ok: true, t: 'Removed.' })
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
    setBusy(false)
  }

  return (
    <div>
      <p style={{ opacity: 0.8, margin: '4px 0 10px' }}>{WHERE[placement]} · {w}×{h} px</p>
      <div style={{ border: '1px dashed var(--theme-elevation-300)', borderRadius: 8, padding: 8, display: 'grid', placeItems: 'center', background: 'var(--theme-elevation-50)', overflow: 'hidden' }}>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" style={{ maxWidth: '100%', height: 'auto', width: w }} />
        ) : (
          <span style={{ opacity: 0.6, padding: '24px 0' }}>No banner yet</span>
        )}
      </div>
      <label style={{ ...btn, display: 'inline-flex', alignItems: 'center', marginTop: 10 }}>
        {preview ? 'Change picture' : 'Upload picture'}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" style={{ display: 'none' }} onChange={(e) => { void pick(e.target.files?.[0] ?? null); e.target.value = '' }} />
      </label>
      <label style={label} htmlFor={`u-${placement}`}>Banner URL (optional)</label>
      <input id={`u-${placement}`} style={input} inputMode="url" placeholder="https://www.example.com/" value={url} onChange={(e) => setUrl(e.target.value)} />
      <label style={label} htmlFor={`e-${placement}`}>Expiry date (optional)</label>
      <input id={`e-${placement}`} type="date" style={input} value={exp} onChange={(e) => setExp(e.target.value)} />
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '12px 0' }}>
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} style={{ width: 18, height: 18 }} /> Active (shown on the website)
      </label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" style={{ ...btn, background: 'var(--theme-text)', color: 'var(--theme-bg)' }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        {row && <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy} onClick={remove}>Remove banner</button>}
      </div>
      {msg && <p style={{ color: msg.ok ? '#1a7f37' : '#c8102e', margin: '10px 0 0' }}>{msg.t}</p>}
    </div>
  )
}

function Group({ device, sec, rows, setRows }: { device: 'desktop' | 'mobile'; sec: Section; rows: BannerRow[]; setRows: React.Dispatch<React.SetStateAction<BannerRow[]>> }) {
  const has = (s: string) => rows.some((r) => r.placement === `${device}_${sec.key}_${s}`)
  const [size, setSize] = useState(sec.sizes.find(has) ?? sec.sizes[0])
  const placement = `${device}_${sec.key}_${size}`
  const row = rows.find((r) => r.placement === placement)
  return (
    <section style={card}>
      <h3 style={{ margin: '0 0 10px' }}>{sec.title}</h3>
      <div role="tablist" aria-label={`${sec.title} size`} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {sec.sizes.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={s === size} onClick={() => setSize(s)} style={{ ...btn, borderColor: s === size ? 'var(--theme-text)' : undefined, background: s === size ? 'var(--theme-elevation-150)' : undefined }}>
            {s.replace('x', '×')}{has(s) ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <Slot key={placement} placement={placement} row={row} onSaved={(b) => setRows((l) => (l.some((x) => x.id === b.id) ? l.map((x) => (x.id === b.id ? b : x)) : [...l, b]))} onRemoved={(id) => setRows((l) => l.filter((x) => x.id !== id))} />
    </section>
  )
}

function AnnouncementTab({ initial }: { initial: Announcement }) {
  const [a, setA] = useState({ enabled: initial.enabled, text: initial.text, url: initial.url, exp: dateOnly(initial.expiresAt) })
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const save = async () => {
    setMsg(null)
    if (a.enabled && !a.text.trim()) return setMsg({ ok: false, t: 'Write the announcement text.' })
    setBusy(true)
    try {
      await api('/globals/site-settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ announcement: { enabled: a.enabled, text: a.text.trim(), url: a.url.trim() || null, expiresAt: endOfDay(a.exp) } }) })
      setMsg({ ok: true, t: 'Saved. The website shows it within a minute.' })
    } catch (e) {
      setMsg({ ok: false, t: (e as Error).message })
    }
    setBusy(false)
  }
  return (
    <section style={card}>
      <p style={{ opacity: 0.8, marginTop: 0 }}>A thin strip under the header on every page.</p>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input type="checkbox" checked={a.enabled} onChange={(e) => setA({ ...a, enabled: e.target.checked })} style={{ width: 18, height: 18 }} /> Show announcement
      </label>
      <label style={label} htmlFor="an-t">Text (max 90 characters)</label>
      <input id="an-t" style={input} maxLength={90} value={a.text} onChange={(e) => setA({ ...a, text: e.target.value })} />
      <label style={label} htmlFor="an-u">Link (optional, e.g. /live or https://…)</label>
      <input id="an-u" style={input} value={a.url} onChange={(e) => setA({ ...a, url: e.target.value })} />
      <label style={label} htmlFor="an-e">Hide automatically after (optional)</label>
      <input id="an-e" type="date" style={input} value={a.exp} onChange={(e) => setA({ ...a, exp: e.target.value })} />
      <div style={{ marginTop: 14 }}>
        <button type="button" style={{ ...btn, background: 'var(--theme-text)', color: 'var(--theme-bg)' }} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
      </div>
      {msg && <p style={{ color: msg.ok ? '#1a7f37' : '#c8102e' }}>{msg.t}</p>}
    </section>
  )
}

export default function BannersManager({ initial, announcement }: { initial: BannerRow[]; announcement: Announcement }) {
  const [tab, setTab] = useState<'desktop' | 'mobile' | 'announcement'>('desktop')
  const [rows, setRows] = useState(initial)
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Banners' }]), [setStepNav])
  const tabBtn = (t: typeof tab, text: string) => (
    <button type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} style={{ minHeight: 44, padding: '0 18px', border: 0, borderBottom: tab === t ? '3px solid var(--sn-red, #c8102e)' : '3px solid transparent', background: 'none', color: 'var(--theme-text)', fontWeight: tab === t ? 800 : 500, fontSize: 16, cursor: 'pointer' }}>{text}</button>
  )
  return (
    <div style={{ maxWidth: 760 }}>
      <div role="tablist" style={{ display: 'flex', flexWrap: 'wrap', borderBottom: '1px solid var(--theme-elevation-150)', marginBottom: 16 }}>
        {tabBtn('desktop', 'Desktop')}
        {tabBtn('mobile', 'Mobile')}
        {tabBtn('announcement', 'Announcement')}
      </div>
      {tab !== 'announcement' && LAYOUT[tab].map((s) => <Group key={`${tab}-${s.key}`} device={tab} sec={s} rows={rows} setRows={setRows} />)}
      {tab === 'announcement' && <AnnouncementTab initial={announcement} />}
    </div>
  )
}
