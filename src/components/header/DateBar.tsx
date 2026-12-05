'use client'
import { useEffect, useState } from 'react'

const fmt = () => {
  const d = new Date()
  const date = new Intl.DateTimeFormat('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(d)
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(d)
  return `${date} | ${time} IST`
}

export function DateBar() {
  const [t, setT] = useState('')
  useEffect(() => {
    setT(fmt())
    const id = setInterval(() => setT(fmt()), 30000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="border-b border-line bg-card text-[13px] text-ink3">
      <div className="wrap flex flex-wrap justify-between gap-2.5 py-1.5">
        <span suppressHydrationWarning className="min-h-[1.65em]">{t}</span>
        <nav className="flex gap-3" aria-label="भाषा संस्करण">
          <a className="font-semibold text-red" href="/" lang="hi">हिन्दी</a>
          <span className="font-semibold text-ink2" lang="en" title="जल्द आ रहा है">English</span>
        </nav>
      </div>
    </div>
  )
}
