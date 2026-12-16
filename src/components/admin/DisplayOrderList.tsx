'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useRef, useState } from 'react'

export type Item = { id: number | string; title: string; category: string }

export default function DisplayOrderList({ initialTop, candidates, max }: { initialTop: Item[]; candidates: Item[]; max: number }) {
  const [top, setTop] = useState<Item[]>(initialTop)
  const [pool, setPool] = useState<Item[]>(candidates)
  const [pick, setPick] = useState('')
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  const [note, setNote] = useState('')
  const select = useRef<HTMLSelectElement>(null)
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Display Order' }]), [setStepNav])
  const dirty = (next: Item[]) => { setTop(next); setState('idle') }

  // Touch + mouse drag by the ⋮⋮ handle (pointer events work on phones; HTML5 drag does not)
  const indexAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-idx]') as HTMLElement | null
    return el ? Number(el.dataset.idx) : null
  }
  const dropOn = (to: number) => {
    setOver(null)
    if (drag === null || drag === to) return setDrag(null)
    const next = [...top]
    const [m] = next.splice(drag, 1)
    next.splice(to, 0, m)
    setDrag(null)
    dirty(next)
  }
  const remove = (i: number) => {
    setPool([top[i], ...pool])
    dirty(top.filter((_, k) => k !== i))
  }
  const add = () => {
    const item = pool.find((p) => String(p.id) === pick)
    if (top.length >= max) return setNote(`Max ${max} stories. Remove one first.`)
    if (!item) {
      setNote('First choose a story from the box, then tap Add.')
      select.current?.focus()
      try { select.current?.showPicker() } catch {}
      return
    }
    setPool(pool.filter((p) => p !== item))
    dirty([...top, item])
    setPick('')
    setNote('Added at the bottom. Tap Save order.')
  }
  const save = async () => {
    setState('saving')
    try {
      const r = await fetch('/api/display-order', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: top.map((t) => t.id) }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setState('saved')
      setMsg(`Saved – ${top.length} top stories.`)
    } catch (e) {
      setState('error')
      setMsg((e as Error).message)
    }
  }

  const btn: React.CSSProperties = { minWidth: 40, minHeight: 36, borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontSize: 16 }
  return (
    <div style={{ maxWidth: 760 }}>
      <ol style={{ listStyle: 'none', margin: '16px 0', padding: 0, display: 'grid', gap: 8 }}>
        {top.length === 0 && <li style={{ opacity: 0.7 }}>No top stories yet. Add one below.</li>}
        {top.map((t, i) => (
          <li key={t.id} data-idx={i} style={{ opacity: drag === i ? 0.45 : 1, outline: over === i && drag !== i ? '2px solid var(--sn-red, #c8102e)' : 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 10, background: 'var(--theme-elevation-0)' }}>
            <span
              role="button"
              aria-label="Drag to reorder"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(i); setOver(i) }}
              onPointerMove={(e) => { if (drag === i) setOver(indexAt(e.clientX, e.clientY)) }}
              onPointerUp={(e) => { if (drag === i) { const to = indexAt(e.clientX, e.clientY); if (to === null) { setDrag(null); setOver(null) } else dropOn(to) } }}
              onPointerCancel={() => { setDrag(null); setOver(null) }}
              style={{ cursor: 'grab', touchAction: 'none', userSelect: 'none', padding: '8px 6px', fontSize: 18, opacity: 0.7 }}
            >⋮⋮</span>
            <b style={{ minWidth: 28, color: 'var(--sn-red, #c8102e)' }}>{i + 1}</b>
            <span style={{ flex: 1, lineHeight: 1.4 }}>
              {t.title}
              {t.category && <small style={{ display: 'block', opacity: 0.65 }}>{t.category}</small>}
            </span>
            <button type="button" style={btn} aria-label="Hatao" onClick={() => remove(i)}>✕</button>
          </li>
        ))}
      </ol>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 20 }}>
        <select ref={select} value={pick} onChange={(e) => { setPick(e.target.value); setNote('') }} style={{ flex: '1 1 320px', minHeight: 40, padding: '0 8px', background: 'var(--theme-input-bg)', color: 'var(--theme-text)', border: '1px solid var(--theme-elevation-200)', borderRadius: 8 }} disabled={top.length >= max}>
          <option value="">{top.length >= max ? `Maximum ${max} reached` : 'Add a recent published story…'}</option>
          {pool.map((p) => (
            <option key={p.id} value={String(p.id)}>{p.title}</option>
          ))}
        </select>
        <button type="button" style={{ ...btn, padding: '0 14px' }} onClick={add}>+ Add</button>
        {note && <span role="status" style={{ flexBasis: '100%', fontWeight: 600 }}>{note}</span>}
      </div>

      <button type="button" onClick={save} disabled={state === 'saving'} style={{ ...btn, padding: '0 22px', minHeight: 44, background: 'var(--sn-navy, #0b2559)', color: '#fff', border: 0, fontWeight: 700 }}>
        {state === 'saving' ? 'Saving…' : 'Save order'}
      </button>
      {state === 'saved' && <span style={{ marginLeft: 12, color: '#1a7f37' }}>{msg}</span>}
      {state === 'error' && <span style={{ marginLeft: 12, color: '#c8102e' }}>{msg}</span>}
    </div>
  )
}
