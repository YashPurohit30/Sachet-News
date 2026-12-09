import Link from 'next/link'
import React from 'react'

/**
 * Sidebar shortcuts (above the collections) – the client's menu list:
 * Breaking news · Pending approval · Display order. Writers/interns see none of these.
 */
export default function NavShortcuts({ user }: { user?: { role?: string } | null }) {
  const role = user?.role
  if (role !== 'admin' && role !== 'editor') return null
  const links = [
    { href: '/admin/collections/articles?where[breaking][equals]=true', label: 'Breaking News' },
    { href: '/admin/collections/articles?where[needsApproval][equals]=true', label: 'Post for Approval' },
    { href: '/admin/display-order', label: 'Display Order' },
    { href: '/admin/collections/push-notifications', label: 'Push Notification' },
    { href: '/admin/unused-media', label: 'Unused Images' },
  ]
  return (
    <div className="sn-shortcuts">
      <span className="sn-shortcuts__title">Shortcuts</span>
      {links.map((l) => (
        <Link key={l.label} href={l.href} className="nav__link">
          <span className="nav__link-label">{l.label}</span>
        </Link>
      ))}
    </div>
  )
}
