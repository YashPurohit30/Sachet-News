'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

export type Flash = { id: number | string; headline: string; at: string }

const MAX = 200
const time = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '')

/** REST call to the News Flash collection; throws Payload's own message (e.g. "This field is required.") on failure. */
async function flashApi(method: 'POST' | 'PATCH' | 'DELETE', id?: number | string, headline?: string): Promise<Flash | null> {
  const r = await fetch(`/api/news-flashes${id ? `/${id}` : ''}`, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: method === 'DELETE' ? undefined : JSON.stringify({ headline }) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.errors?.[0]?.data?.errors?.[0]?.message || j?.errors?.[0]?.message || `Error ${r.status}`)
  const d = j.doc
  return d ? { id: d.id, headline: d.headline, at: d.createdAt } : null
}

/** Admin → News Flash: headline-only lines for the red Breaking bar (own menu item below Breaking News, Raghav 2026-12-26). */
export default function NewsFlashList({ flashes: initialFlashes = [] }: { flashes?: Flash[] }) {
  const [flashes, setFlashes] = useState(initialFlashes)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<{ id: number | string; text: string } | null>(null)
  const [busy, setBusy] = useState<number | string | null>(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'News Flash' }]), [setStepNav])

  const flashDo = async (key: number | string, job: () => Promise<void>, done: string) => {
    setBusy(key)
    setError('')
    setOk('')
    try {
      await job()
      setOk(done)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }
  const publishFlash = () => {
    const text = draft.replace(/\s+/g, ' ').trim()
    if (!text) return setError('Headline likhein.')
    return flashDo('new-flash', async () => {
      const f = await flashApi('POST', undefined, text)
      if (f) setFlashes((l) => [f, ...l])
      setDraft('')
    }, 'News Flash publish ho gaya. Red bar mein dikhega (aaj raat 12 baje tak).')
  }
  const saveFlash = () => {
    if (!editing) return
    const text = editing.text.replace(/\s+/g, ' ').trim()
    if (!text) return setError('Headline khali nahi ho sakti.')
    return flashDo(editing.id, async () => {
      const f = await flashApi('PATCH', editing.id, text)
      if (f) setFlashes((l) => l.map((x) => (x.id === f.id ? f : x)))
      setEditing(null)
    }, 'Headline badal di.')
  }
  const removeFlash = (f: Flash) => {
    if (!window.confirm(`${f.headline}\n\nIs News Flash ko red bar se hatayein?`)) return
    return flashDo(f.id, async () => {
      await flashApi('DELETE', f.id)
      setFlashes((l) => l.filter((x) => x.id !== f.id))
    }, 'News Flash hata diya.')
  }

  const btn: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }
  const row: React.CSSProperties = { padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10, minWidth: 0 }
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ opacity: 0.8 }}>Sirf headline likhein, koi story, photo ya URL nahi. Publish karte hi website ki red Breaking bar mein dikhegi. Raat 12 baje (India time) aaj ke saare flash red bar se apne aap hat jate hain.</p>
      {error && <p role="alert" style={{ color: '#c8102e' }}>{error}</p>}
      {ok && <p role="status" style={{ color: '#1a7f37' }}>{ok}</p>}
      <div data-flash-form style={{ display: 'grid', gap: 8 }}>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(/\n/g, ' '))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); publishFlash() } }}
          maxLength={MAX}
          rows={2}
          placeholder="Headline likhein, jaise: श्रीनगर में खराब मौसम, इंडिगो की उड़ानें प्रभावित"
          aria-label="News Flash headline"
          style={{ width: '100%', minHeight: 64, padding: '10px 12px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'var(--theme-text)', fontSize: 16, lineHeight: 1.65, boxSizing: 'border-box', resize: 'vertical', fontFamily: 'inherit' }}
        />
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" style={{ ...btn, background: '#c8102e', borderColor: '#c8102e', color: '#fff' }} disabled={busy === 'new-flash' || !draft.trim()} onClick={publishFlash}>Publish flash</button>
          <small style={{ opacity: 0.7 }}>{draft.length}/{MAX}</small>
        </div>
      </div>
      <ul data-flash-list style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {flashes.length === 0 && <li style={{ opacity: 0.7 }}>Aaj koi News Flash nahi.</li>}
        {flashes.map((f) => (
          <li key={f.id} style={row}>
            {editing?.id === f.id ? (
              <textarea
                value={editing.text}
                onChange={(e) => setEditing({ id: f.id, text: e.target.value.replace(/\n/g, ' ') })}
                maxLength={MAX}
                rows={2}
                aria-label="Edit headline"
                style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'var(--theme-text)', fontSize: 16, lineHeight: 1.65, boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
            ) : (
              <div style={{ lineHeight: 1.65, minWidth: 0 }}>
                <b style={{ display: 'block', overflowWrap: 'anywhere' }}>{f.headline}</b>
                <small style={{ opacity: 0.75 }}>News Flash · {time(f.at)}</small>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {editing?.id === f.id ? (
                <>
                  <button type="button" style={btn} disabled={busy === f.id} onClick={saveFlash}>Save</button>
                  <button type="button" style={btn} onClick={() => setEditing(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <button type="button" style={btn} disabled={busy === f.id} onClick={() => setEditing({ id: f.id, text: f.headline })}>Edit</button>
                  <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy === f.id} onClick={() => removeFlash(f)}>Remove</button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <p style={{ opacity: 0.7, marginTop: 16 }}>Poori breaking story (body, photo ke saath) ke liye menu mein Breaking News kholein.</p>
    </div>
  )
}
