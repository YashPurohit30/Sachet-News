'use client'
import React, { useState } from 'react'
import { useAuth, useDocumentInfo, useFormFields } from '@payloadcms/ui'

/** Editor/admin: review a writer's pending story – send back for revision or reject (with a note). Approve = press Publish. */
export default function ReviewBox() {
  const { user } = useAuth()
  const { id } = useDocumentInfo()
  const pending = useFormFields(([f]) => f.needsApproval?.value) as boolean | undefined
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const role = (user as { role?: string } | null)?.role
  if (!id || !pending || (role !== 'admin' && role !== 'editor')) return null
  const send = async (action: 'revision' | 'reject') => {
    if (action === 'reject' && !window.confirm('Is story ko reject karein?')) return
    setBusy(true)
    try {
      const r = await fetch('/api/article-review', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action, note }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setMsg('Ho gaya – page reload ho raha hai…')
      setTimeout(() => window.location.reload(), 700)
    } catch (e) {
      setMsg((e as Error).message)
      setBusy(false)
    }
  }
  const btn: React.CSSProperties = { minHeight: 38, padding: '0 12px', borderRadius: 8, border: '1px solid var(--theme-elevation-300)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600 }
  return (
    <div style={{ border: '1px solid var(--theme-elevation-200)', borderRadius: 10, padding: 12, margin: '8px 0' }}>
      <b>Review (writer's story)</b>
      <p style={{ fontSize: 12, margin: '6px 0', opacity: 0.8 }}>If it looks good, tap <b>Publish</b> above (approve). Otherwise write a note and send it back, or reject it.</p>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} placeholder="Note for the writer (needed for revision)" style={{ width: '100%', background: 'var(--theme-input-bg)', color: 'var(--theme-text)', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, padding: 8 }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button type="button" style={btn} disabled={busy} onClick={() => send('revision')}>Revision required</button>
        <button type="button" style={{ ...btn, color: '#c8102e' }} disabled={busy} onClick={() => send('reject')}>Reject</button>
      </div>
      {msg && <p style={{ fontSize: 12, marginTop: 6 }}>{msg}</p>}
    </div>
  )
}
