'use client'
import { useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useState } from 'react'

/** Articles list, last column: three dots → Unpublish / Delete (to Trash). Admin and Editor only. */
export default function ArticleRowMenu({ rowData }: { rowData?: { id?: number | string; _status?: string; title?: string } }) {
  const { user } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const role = (user as { role?: string } | null)?.role
  const id = rowData?.id
  if (!id || (role !== 'admin' && role !== 'editor')) return null

  const call = async (init: RequestInit, url: string) => {
    setBusy(true)
    try {
      const r = await fetch(url, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init })
      if (!r.ok) {
        const j = await r.json().catch(() => ({}))
        throw new Error(j?.errors?.[0]?.message || `Error ${r.status}`)
      }
      router.refresh()
    } catch (e) {
      window.alert((e as Error).message)
    }
    setBusy(false)
    setOpen(false)
  }
  const unpublish = () => {
    if (window.confirm('Is story ko unpublish karein? Website se hat jayegi (draft ban jayegi).')) void call({ method: 'PATCH', body: JSON.stringify({ _status: 'draft' }) }, `/api/articles/${id}`)
  }
  const del = () => {
    if (window.confirm('Is story ko Trash mein bhejein?')) void call({ method: 'PATCH', body: JSON.stringify({ deletedAt: new Date().toISOString() }) }, `/api/articles/${id}`) // soft delete = Trash (restorable)
  }
  const item: React.CSSProperties = { display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 0, color: 'var(--theme-text)', cursor: 'pointer', fontSize: 14 }
  return (
    <div style={{ position: 'relative', display: 'inline-block' }} onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label="Actions" disabled={busy} onClick={() => setOpen(!open)} style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontSize: 20, lineHeight: 1 }}>⋮</button>
      {open && (
        <div style={{ position: 'absolute', right: 0, top: 40, zIndex: 50, minWidth: 150, background: 'var(--theme-elevation-0)', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, boxShadow: '0 6px 20px rgba(0,0,0,.35)' }}>
          {rowData?._status === 'published' && <button type="button" style={item} onClick={unpublish}>Unpublish</button>}
          <button type="button" style={{ ...item, color: '#c8102e' }} onClick={del}>Delete</button>
        </div>
      )}
    </div>
  )
}
