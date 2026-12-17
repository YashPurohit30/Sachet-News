'use client'
import { useStepNav } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'

export type Item = { id: number | string; title: string; summary: string; url: string; date: string; category: string }

const when = (iso: string) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '')

export default function BreakingNewsList({ initial }: { initial: Item[]; initialTicker?: boolean }) {
  const [list, setList] = useState(initial)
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

  const act = async (t: Item, kind: 'push' | 'trash') => {
    const ask = kind === 'push' ? 'Push notification sabhi subscribers ko jayegi. Bhejein?' : 'Is story ko Trash mein bhejein? Website se hat jayegi.'
    if (!window.confirm(`${t.title}\n\n${ask}`)) return
    setBusy(t.id)
    setError('')
    setOk('')
    try {
      await post(kind === 'push' ? { id: t.id, push: true } : { id: t.id, trash: true })
      if (kind === 'trash') setList((l) => l.filter((x) => x.id !== t.id))
      setOk(kind === 'push' ? 'Notification bhej di.' : 'Trash mein bhej di.')
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(null)
  }

  const btn: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ opacity: 0.8 }}>The red bar shows the newest 8 breaking stories. Tap Add new to write a breaking story: when you publish it, it joins the red bar.</p>
      <div style={{ margin: '16px 0 8px' }}>
        <Link href="/admin/collections/articles/create?breaking=1" style={btn}>Add new</Link>
      </div>
      {error && <p style={{ color: '#c8102e' }}>{error}</p>}
      {ok && <p style={{ color: '#1a7f37' }}>{ok}</p>}

      <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 8 }}>
        {list.length === 0 && <li style={{ opacity: 0.7 }}>No breaking stories right now.</li>}
        {list.map((t) => (
          <li key={t.id} style={{ padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10, minWidth: 0 }}>
            <div style={{ lineHeight: 1.65, minWidth: 0 }}>
              <b style={{ display: 'block', overflowWrap: 'anywhere' }}>{t.title}</b>
              <small style={{ opacity: 0.75 }}>{[t.category, when(t.date)].filter(Boolean).join(' · ')}</small>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              <Link href={`/admin/collections/articles/${t.id}`} style={btn}>Edit</Link>
              <button type="button" style={btn} disabled={busy === t.id} onClick={() => act(t, 'push')}>🔔 Push</button>
              <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy === t.id} onClick={() => act(t, 'trash')}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
