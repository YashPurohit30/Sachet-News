'use client'
import { useNav } from '@payloadcms/ui'
import { useEffect } from 'react'

const BAR = 'sn-nav-bar'
let timer: ReturnType<typeof setInterval> | undefined

/** Thin red bar at the top while a page is loading, so a tap never looks "dead" (slow phone, sleeping database). */
function showBar() {
  let el = document.getElementById(BAR)
  if (!el) {
    el = document.createElement('div')
    el.id = BAR
    document.body.appendChild(el)
  }
  el.className = ''
  void el.offsetWidth // restart the animation
  el.className = 'on'
}
function hideBar() {
  document.getElementById(BAR)?.setAttribute('class', '')
}
function watchLoad() {
  if (timer) clearInterval(timer)
  const crumb = () => document.querySelector('.step-nav')?.textContent ?? ''
  const startHref = location.href
  const startCrumb = crumb()
  const t0 = Date.now()
  let changedAt = 0
  showBar()
  timer = setInterval(() => {
    if (location.href !== startHref && !changedAt) changedAt = Date.now()
    const done = changedAt && ((crumb() && crumb() !== startCrumb) || Date.now() - changedAt > 900)
    if (done || Date.now() - t0 > 30_000) {
      clearInterval(timer)
      timer = undefined
      hideBar()
    }
  }, 150)
}

/**
 * Every tap on a link inside the admin:
 *  - phone/tablet: the sidebar closes first (it used to cover popups, and Home did nothing on the dashboard);
 *  - a loading bar shows until the next page is ready.
 */
export default function CloseMenuOnTap({ role }: { role?: string }) {
  const { setNavOpen } = useNav()
  useEffect(() => {
    document.documentElement.dataset.snRole = role ?? '' // lets the stylesheet hide admin-only bits
  }, [role])
  useEffect(() => {
    const onTap = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      if (a.closest('.nav') && window.matchMedia('(max-width: 1024px)').matches) setNavOpen(false)
      const url = new URL(a.href, location.href)
      if (url.origin === location.origin && url.pathname.startsWith('/admin') && !a.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && url.href !== location.href) watchLoad()
    }
    // capture phase: Payload's own click handlers may stop the click from bubbling
    window.addEventListener('click', onTap, true)
    return () => window.removeEventListener('click', onTap, true)
  }, [setNavOpen])
  return null
}
