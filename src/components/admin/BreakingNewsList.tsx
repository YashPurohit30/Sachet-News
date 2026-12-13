'use client'
import Link from 'next/link'
import React, { useState } from 'react'

export type Item = { id: number | string; title: string; category: string }

export default function BreakingNewsList({ initial, candidates, initialTicker }: { initial: Item[]; candidates: Item[]; initialTicker: boolean }) {
  const [list, setList] = useState(initial)
  const [pool, setPool] = useState(candidates)
  const [ticker, setTicker] = useState(initialTicker)
  const [pick, setPick] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const post = async (body: object, done: () => void) => {
    setBusy(true)
    setError('')
    try {
      const r = await fetch('/api/breaking', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      done()
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }
  const add = () => {
    const item = pool.find((p) => String(p.id) === pick)
    if (!item) return
    post({ id: item.id, breaking: true }, () => {
      setList([item, ...list])
      setPool(pool.filter((p) => p !== item))
      setPick('')
    })
  }
  const remove = (item: Item) =>
    post({ id: item.id, breaking: false }, () => {
      setList(list.filter((p) => p !== item))
      setPool([item, ...pool])
    })

  const btn: React.CSSProperties = { minHeight: 36, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer' }
  return (
    <div style={{ maxWidth: 760 }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0', fontWeight: 700 }}>
        <input type="checkbox" checked={ticker} disabled={busy} onChange={(e) => { const v = e.target.checked; post({ ticker: v }, () => setTicker(v)) }} style={{ width: 20, height: 20 }} />
        Website par Breaking bar dikhao {ticker ? '(ON)' : '(OFF – site par chhupa hai)'}
      </label>
      <p style={{ opacity: 0.8 }}>Website ki laal patti mein sabse nayi 8 breaking khabrein chalti hain. Badlav turant lagta hai.</p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '16px 0' }}>
        <select value={pick} onChange={(e) => setPick(e.target.value)} style={{ flex: '1 1 320px', minHeight: 40, padding: '0 8px', borderRadius: 8, background: 'var(--theme-input-bg)', color: 'var(--theme-text)', border: '1px solid var(--theme-elevation-200)' }}>
          <option value="">Chhapi hui khabar ko Breaking banao…</option>
          {pool.map((p) => (
            <option key={p.id} value={String(p.id)}>{p.title}</option>
          ))}
        </select>
        <button type="button" style={btn} onClick={add} disabled={!pick || busy}>+ Add to Breaking</button>
        <Link href="/admin/collections/articles/create" style={{ ...btn, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Nayi khabar likho</Link>
      </div>
      {error && <p style={{ color: '#c8102e' }}>{error}</p>}

      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {list.length === 0 && <li style={{ opacity: 0.7 }}>Abhi koi Breaking khabar nahi hai.</li>}
        {list.map((t) => (
          <li key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10 }}>
            <span style={{ flex: '1 1 260px', lineHeight: 1.4 }}>
              {t.title}
              {t.category && <small style={{ display: 'block', opacity: 0.65 }}>{t.category}</small>}
            </span>
            <Link href={`/admin/collections/articles/${t.id}`} style={{ ...btn, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Edit</Link>
            <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy} onClick={() => remove(t)}>Breaking se hatao</button>
          </li>
        ))}
      </ul>
    </div>
  )
}
