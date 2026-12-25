import Link from 'next/link'
import React from 'react'
import type { Payload, Where } from 'payload'
import { scheduledArticleIds } from '@/lib/scheduled'

const PENDING = '/admin/post-approval'
const ACTIONS = [
  { href: PENDING, icon: '⏳', label: 'Pending Approval' },
  { href: '/admin/banners', icon: '▬', label: 'Banners' },
  { href: '/admin/collections/categories/create', icon: '▦', label: 'Create Category' },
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
  const writerOnly = [PENDING, '/']
  const actions = ACTIONS.filter((a) => (role === 'admin' || role === 'editor' ? true : writerOnly.includes(a.href)))
  const since = new Date(Date.now() - 30 * DAY).toISOString()
  const cnt = (where: Where) => payload.count({ collection: 'articles', where })
  const [published, drafts, breaking, scheduled, pushSent, pushFailed, activity] = role === 'reporter' ? [] : await Promise.all([
    cnt({ _status: { equals: 'published' } }),
    // Autosaved drafts keep their title only in the versions table, so count the latest version of each story
    payload.countVersions({ collection: 'articles', where: { latest: { equals: true }, 'version._status': { equals: 'draft' }, 'version.needsApproval': { not_equals: true }, 'version.title': { exists: true }, 'version.deletedAt': { exists: false } } }),
    cnt({ _status: { equals: 'published' }, breaking: { equals: true } }),
    scheduledArticleIds(payload).then((ids) => (ids.length ? cnt({ id: { in: ids } }) : { totalDocs: 0 })),
    payload.count({ collection: 'push-notifications', where: { status: { equals: 'sent' } } }),
    payload.count({ collection: 'push-notifications', where: { status: { equals: 'failed' } } }),
    role === 'admin' || role === 'editor' ? payload.find({ collection: 'activity-log', limit: 6, sort: '-createdAt', depth: 0 }) : Promise.resolve(null),
  ])
  const [recent, pending, live] = await Promise.all([
    payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, publishedAt: { greater_than_equal: since } }, select: { createdAt: true, publishedAt: true }, limit: 1000, depth: 0 }),
    payload.countVersions({ collection: 'articles', where: { latest: { equals: true }, 'version.needsApproval': { equals: true }, 'version.deletedAt': { exists: false } } }),
    payload.count({ collection: 'articles', where: { _status: { equals: 'published' }, type: { equals: 'live' }, liveEnded: { not_equals: true } } }),
  ])
  const gaps = recent.docs.filter((d) => d.publishedAt).map((d) => +new Date(d.publishedAt!) - +new Date(d.createdAt)).filter((g) => g > 0) // imported/backdated stories ignored
  const avg = gaps.length ? gaps.reduce((s, x) => s + x, 0) / gaps.length : NaN
  const stats = [
    { value: String(recent.totalDocs), label: 'Content Velocity', hint: 'posts published · last 30 days' },
    { value: duration(avg), label: 'Avg Time To Publish', hint: 'created → published · last 30 days' },
    // Pending Approval is already in the counts row for Admin / Editor; only writers (no counts row) see it here.
    ...(published ? [] : [{ value: String(pending.totalDocs), label: 'Pending Approval', hint: 'reporter drafts waiting', href: PENDING }]),
    { value: String(live.totalDocs), label: 'Live Posts', hint: 'live blogs running now', href: live.totalDocs ? '/admin/collections/articles?where[type][equals]=live&where[liveEnded][not_equals]=true' : undefined },
  ]
  const counts = published
    ? [
        // Each card opens the same list view as the Articles tabs. A list card with 0 is not a link: an empty list only
        // offers "Create new Article", which looked like the card opened the article form (Raghav 2026-12-26).
        { v: published.totalDocs, l: 'Published', h: published.totalDocs ? '/admin/collections/articles' : undefined },
        { v: drafts!.totalDocs, l: 'Drafts', h: drafts!.totalDocs ? '/admin/collections/articles?status=draft' : undefined },
        { v: pending.totalDocs, l: 'Pending Approval', h: PENDING },
        { v: scheduled!.totalDocs, l: 'Scheduled', h: scheduled!.totalDocs ? '/admin/collections/articles?status=scheduled' : undefined },
        { v: breaking!.totalDocs, l: 'Breaking now', h: '/admin/breaking-news' },
        { v: `${pushSent!.totalDocs}${pushFailed!.totalDocs ? ` / ${pushFailed!.totalDocs} failed` : ''}`, l: 'Push sent', h: '/admin/collections/push-notifications' },
      ]
    : []
  return (
    <section className="sn-qa" aria-label="Dashboard">
      {counts.length > 0 && (
        <div className="sn-qa__row sn-qa__stats">
          {counts.map((c) =>
            c.h ? (
              <Link key={c.l} href={c.h} className="sn-qa__stat">
                <b>{c.v}</b>
                <span>{c.l}</span>
              </Link>
            ) : (
              <div key={c.l} className="sn-qa__stat">
                <b>{c.v}</b>
                <span>{c.l}</span>
              </div>
            ),
          )}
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
