import Link from 'next/link'
import React from 'react'
import type { Payload, Where } from 'payload'

const PENDING = '/admin/collections/articles?where[needsApproval][equals]=true'
const ACTIONS = [
  { href: '/admin/collections/articles/create', icon: '✎', label: 'Create Post (ख़बर)' },
  { href: PENDING, icon: '⏳', label: 'Pending Approval' },
  { href: '/admin/collections/web-stories/create', icon: '▭', label: 'Create Web Story' },
  { href: '/admin/collections/banners/create', icon: '▬', label: 'Add Banner' },
  { href: '/admin/collections/categories/create', icon: '▦', label: 'Create Category' },
  { href: '/admin/collections/redirects/create', icon: '↪', label: 'Add Redirect' },
  { href: '/', icon: '↗', label: 'View Website' },
]

const DAY = 86_400_000
function duration(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  const m = Math.round(ms / 60_000)
  if (m < 60) return `${m} min`
  const h = m / 60
  return h < 48 ? `${h.toFixed(1)} hrs` : `${(h / 24).toFixed(1)} days`
}

/** Publive-style dashboard header: Content Velocity, Avg Time To Publish, pending/live counts + Quick Actions. */
export default async function QuickActions({ payload, user }: { payload: Payload; user?: { role?: string } | null }) {
  const role = user?.role
  // admin: everything · editor: no Banners · writer (reporter): just write posts, see pending, view site
  const writerOnly = ['/admin/collections/articles/create', PENDING, '/']
  const actions = ACTIONS.filter((a) => (role === 'admin' ? true : role === 'editor' ? !a.href.includes('/banners/') : writerOnly.includes(a.href)))
  const since = new Date(Date.now() - 30 * DAY).toISOString()
  const cnt = (where: Where) => payload.count({ collection: 'articles', where })
  const [published, drafts, breaking, scheduled, pushSent, pushFailed, activity] = role === 'reporter' ? [] : await Promise.all([
    cnt({ _status: { equals: 'published' } }),
    cnt({ _status: { equals: 'draft' }, needsApproval: { not_equals: true } }),
    cnt({ _status: { equals: 'published' }, breaking: { equals: true } }),
    payload.count({ collection: 'payload-jobs', where: { taskSlug: { equals: 'schedulePublish' }, completedAt: { exists: false }, hasError: { not_equals: true } } }),
    payload.count({ collection: 'push-notifications', where: { status: { equals: 'sent' } } }),
    payload.count({ collection: 'push-notifications', where: { status: { equals: 'failed' } } }),
    role === 'admin' ? payload.find({ collection: 'activity-log', limit: 6, sort: '-createdAt', depth: 0 }) : Promise.resolve(null),
  ])
  const [recent, pending, live] = await Promise.all([
    payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, publishedAt: { greater_than_equal: since } }, select: { createdAt: true, publishedAt: true }, limit: 1000, depth: 0 }),
    payload.count({ collection: 'articles', where: { needsApproval: { equals: true } } }),
    payload.count({ collection: 'articles', where: { _status: { equals: 'published' }, type: { equals: 'live' }, liveEnded: { not_equals: true } } }),
  ])
  const gaps = recent.docs.filter((d) => d.publishedAt).map((d) => +new Date(d.publishedAt!) - +new Date(d.createdAt)).filter((g) => g > 0) // imported/backdated stories ignored
  const avg = gaps.length ? gaps.reduce((s, x) => s + x, 0) / gaps.length : NaN
  const stats = [
    { value: String(recent.totalDocs), label: 'Content Velocity', hint: 'posts published · last 30 days' },
    { value: duration(avg), label: 'Avg Time To Publish', hint: 'created → published · last 30 days' },
    { value: String(pending.totalDocs), label: 'Pending Approval', hint: 'reporter drafts waiting', href: PENDING },
    { value: String(live.totalDocs), label: 'Live Posts', hint: 'live blogs running now', href: '/admin/collections/articles?where[type][equals]=live' },
  ]
  const counts = published
    ? [
        { v: published.totalDocs, l: 'Published', h: '/admin/collections/articles?where[_status][equals]=published' },
        { v: drafts!.totalDocs, l: 'Drafts', h: '/admin/collections/articles?where[_status][equals]=draft' },
        { v: pending.totalDocs, l: 'Pending Approval', h: PENDING },
        { v: scheduled!.totalDocs, l: 'Scheduled', h: '/admin/collections/articles' },
        { v: breaking!.totalDocs, l: 'Breaking now', h: '/admin/collections/articles?where[breaking][equals]=true' },
        { v: `${pushSent!.totalDocs}${pushFailed!.totalDocs ? ` / ${pushFailed!.totalDocs} failed` : ''}`, l: 'Push sent', h: '/admin/collections/push-notifications' },
      ]
    : []
  return (
    <section className="sn-qa" aria-label="Dashboard">
      {counts.length > 0 && (
        <div className="sn-qa__row sn-qa__stats">
          {counts.map((c) => (
            <Link key={c.l} href={c.h} className="sn-qa__stat">
              <b>{c.v}</b>
              <span>{c.l}</span>
            </Link>
          ))}
        </div>
      )}
      <div className="sn-qa__row sn-qa__stats">
        {stats.map((s) => {
          const body = (
            <>
              <b>{s.value}</b>
              <span>{s.label}</span>
              <small>{s.hint}</small>
            </>
          )
          return s.href ? <Link key={s.label} href={s.href} className="sn-qa__stat">{body}</Link> : <div key={s.label} className="sn-qa__stat">{body}</div>
        })}
      </div>
      {activity && activity.docs.length > 0 && (
        <>
          <h2>Latest Activity</h2>
          <ul style={{ margin: '0 0 18px', padding: 0, listStyle: 'none', fontSize: 13 }}>
            {activity.docs.map((a) => (
              <li key={a.id} style={{ padding: '3px 0' }}>
                <b>{a.userName}</b> – {a.action} – {a.articleTitle} <small style={{ opacity: 0.6 }}>({new Date(a.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })})</small>
              </li>
            ))}
          </ul>
        </>
      )}
      <h2>Quick Actions</h2>
      <div className="sn-qa__row">
        {actions.map((a) => (
          <Link key={a.label} href={a.href} className="sn-qa__card" {...(a.href === '/' ? { target: '_blank' } : {})}>
            <span aria-hidden="true">{a.icon}</span>
            {a.label}
          </Link>
        ))}
      </div>
    </section>
  )
}
