import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import BreakingNewsList, { type Item } from './BreakingNewsList'

/** Admin → Breaking News: what runs in the red bar. Add / remove stories and show / hide the bar. */
export default async function BreakingNewsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let current: Item[] = []
  let more: Item[] = []
  let ticker = true
  if (allowed) {
    const select = { title: true, category: true, slug: true, summary: true, heroImage: true } as const
    const [on, off, settings] = await Promise.all([
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, breaking: { equals: true } }, sort: '-publishedAt', limit: 50, depth: 1, select, overrideAccess: true }),
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, breaking: { not_equals: true } }, sort: '-publishedAt', limit: 40, depth: 1, select, overrideAccess: true }),
      req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
    ])
    const toItem = (d: (typeof on.docs)[number]): Item => ({
      id: d.id,
      title: d.title,
      summary: d.summary ?? '',
      url: typeof d.category === 'object' && d.category ? `/${d.category.slug}/${d.slug}` : '',
      image: typeof d.heroImage === 'object' && d.heroImage ? (d.heroImage.sizes?.card?.url ?? d.heroImage.url ?? null) : null,
    })
    current = on.docs.map(toItem)
    more = off.docs.map(toItem)
    ticker = settings.homeSections?.showTicker !== false
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Breaking News</h1>
        {allowed ? <BreakingNewsList initial={current} candidates={more} initialTicker={ticker} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
