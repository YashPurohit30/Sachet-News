import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { istDayStart } from '@/lib/flash'
import NewsFlashList, { type Flash } from './NewsFlashList'

/** Admin → News Flash (/admin/news-flash): today's headline-only lines for the red bar. Editors and admins only. */
export default async function NewsFlashView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let flashes: Flash[] = []
  if (allowed) {
    const todays = await req.payload.find({ collection: 'news-flashes', where: { createdAt: { greater_than_equal: istDayStart() } }, sort: '-createdAt', limit: 50, depth: 0, overrideAccess: true })
    flashes = todays.docs.map((f) => ({ id: f.id, headline: f.headline, at: f.createdAt }))
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>⚡ News Flash</h1>
        {allowed ? <NewsFlashList flashes={flashes} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
