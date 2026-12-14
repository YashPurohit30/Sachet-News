'use client'
import { useNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/**
 * Phone/tablet: tapping any sidebar link closes the menu first. Without this the menu covered the
 * "Leave without saving" popup, and Home did nothing when you were already on the dashboard.
 */
export default function CloseMenuOnTap() {
  const { setNavOpen } = useNav()
  useEffect(() => {
    const onTap = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest?.('.nav a[href]')) return
      if (window.matchMedia('(max-width: 1024px)').matches) setNavOpen(false)
    }
    // capture phase: Payload's unsaved-changes guard stops the click from bubbling
    window.addEventListener('click', onTap, true)
    return () => window.removeEventListener('click', onTap, true)
  }, [setNavOpen])
  return null
}
