'use client'
import { useEffect, useState } from 'react'

/** A−/A+ text size (stored on the device) and share (native share sheet, else copies title + link). */
export function ArticleTools({ title }: { title: string }) {
  const [fs, setFs] = useState(1)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    // 'sn-fs2': the body got smaller on 2026-12-20, so an old A+ choice ('sn-fs') starts again from the normal size
    const v = Number(localStorage.getItem('sn-fs2')) || 1
    setFs(v)
  }, [])
  useEffect(() => {
    document.documentElement.style.setProperty('--fs', String(fs))
  }, [fs])
  const set = (v: number) => { const n = Math.min(1.4, Math.max(0.85, +(v).toFixed(2))); setFs(n); localStorage.setItem('sn-fs2', String(n)) }
  const share = async () => {
    const url = location.href
    try {
      if (navigator.share) await navigator.share({ title, url })
      else { await navigator.clipboard.writeText(`${title}\n${url}`); setMsg('लिंक कॉपी हुआ'); setTimeout(() => setMsg(''), 1800) }
    } catch { /* user cancelled */ }
  }
  const b = 'flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-[10px] bg-chip px-2.5 text-sm font-bold'
  return (
    <div className="flex items-center gap-1.5">
      <button className={b} onClick={() => set(fs - 0.1)} aria-label="A− छोटा टेक्स्ट">A−</button>
      <button className={b} onClick={() => set(fs + 0.1)} aria-label="A+ बड़ा टेक्स्ट">A+</button>
      <button className={b} onClick={share} aria-label="शेयर करें">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
        {msg}
      </button>
    </div>
  )
}
