import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { istDayStart } from '@/lib/flash'
import BreakingNewsList, { type Flash, type Item } from './BreakingNewsList'

/** Admin → Breaking News: what runs in the red bar. Publish a headline-only News Flash, write a new breaking story, add an already published story, take one
 *  out of the bar (the story stays on the site), push, or trash. */
export default async function BreakingNewsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let current: Item[] = []
  let others: Item[] = []
  let flashes: Flash[] = []
  let ticker = true
  if (allowed) {
    const select = { title: true, category: true, slug: true, summary: true, publishedAt: true } as const
    const [on, off, settings, todays] = await Promise.all([
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, breaking: { equals: true } }, sort: '-publishedAt', limit: 50, depth: 1, select, overrideAccess: true }),
      // Published stories that are not in the bar yet, newest first, for "Add a published story".
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, breaking: { not_equals: true } }, sort: '-publishedAt', limit: 100, depth: 1, select, overrideAccess: true }),
      req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
      req.payload.find({ collection: 'news-flashes', where: { createdAt: { greater_than_equal: istDayStart() } }, sort: '-createdAt', limit: 50, depth: 0, overrideAccess: true }),
    ])
    const toItem = (d: (typeof on.docs)[number]): Item => ({
      id: d.id,
      title: d.title,
      summary: d.summary ?? '',
      url: typeof d.category === 'object' && d.category ? `/${d.category.slug}/${d.slug}` : '',
      category: typeof d.category === 'object' && d.category ? d.category.name : '',
      date: d.publishedAt ?? '',
    })
    current = on.docs.map(toItem)
    others = off.docs.map(toItem)
    flashes = todays.docs.map((f) => ({ id: f.id, headline: f.headline, at: f.createdAt }))
    ticker = settings.homeSections?.showTicker !== false
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Breaking News</h1>
        {allowed ? <BreakingNewsList initial={current} others={others} flashes={flashes} initialTicker={ticker} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
