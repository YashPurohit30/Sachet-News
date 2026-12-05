'use client'
import { useEffect, useState } from 'react'

const fmt = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 6e4)
  if (m < 1) return 'अभी-अभी'
  if (m < 60) return `${m} मिनट पहले`
  const h = Math.round(m / 60)
  return h < 24 ? `${h} घंटे पहले` : `${Math.round(h / 24)} दिन पहले`
}

/** "X मिनट पहले" label; refreshes every minute without re-rendering the page. */
export function Ago({ at }: { at: string }) {
  const [t, setT] = useState(() => fmt(at))
  useEffect(() => {
    setT(fmt(at))
    const id = setInterval(() => setT(fmt(at)), 60000)
    return () => clearInterval(id)
  }, [at])
  return <time dateTime={at} suppressHydrationWarning>{t}</time>
}
