'use client'
import { useStepNav } from '@payloadcms/ui'
import React, { useEffect, useRef, useState } from 'react'

export type Item = { id: number | string; title: string; category: string; at: string }

/** Newest published first (the "Add stories" list is always in this order, also after a story is removed from the top). */
const byNewest = (a: Item, b: Item) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0)

const moved = <T,>(list: T[], from: number, to: number) => {
  const next = [...list]
  const [m] = next.splice(from, 1)
  next.splice(to, 0, m)
  return next
}

/**
 * Admin → Display Order (Raghav 2026-12-26): stories are added with a tick box each ("+ Add selected"), not one at a
 * time from a drop-down; while a story is dragged by ⋮⋮ the box follows the finger / mouse and the others make room,
 * so you see where it will land. Pointer events: works with touch and mouse.
 */
export default function DisplayOrderList({ initialTop, candidates, max }: { initialTop: Item[]; candidates: Item[]; max: number }) {
  const [top, setTop] = useState<Item[]>(initialTop)
  const [pool, setPool] = useState<Item[]>(candidates)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  // rows: each row's top and height, measured once when the drag starts (original order)
  const [drag, setDrag] = useState<{ from: number; over: number; startY: number; dy: number; rows: { top: number; h: number }[] } | null>(null)
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  const [note, setNote] = useState('')
  const listRef = useRef<HTMLOListElement>(null)
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Display Order' }]), [setStepNav])
  const dirty = (next: Item[]) => { setTop(next); setState('idle') }

  // While dragging, the list is shown in the order it would have if dropped now.
  const view = drag ? moved(top, drag.from, drag.over) : top
  const GAP = 8
  const onDown = (i: number) => (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-idx]') ?? []).map((el) => ({ top: el.offsetTop, h: el.offsetHeight }))
    setDrag({ from: i, over: i, startY: e.clientY, dy: 0, rows })
  }
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag) return
    const dy = e.clientY - drag.startY
    const me = drag.rows[drag.from]
    const centre = me.top + me.h / 2 + dy
    // new slot = how many other rows have their middle above the dragged row's middle
    const over = drag.rows.filter((r, k) => k !== drag.from && r.top + r.h / 2 < centre).length
    setDrag({ ...drag, over, dy })
  }
  // where the dragged row sits in the reordered list, so it can be drawn exactly under the pointer
  const slotTop = (d: NonNullable<typeof drag>) => {
    const { from, over, rows } = d
    if (over === from) return rows[from].top
    if (over > from) return rows[from].top + rows.slice(from + 1, over + 1).reduce((s, r) => s + r.h + GAP, 0)
    return rows[from].top - rows.slice(over, from).reduce((s, r) => s + r.h + GAP, 0)
  }
  const onUp = () => {
    if (!drag) return
    if (drag.over !== drag.from) dirty(moved(top, drag.from, drag.over))
    setDrag(null)
  }

  const remove = (i: number) => {
    setPool([...pool, top[i]].sort(byNewest))
    dirty(top.filter((_, k) => k !== i))
  }
  const toggle = (id: string) => {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setPicked(next)
    setNote('')
  }
  const addSelected = () => {
    const items = pool.filter((p) => picked.has(String(p.id)))
    if (!items.length) return setNote('Tick one or more stories first, then tap Add selected.')
    const room = max - top.length
    if (room <= 0) return setNote(`Max ${max} stories. Remove one first.`)
    const adding = items.slice(0, room)
    setPool(pool.filter((p) => !adding.includes(p)))
    dirty([...top, ...adding])
    setPicked(new Set())
    setNote(`${adding.length} added at the bottom${items.length > room ? ` (only ${room} fitted, max ${max})` : ''}. Tap Save order.`)
  }
  const tooMany = top.length > max
  const save = async () => {
    if (top.length > max) return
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

  const words = q.trim().toLowerCase()
  const shown = pool.filter((p) => !words || `${p.title} ${p.category}`.toLowerCase().includes(words))
  const btn: React.CSSProperties = { minWidth: 40, minHeight: 36, borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontSize: 16 }
  return (
    <div style={{ maxWidth: 760 }}>
      <ol ref={listRef} data-order-list style={{ listStyle: 'none', margin: '16px 0', padding: 0, display: 'grid', gap: GAP, position: 'relative' }}>
        {top.length === 0 && <li style={{ opacity: 0.7 }}>No top stories yet. Tick stories below and tap Add selected.</li>}
        {view.map((t, i) => {
          const dragging = drag !== null && t.id === top[drag.from].id
          // the dragged box follows the pointer: its offset from the slot it is shown in
          const shift = dragging && drag ? drag.rows[drag.from].top + drag.dy - slotTop(drag) : 0
          return (
            <li
              key={t.id}
              data-idx={i}
              data-dragging={dragging || undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 10, position: 'relative',
                border: dragging ? '2px solid var(--sn-red, #c8102e)' : '1px solid var(--theme-elevation-150)',
                background: dragging ? 'var(--theme-elevation-50)' : 'var(--theme-elevation-0)',
                boxShadow: dragging ? '0 10px 24px rgba(0,0,0,.28)' : 'none',
                transform: dragging ? `translateY(${shift}px) scale(1.02)` : 'none',
                zIndex: dragging ? 5 : 'auto',
                transition: dragging ? 'box-shadow .15s' : 'transform .15s',
              }}
            >
              <span
                role="button"
                aria-label="Drag to reorder"
                onPointerDown={onDown(top.findIndex((x) => x.id === t.id))}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={() => setDrag(null)}
                style={{ cursor: dragging ? 'grabbing' : 'grab', touchAction: 'none', userSelect: 'none', padding: '8px 6px', fontSize: 18, opacity: 0.7 }}
              >⋮⋮</span>
              <b style={{ minWidth: 28, color: 'var(--sn-red, #c8102e)' }}>{i + 1}</b>
              <span style={{ flex: 1, lineHeight: 1.4 }}>
                {t.title}
                {t.category && <small style={{ display: 'block', opacity: 0.65 }}>{t.category}</small>}
              </span>
              <button type="button" style={btn} aria-label="Hatao" onClick={() => remove(i)}>✕</button>
            </li>
          )
        })}
      </ol>

      <button type="button" onClick={save} disabled={state === 'saving' || tooMany} style={{ ...btn, padding: '0 22px', minHeight: 44, background: 'var(--sn-navy, #0b2559)', color: '#fff', border: 0, fontWeight: 700 }}>
        {state === 'saving' ? 'Saving…' : 'Save order'}
      </button>
      {tooMany && <span role="alert" style={{ marginLeft: 12, color: '#c8102e' }}>Max {max} stories: remove {top.length - max} to save.</span>}
      {state === 'saved' && <span role="status" style={{ marginLeft: 12, color: '#1a7f37' }}>{msg}</span>}
      {state === 'error' && <span role="alert" style={{ marginLeft: 12, color: '#c8102e' }}>{msg}</span>}

      <h2 style={{ fontSize: 18, margin: '26px 0 8px' }}>Add stories</h2>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by headline or category" aria-label="Search stories to add" style={{ flex: '1 1 260px', minHeight: 40, padding: '0 10px', background: 'var(--theme-input-bg)', color: 'var(--theme-text)', border: '1px solid var(--theme-elevation-200)', borderRadius: 8, fontSize: 16 }} />
        <button type="button" style={{ ...btn, padding: '0 14px', fontWeight: 700 }} onClick={addSelected} disabled={top.length >= max}>
          + Add selected{picked.size ? ` (${picked.size})` : ''}
        </button>
      </div>
      {note && <p role="status" style={{ fontWeight: 600, margin: '0 0 8px' }}>{note}</p>}
      {top.length >= max && <p style={{ opacity: 0.75, margin: '0 0 8px' }}>Maximum {max} reached. Remove a story to add another.</p>}
      <ul data-order-pool style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6, maxHeight: 460, overflowY: 'auto' }}>
        {pool.length === 0 && <li style={{ opacity: 0.7 }}>No other published stories.</li>}
        {pool.length > 0 && shown.length === 0 && <li style={{ opacity: 0.7 }}>No story matches this search.</li>}
        {shown.map((p) => {
          const id = String(p.id)
          return (
            <li key={id}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', minHeight: 44, border: '1px solid var(--theme-elevation-150)', borderRadius: 10, cursor: 'pointer', background: picked.has(id) ? 'var(--theme-elevation-50)' : 'transparent' }}>
                <input type="checkbox" checked={picked.has(id)} onChange={() => toggle(id)} style={{ width: 20, height: 20, flex: 'none' }} />
                <span style={{ lineHeight: 1.4 }}>
                  {p.title}
                  {p.category && <small style={{ display: 'block', opacity: 0.65 }}>{p.category}</small>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
