'use client'
import React, { useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

/** Users → edit: "Log out this user everywhere" (admin only endpoint). Also reminds how to change a role. */
export default function UserSessionButton() {
  const { id } = useDocumentInfo()
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [msg, setMsg] = useState('')
  if (!id) return null
  const run = async () => {
    if (!window.confirm('Is user ko sab phone/browser se logout kar dein? Use dobara login karna hoga.')) return
    setState('busy')
    try {
      const r = await fetch('/api/logout-user', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || `Error ${r.status}`)
      setState('done')
      setMsg('Logout ho gaya – ab woh dobara login karega.')
    } catch (e) {
      setState('error')
      setMsg((e as Error).message)
    }
  }
  return (
    <div style={{ margin: '12px 0 20px' }}>
      <p style={{ margin: '0 0 8px', fontSize: 13, opacity: 0.8 }}>Role badalne ke liye upar <b>Role</b> chuno aur Save karo. Phir neeche wala button dabao taaki naya role turant lagu ho.</p>
      <button type="button" onClick={run} disabled={state === 'busy'} style={{ minHeight: 40, padding: '0 16px', borderRadius: 8, border: '1px solid var(--theme-elevation-300)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600 }}>
        {state === 'busy' ? 'Please wait…' : 'Log out this user everywhere'}
      </button>
      {state === 'done' && <span style={{ marginLeft: 10, color: '#1a7f37' }}>{msg}</span>}
      {state === 'error' && <span style={{ marginLeft: 10, color: '#c8102e' }}>{msg}</span>}
    </div>
  )
}
