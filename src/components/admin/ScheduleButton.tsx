'use client'
import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { Button, toast, useConfig, useDocumentInfo, useForm, useFormModified } from '@payloadcms/ui'

/**
 * "Schedule" next to Publish (Raghav 2026-12-27): pick date and time (India time) → Save → the story is saved, checked,
 * scheduled to PUBLISH at that time, the window closes and the Scheduled list opens. Server: src/endpoints/scheduleStory.ts.
 * Payload's own schedule drawer is hidden (custom.scss): it guessed "Unpublish" for some drafts.
 */
const IST_OFFSET = 330 * 60_000
/** "2026-12-27T19:15" in India time, rounded up to the next 5 minutes, `ahead` minutes from now. */
const istInput = (ms: number) => new Date(ms + IST_OFFSET).toISOString().slice(0, 16)
const nextSlot = (ahead: number) => {
  const step = 5 * 60_000
  return istInput(Math.ceil((Date.now() + ahead * 60_000) / step) * step)
}
const showIST = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }).format(new Date(iso))

export function ScheduleButton() {
  const { id, collectionSlug } = useDocumentInfo()
  const { submit, setModified } = useForm()
  const modified = useFormModified()
  const { config } = useConfig()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [current, setCurrent] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const api = config.routes.api

  useEffect(() => {
    if (!open || !id) return
    setValue(nextSlot(10))
    setError('')
    void fetch(`${api}/schedule-story?id=${id}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j: { at?: string | null }) => setCurrent(j.at ?? null))
      .catch(() => setCurrent(null))
  }, [open, id, api])

  if (collectionSlug !== 'articles' || !id) return null

  const save = async () => {
    if (!value) return setError('Choose a date and time.')
    setBusy(true)
    setError('')
    try {
      // Save what is on screen first (as a draft), so the scheduled publish uses the latest text.
      if (modified) {
        await submit({ action: `${api}/articles/${id}?draft=true&autosave=true`, method: 'PATCH', overrides: { _status: 'draft' }, skipValidation: true, disableSuccessStatus: true })
        setModified(false)
      }
      const r = await fetch(`${api}/schedule-story`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, at: `${value}:00+05:30` }) })
      const j = (await r.json().catch(() => ({}))) as { error?: string; at?: string }
      if (!r.ok || !j.at) return setError(j.error || 'Could not schedule. Please try again.')
      toast.success(`Scheduled: goes live ${showIST(j.at)}`)
      setOpen(false)
      router.push('/admin/collections/articles?status=scheduled')
    } catch {
      setError('Could not schedule. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const cancel = async () => {
    setBusy(true)
    const r = await fetch(`${api}/schedule-story`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, cancel: true }) })
    setBusy(false)
    if (r.ok) {
      setCurrent(null)
      toast.success('Schedule removed. The story stays a draft.')
    }
  }

  return (
    <>
      <Button buttonStyle="secondary" size="medium" id="sn-schedule" type="button" onClick={() => setOpen(true)}>
        Schedule
      </Button>
      {/* on <body>: Payload's sticky button bar would otherwise trap the fixed backdrop inside itself */}
      {open && createPortal(
        <div className="sn-schedule__backdrop" onClick={(e) => e.target === e.currentTarget && !busy && setOpen(false)}>
          <div className="sn-schedule" role="dialog" aria-modal="true" aria-labelledby="sn-schedule-title">
            <h3 id="sn-schedule-title">Schedule this story</h3>
            <p className="sn-schedule__hint">It goes live by itself at this time (India time, IST).</p>
            {current && (
              <p className="sn-schedule__current">
                Already scheduled: <b>{showIST(current)}</b>{' '}
                <button type="button" className="sn-schedule__link" onClick={cancel} disabled={busy}>Remove schedule</button>
              </p>
            )}
            <label htmlFor="sn-schedule-at">Date and time</label>
            <input id="sn-schedule-at" type="datetime-local" step={300} min={nextSlot(1)} value={value} onChange={(e) => setValue(e.target.value)} />
            {error && <p className="sn-schedule__error" role="alert">{error}</p>}
            <div className="sn-schedule__actions">
              <Button buttonStyle="primary" size="medium" type="button" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
              <Button buttonStyle="secondary" size="medium" type="button" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
