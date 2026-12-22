'use client'
import { useStepNav } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'

export type Row = { id: number | string; title: string; category: string; writer: string; updatedAt: string }

export default function PostApprovalList({ initial, total }: { initial: Row[]; total: number }) {
  const [rows, setRows] = useState(initial)
  const [count, setCount] = useState(total)
  const [sel, setSel] = useState<(number | string)[]>([])
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Post for Approval' }]), [setStepNav])

  const toggle = (id: number | string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allOn = rows.length > 0 && sel.length === rows.length

  const run = async (action: 'approve' | 'send-back' | 'delete') => {
    if (!sel.length) return
    let note = ''
    if (action === 'send-back') {
      const n = window.prompt('Note for the author (what to fix):', '')
      if (n === null) return
      note = n
    }
    if (action === 'delete' && !window.confirm(`${sel.length} story ko Trash mein bhejein?`)) return
    setBusy(true)
    setMsg('')
    try {
      const r = await fetch('/api/pending-approval', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: sel, action, note }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      const failed: string[] = j.failed ?? []
      const reasons: Record<string, string> = j.reasons ?? {}
      const gone = sel.filter((id) => !failed.includes(String(id)))
      setRows(rows.filter((x) => !gone.includes(x.id)))
      setCount(Math.max(0, count - gone.length))
      setSel(sel.filter((id) => failed.includes(String(id))))
      const why = failed.map((id) => `${rows.find((x) => String(x.id) === id)?.title ?? id}: ${reasons[id] ?? 'open the story and try there'}`).join(' • ')
      setMsg(failed.length ? `${gone.length} done, ${failed.length} not done. ${why}` : 'Done.')
    } catch (e) {
      setMsg((e as Error).message)
    }
    setBusy(false)
  }

  const btn: React.CSSProperties = { minHeight: 38, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600 }
  return (
    <div style={{ maxWidth: 900 }}>
      <p style={{ margin: '8px 0', fontWeight: 700 }}>Total waiting: {count}</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '12px 0' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input type="checkbox" checked={allOn} onChange={() => setSel(allOn ? [] : rows.map((r) => r.id))} style={{ width: 18, height: 18 }} />
          Select all
        </label>
        <button type="button" style={btn} disabled={busy || !sel.length} onClick={() => run('approve')}>Approve{sel.length ? ` (${sel.length})` : ''}</button>
        <button type="button" style={btn} disabled={busy || !sel.length} onClick={() => run('send-back')}>Send to author</button>
        <button type="button" style={{ ...btn, borderColor: '#c8102e', color: '#c8102e' }} disabled={busy || !sel.length} onClick={() => run('delete')}>Delete</button>
      </div>
      {msg && <p style={{ fontSize: 13 }}>{msg}</p>}
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {rows.length === 0 && <li style={{ opacity: 0.7 }}>No stories waiting for approval.</li>}
        {rows.map((r) => (
          <li key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10 }}>
            <input type="checkbox" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} style={{ width: 18, height: 18 }} aria-label={`Select ${r.title}`} />
            <span style={{ flex: '1 1 240px', lineHeight: 1.4 }}>
              <b>{r.title}</b>
              <small style={{ display: 'block', opacity: 0.75 }}>
                {[r.writer, r.category, new Date(r.updatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })].filter(Boolean).join(' · ')}
              </small>
            </span>
            <Link href={`/admin/collections/articles/${r.id}`} style={{ ...btn, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>Open</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
