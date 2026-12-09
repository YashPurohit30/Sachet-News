'use client'
import React, { useState } from 'react'

type Item = { id: number; filename: string; filesize: number | null; createdAt: string; url: string | null }

export default function UnusedMediaList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial)
  const [err, setErr] = useState('')
  const del = async (it: Item) => {
    if (!window.confirm(`${it.filename} delete karein? Yeh wapas nahi aayegi.`)) return
    const r = await fetch(`/api/media/${it.id}`, { method: 'DELETE', credentials: 'include' })
    if (r.ok) setItems((x) => x.filter((y) => y.id !== it.id))
    else setErr(`Delete nahi hua (${r.status})`)
  }
  if (!items.length) return <p>Koi unused image nahi mili. 👍</p>
  return (
    <>
      {err && <p style={{ color: '#c8102e' }}>{err}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 12, margin: '16px 0' }}>
        {items.map((it) => (
          <div key={it.id} style={{ border: '1px solid var(--theme-elevation-150)', borderRadius: 10, padding: 8 }}>
            {it.url && <img src={it.url} alt="" style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 6 }} />}
            <div style={{ fontSize: 12, wordBreak: 'break-all', marginTop: 6 }}>{it.filename}</div>
            <div style={{ fontSize: 11, opacity: 0.65 }}>
              {it.filesize ? `${Math.round(it.filesize / 1024)} KB · ` : ''}
              {new Date(it.createdAt).toLocaleDateString('en-IN')}
            </div>
            <button type="button" onClick={() => del(it)} style={{ marginTop: 6, minHeight: 34, width: '100%', borderRadius: 8, border: '1px solid #c8102e', background: 'transparent', color: '#c8102e', cursor: 'pointer' }}>Delete</button>
          </div>
        ))}
      </div>
    </>
  )
}
