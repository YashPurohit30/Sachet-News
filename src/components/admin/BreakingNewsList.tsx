'use client'
import { useStepNav } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'

export type Item = { id: number | string; title: string; summary: string; url: string; image: string | null; category: string }

export default function BreakingNewsList({ initial }: { initial: Item[]; initialTicker?: boolean }) {
  const [list, setList] = useState(initial)
  const [sel, setSel] = useState<(number | string)[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Breaking News' }]), [setStepNav])

  const post = async (body: object) => {
    const r = await fetch('/api/breaking', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
  }
  const toggle = (id: number | string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allOn = list.length > 0 && sel.length === list.length

  // Runs one action for every selected story; stops at the first error and keeps the rest selected.
  const run = async (kind: 'push' | 'trash' | 'remove') => {
    if (!sel.length) return
    const n = sel.length
    const ask = kind === 'push' ? `${n} story ki push notification sabhi subscribers ko jayegi. Bhejein?` : kind === 'trash' ? `${n} story ko Trash mein bhejein? Website se hat jayegi.` : `${n} story ko Breaking se hatayein?`
    if (!window.confirm(ask)) return
    setBusy(true)
    setError('')
    setOk('')
    let done = 0
    try {
      for (const id of sel) {
        await post(kind === 'push' ? { id, push: true } : kind === 'trash' ? { id, trash: true } : { id, breaking: false })
        done++
        if (kind !== 'push') setList((l) => l.filter((x) => x.id !== id))
        setSel((s) => s.filter((x) => x !== id))
      }
      setOk(kind === 'push' ? `Notification bhej di (${done}).` : 'Ho gaya.')
    } catch (e) {
      setError(`${done} done. ${(e as Error).message}`)
    }
    setBusy(false)
  }

  const btn: React.CSSProperties = { minHeight: 36, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600 }
  const link: React.CSSProperties = { ...btn, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ opacity: 0.8 }}>The red bar shows the newest 8 breaking stories. Changes apply at once. Tap Add new to write a breaking story: when you publish it, it joins the red bar.</p>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '16px 0 8px' }}>
        <Link href="/admin/collections/articles/create?breaking=1" style={link}>Add new</Link>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? [] : list.map((x) => x.id))} style={{ width: 18, height: 18 }} />
          Select all
        </label>
        <button type="button" style={btn} disabled={busy || !sel.length} onClick={() => run('push')}>🔔 Push notification{sel.length ? ` (${sel.length})` : ''}</button>
        <button type="button" style={btn} disabled={busy || !sel.length} onClick={() => run('remove')}>Remove from Breaking</button>
        <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy || !sel.length} onClick={() => run('trash')}>Delete</button>
      </div>
      {error && <p style={{ color: '#c8102e' }}>{error}</p>}
      {ok && <p style={{ color: '#1a7f37' }}>{ok}</p>}

      <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {list.length === 0 && <li style={{ opacity: 0.7 }}>No breaking stories right now.</li>}
        {list.map((t) => (
          <li key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10 }}>
            <input type="checkbox" checked={sel.includes(t.id)} onChange={() => toggle(t.id)} style={{ width: 18, height: 18 }} aria-label={`Select ${t.title}`} />
            {t.image && <img src={t.image} alt="" style={{ width: 96, height: 62, objectFit: 'cover', borderRadius: 6 }} />}
            <span style={{ flex: '1 1 240px', lineHeight: 1.4 }}>
              {t.category && <small style={{ display: 'inline-block', marginBottom: 4, padding: '1px 8px', borderRadius: 999, background: 'var(--sn-red, #c8102e)', color: '#fff', fontWeight: 700 }}>{t.category}</small>}
              <b style={{ display: 'block' }}>{t.title}</b>
              {t.url && <a href={t.url} target="_blank" rel="noreferrer" style={{ fontSize: 12, wordBreak: 'break-all' }}>{t.url}</a>}
            </span>
            <Link href={`/admin/collections/articles/${t.id}`} style={link}>Edit</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
