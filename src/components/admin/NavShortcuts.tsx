import Link from 'next/link'
import React from 'react'
import CloseMenuOnTap from './CloseMenuOnTap'

/**
 * Top of the sidebar, as in the client's menu list: Home · Breaking news · News Flash · Post for approval · Display order · Banners.
 * Writers/interns only see Home.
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
      {(newsroom ? links : []).map((l) => (
        <Link key={l.label} href={l.href} className="nav__link">
          <span className="nav__link-label">{l.label}</span>
        </Link>
      ))}
    </div>
  )
}
