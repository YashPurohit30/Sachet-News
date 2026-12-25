'use client'
import { useStepNav } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'

export type Item = { id: number | string; title: string; summary: string; url: string; date: string; category: string }
export type Flash = { id: number | string; headline: string; at: string }

const when = (iso: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '')

const byDate = (a: Item, b: Item) => (b.date || '').localeCompare(a.date || '')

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

export default function BreakingNewsList({ initial, others = [], flashes: initialFlashes = [] }: { initial: Item[]; others?: Item[]; flashes?: Flash[]; initialTicker?: boolean }) {
  const [list, setList] = useState(initial)
  const [flashes, setFlashes] = useState(initialFlashes)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<{ id: number | string; text: string } | null>(null)
  const [pool, setPool] = useState(others)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState<number | string | null>(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Breaking News' }]), [setStepNav])

  const post = async (body: object) => {
    const r = await fetch('/api/breaking', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  }

  const run = async (t: Item, body: object, done: string, after: () => void) => {
    setBusy(t.id)
    setError('')
    setOk('')
    try {
      await post(body)
      after()
      setOk(done)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }

  const act = async (t: Item, kind: 'push' | 'trash' | 'remove') => {
    const ask = {
      push: 'Push notification sabhi subscribers ko jayegi. Bhejein?',
      trash: 'Is story ko Trash mein bhejein? Website se hat jayegi.',
      remove: 'Red bar se hatayein? Story website par rahegi, bas Breaking News mein nahi dikhegi.',
    }[kind]
    if (!window.confirm(`${t.title}\n\n${ask}`)) return
    if (kind === 'push') return run(t, { id: t.id, push: true }, 'Notification bhej di.', () => {})
    if (kind === 'trash') return run(t, { id: t.id, trash: true }, 'Trash mein bhej di.', () => setList((l) => l.filter((x) => x.id !== t.id)))
    return run(t, { id: t.id, breaking: false }, 'Red bar se hata di. Story website par hai.', () => {
      setList((l) => l.filter((x) => x.id !== t.id))
      setPool((p) => [t, ...p].sort(byDate))
    })
  }

  const add = (t: Item) =>
    run(t, { id: t.id, breaking: true }, 'Breaking News mein jod di. Red bar mein dikhegi.', () => {
      setPool((p) => p.filter((x) => x.id !== t.id))
      setList((l) => [t, ...l].sort(byDate))
    })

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

  const words = q.trim().toLowerCase()
  const found = pool.filter((t) => !words || `${t.title} ${t.category}`.toLowerCase().includes(words)).slice(0, 8)

  const btn: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }
  const row: React.CSSProperties = { padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10, minWidth: 0 }
  const info = (t: Item) => (
    <div style={{ lineHeight: 1.65, minWidth: 0 }}>
      <b style={{ display: 'block', overflowWrap: 'anywhere' }}>{t.title}</b>
      <small style={{ opacity: 0.75 }}>{[t.category, when(t.date)].filter(Boolean).join(' · ')}</small>
    </div>
  )
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ opacity: 0.8 }}>The red bar shows the newest 8 items: News Flash headlines and breaking stories. News Flash = only a headline, no story (it leaves the red bar at 12 am). Add new writes a full breaking story. To put a story that is already published in the red bar, find it under Add a published story.</p>
      {error && <p role="alert" style={{ color: '#c8102e' }}>{error}</p>}
      {ok && <p role="status" style={{ color: '#1a7f37' }}>{ok}</p>}

      <h2 style={{ fontSize: 18, margin: '20px 0 8px' }}>⚡ News Flash (headline only)</h2>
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

      <h2 style={{ fontSize: 18, margin: '24px 0 8px' }}>Breaking story (full story)</h2>
      <div style={{ margin: '0 0 8px' }}>
        <Link href="/admin/collections/articles/create?breaking=1" style={btn}>Add new</Link>
      </div>

      <h2 style={{ fontSize: 18, margin: '20px 0 8px' }}>Breaking stories in the red bar</h2>
      <ul data-breaking-list style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {list.length === 0 && <li style={{ opacity: 0.7 }}>No breaking stories right now.</li>}
        {list.map((t) => (
          <li key={t.id} style={row}>
            {info(t)}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <button type="button" style={btn} disabled={busy === t.id} onClick={() => act(t, 'push')}>🔔 Push</button>
              <button type="button" style={btn} disabled={busy === t.id} onClick={() => act(t, 'remove')}>Remove from bar</button>
              <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy === t.id} onClick={() => act(t, 'trash')}>Delete</button>
            </div>
          </li>
        ))}
      </ul>

      <h2 style={{ fontSize: 18, margin: '24px 0 8px' }}>Add a published story</h2>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by headline or category"
        aria-label="Search published stories"
        style={{ width: '100%', minHeight: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-input-bg, var(--theme-elevation-0))', color: 'var(--theme-text)', fontSize: 16, boxSizing: 'border-box' }}
      />
      <ul data-breaking-pool style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {pool.length === 0 && <li style={{ opacity: 0.7 }}>No other published stories yet.</li>}
        {pool.length > 0 && found.length === 0 && <li style={{ opacity: 0.7 }}>No published story matches this search.</li>}
        {found.map((t) => (
          <li key={t.id} style={row}>
            {info(t)}
            <div style={{ marginTop: 8 }}>
              <button type="button" style={btn} disabled={busy === t.id} onClick={() => add(t)}>+ Add to Breaking</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
