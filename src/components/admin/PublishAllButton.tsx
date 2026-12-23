'use client'
import { useAuth } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useEffect, useRef, useState } from 'react'

type Draft = { id: number | string; title: string; needsApproval?: boolean }
type Step = 'closed' | 'loading' | 'pick' | 'confirm' | 'working' | 'done'
const BATCH = 5

/**
 * "Publish all drafts" for Admin / Editor: step 1 lists the drafts (untick any), step 2 asks "Are you sure?",
 * then they are published in small batches. Incomplete stories stay drafts and the reason is shown.
 */
export default function PublishAllButton() {
  const { user } = useAuth<{ role?: string }>()
  const router = useRouter()
  const [step, setStep] = useState<Step>('closed')
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [chosen, setChosen] = useState<Set<string>>(new Set())
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<{ published: number; failed: { title: string; reason: string }[]; error?: string } | null>(null)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (step === 'closed') return
    boxRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && step !== 'working' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (user?.role !== 'admin' && user?.role !== 'editor') return null

  function close() {
    if (step === 'done') router.refresh()
    setStep('closed')
    setResult(null)
  }

  async function open() {
    setStep('loading')
    setResult(null)
    try {
      const r = await fetch('/api/publish-all', { credentials: 'include' })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Could not load drafts.')
      setDrafts(d.docs)
      setChosen(new Set(d.docs.map((x: Draft) => String(x.id))))
      setStep('pick')
    } catch (e) {
      setResult({ published: 0, failed: [], error: (e as Error).message })
      setStep('done')
    }
  }

  async function publish() {
    const ids = drafts.map((d) => String(d.id)).filter((id) => chosen.has(id))
    const titles = new Map(drafts.map((d) => [String(d.id), d.title]))
    setStep('working')
    setProgress(0)
    let published = 0
    const failed: { title: string; reason: string }[] = []
    for (let i = 0; i < ids.length; i += BATCH) {
      const part = ids.slice(i, i + BATCH)
      try {
        const r = await fetch('/api/publish-all', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: part }) })
        const d = await r.json()
        if (!r.ok) throw new Error(d.error || `Error ${r.status}`)
        published += d.published.length
        for (const [id, reason] of Object.entries(d.reasons as Record<string, string>)) failed.push({ title: titles.get(id) ?? `#${id}`, reason })
      } catch (e) {
        for (const id of part) failed.push({ title: titles.get(id) ?? `#${id}`, reason: (e as Error).message })
      }
      setProgress(Math.min(ids.length, i + BATCH))
    }
    setResult({ published, failed })
    setStep('done')
  }

  const n = chosen.size
  const btn = (kind: 'main' | 'ghost' | 'danger'): React.CSSProperties => ({
    minHeight: 44, padding: '0 18px', borderRadius: 999, fontWeight: 700, fontSize: 15, cursor: 'pointer',
    border: kind === 'ghost' ? '1px solid var(--theme-elevation-250)' : 'none',
    background: kind === 'danger' ? '#c8102e' : kind === 'main' ? 'var(--theme-text)' : 'transparent',
    color: kind === 'ghost' ? 'var(--theme-text)' : kind === 'main' ? 'var(--theme-bg)' : '#fff',
  })

  return (
    <>
      <button type="button" className="sn-publish-all" onClick={open} style={{ ...btn('danger'), marginLeft: 'auto' }}>
        Publish all drafts
      </button>
      {step !== 'closed' && (
        <div role="presentation" onClick={() => step !== 'working' && close()} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.5)', display: 'grid', placeItems: 'center', padding: 12 }}>
          <div ref={boxRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="sn-pa-title" onClick={(e) => e.stopPropagation()}
            style={{ width: 'min(560px, 100%)', maxHeight: 'calc(100dvh - 24px)', display: 'flex', flexDirection: 'column', background: 'var(--theme-bg)', color: 'var(--theme-text)', borderRadius: 14, padding: 18, outline: 'none', boxShadow: '0 10px 40px rgba(0,0,0,.3)' }}>
            {step === 'loading' && <p>Loading drafts…</p>}

            {step === 'pick' && (drafts.length === 0 ? (
              <>
                <h2 id="sn-pa-title" style={{ margin: '0 0 8px', fontSize: 20 }}>No drafts to publish</h2>
                <p style={{ margin: 0 }}>There are no drafts waiting. Scheduled stories publish on their own at their time.</p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}><button type="button" style={btn('ghost')} onClick={close}>Close</button></div>
              </>
            ) : (
              <>
                <h2 id="sn-pa-title" style={{ margin: '0 0 4px', fontSize: 20 }}>Publish all drafts?</h2>
                <p style={{ margin: '0 0 10px', fontSize: 14, opacity: 0.8 }}>Step 1 of 2. These stories will go live. Untick any you want to keep as a draft. Scheduled stories are not in this list.</p>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 40, fontWeight: 700, borderBottom: '1px solid var(--theme-elevation-150)' }}>
                  <input type="checkbox" checked={n === drafts.length} onChange={(e) => setChosen(new Set(e.target.checked ? drafts.map((d) => String(d.id)) : []))} style={{ width: 20, height: 20 }} />
                  All ({drafts.length})
                </label>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, overflowY: 'auto', flex: 1, minHeight: 0 }}>
                  {drafts.map((d) => {
                    const id = String(d.id)
                    return (
                      <li key={id}>
                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '9px 0', borderBottom: '1px solid var(--theme-elevation-100)', cursor: 'pointer' }}>
                          <input type="checkbox" checked={chosen.has(id)} onChange={(e) => { const s = new Set(chosen); if (e.target.checked) s.add(id); else s.delete(id); setChosen(s) }} style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }} />
                          <span style={{ lineHeight: 1.5 }}>{d.title}{d.needsApproval && <em style={{ fontSize: 12, opacity: 0.7 }}> · waiting for approval</em>}</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 14 }}>
                  <button type="button" style={btn('ghost')} onClick={close}>Cancel</button>
                  <button type="button" style={{ ...btn('main'), opacity: n ? 1 : 0.4 }} disabled={!n} onClick={() => setStep('confirm')}>Next ({n})</button>
                </div>
              </>
            ))}

            {step === 'confirm' && (
              <>
                <h2 id="sn-pa-title" style={{ margin: '0 0 8px', fontSize: 20, color: '#c8102e' }}>Are you sure?</h2>
                <p style={{ margin: 0, lineHeight: 1.6 }}>Step 2 of 2. <b>{n} {n === 1 ? 'story' : 'stories'}</b> will be live on the website for everyone, right now. Stories that are not complete (photo, summary, tags, meta …) stay drafts, and you will see why.</p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap', marginTop: 16 }}>
                  <button type="button" style={btn('ghost')} onClick={() => setStep('pick')}>Back</button>
                  <button type="button" style={btn('danger')} onClick={publish}>Yes, publish {n}</button>
                </div>
              </>
            )}

            {step === 'working' && <p aria-live="polite">Publishing… {progress} / {n}</p>}

            {step === 'done' && result && (
              <>
                <h2 id="sn-pa-title" style={{ margin: '0 0 8px', fontSize: 20 }}>{result.error ? 'Not done' : 'Done.'}</h2>
                {result.error ? <p>{result.error}</p> : <p style={{ margin: '0 0 8px' }}><b>{result.published}</b> published{result.failed.length ? <>, <b>{result.failed.length}</b> not published:</> : '.'}</p>}
                {result.failed.length > 0 && (
                  <ul style={{ margin: 0, paddingLeft: 18, overflowY: 'auto', flex: 1, minHeight: 0, lineHeight: 1.5 }}>
                    {result.failed.map((f, i) => <li key={i} style={{ marginBottom: 6 }}><b>{f.title}</b>: {f.reason}</li>)}
                  </ul>
                )}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}><button type="button" style={btn('main')} onClick={close}>OK</button></div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
