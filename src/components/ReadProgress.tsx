'use client'
import { useEffect, useRef } from 'react'

/** Thin red reading-progress bar at the top of the article page. */
export function ReadProgress() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const f = () => {
      const h = document.documentElement
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight)
      if (ref.current) ref.current.style.width = Math.min(100, Math.max(0, p * 100)) + '%'
    }
    window.addEventListener('scroll', f, { passive: true })
    f()
    return () => window.removeEventListener('scroll', f)
  }, [])
  return <div ref={ref} aria-hidden="true" className="fixed top-0 left-0 z-[70] h-[3px] w-0 bg-red" />
}
