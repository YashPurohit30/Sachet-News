import Link from 'next/link'
import React from 'react'
import CloseMenuOnTap from './CloseMenuOnTap'

/**
 * Top of the sidebar, as in the client's menu list: Home · Breaking news · Post for approval · Display order.
 * Writers/interns only see Home.
 */
export default function NavShortcuts({ user }: { user?: { role?: string } | null }) {
  const role = user?.role
  const newsroom = role === 'admin' || role === 'editor'
  const links = [
    { href: '/admin/breaking-news', label: 'Breaking News' },
    { href: '/admin/collections/articles?where[needsApproval][equals]=true', label: 'Post for Approval' },
    { href: '/admin/display-order', label: 'Display Order' },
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
