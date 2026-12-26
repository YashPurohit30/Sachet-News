import Link from 'next/link'
import React from 'react'
import CloseMenuOnTap from './CloseMenuOnTap'

/**
 * Top of the sidebar, as in the client's menu list: Home · Articles · Breaking news · News Flash · Post for approval · Display order · Banners.
 * Writers/interns only see Home and Articles.
 */
export default function NavShortcuts({ user }: { user?: { role?: string } | null }) {
  const role = user?.role
  const newsroom = role === 'admin' || role === 'editor'
  const links = [
    { href: '/admin/breaking-news', label: 'Breaking News' },
    { href: '/admin/news-flash', label: 'News Flash' },
    { href: '/admin/post-approval', label: 'Post for Approval' },
    { href: '/admin/display-order', label: 'Display Order' },
    { href: '/admin/banners', label: 'Banners' },
  ]
  return (
    <div className="sn-shortcuts">
      <CloseMenuOnTap role={role} />
      <Link href="/admin" className="nav__link">
        <span className="nav__link-label">Home</span>
      </Link>
      {/* Articles for everyone (writers too), above Breaking News (Raghav 2026-12-26) */}
      {[{ href: '/admin/collections/articles', label: 'Articles' }, ...(newsroom ? links : [])].map((l) => (
        <Link key={l.label} href={l.href} className="nav__link">
          <span className="nav__link-label">{l.label}</span>
        </Link>
      ))}
    </div>
  )
}
