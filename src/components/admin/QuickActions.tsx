import Link from 'next/link'
import React from 'react'

const ACTIONS = [
  { href: '/admin/collections/articles/create', icon: '✎', label: 'Create Post (ख़बर)' },
  { href: '/admin/collections/web-stories/create', icon: '▭', label: 'Create Web Story' },
  { href: '/admin/collections/categories/create', icon: '▦', label: 'Create Category' },
  { href: '/admin/collections/redirects/create', icon: '↪', label: 'Add Redirect' },
  { href: '/', icon: '↗', label: 'View Website' },
]

/** Publive-style "Quick Actions" row shown above the dashboard collection list. */
export default function QuickActions() {
  return (
    <section className="sn-qa" aria-label="Quick Actions">
      <h2>Quick Actions</h2>
      <div className="sn-qa__row">
        {ACTIONS.map((a) => (
          <Link key={a.label} href={a.href} className="sn-qa__card" {...(a.href === '/' ? { target: '_blank' } : {})}>
            <span aria-hidden="true">{a.icon}</span>
            {a.label}
          </Link>
        ))}
      </div>
    </section>
  )
}
