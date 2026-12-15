'use client'
import { useTheme } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

/** One-tap light / dark switch in the sidebar. Payload remembers the choice on this device. */
export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  // the server does not know the device theme: draw the label only after mount
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const dark = ready && theme === 'dark'
  return (
    <button type="button" className="sn-theme" onClick={() => setTheme(dark ? 'light' : 'dark')}>
      {dark ? '☀️ Light mode' : '🌙 Dark mode'}
    </button>
  )
}
