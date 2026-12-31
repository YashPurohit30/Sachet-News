import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import BannersManager, { type BannerRow, type BannerCategory } from './BannersManager'

/** Admin → Banners (Publive style): Desktop / Mobile / Any size / History tabs, one fixed-size banner per placement for "All pages" and one per placement for each category. */
export default async function BannersView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let banners: BannerRow[] = []
  let categories: BannerCategory[] = []
  if (allowed) {
    const cats = await req.payload.find({ collection: 'categories', sort: 'order', limit: 200, depth: 0, overrideAccess: true, select: { name: true } })
    categories = cats.docs.map((c) => ({ id: c.id, name: c.name }))
    // removed banners are only in the History tab
    const { docs } = await req.payload.find({ collection: 'banners', sort: '-priority', limit: 200, depth: 1, overrideAccess: true, where: { removedAt: { exists: false } } })
    banners = docs.map((d) => ({
      id: d.id,
      placement: d.placement,
      url: d.url ?? '',
      expiresAt: d.expiresAt ?? null,
      active: d.active !== false,
      imageUrl: typeof d.image === 'object' && d.image ? d.image.url ?? null : null,
      categories: (d.categories ?? []).map((c) => (typeof c === 'object' ? c.id : c)),
      device: d.device ?? 'both',
    }))
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Banners</h1>
        {allowed ? <BannersManager initial={banners} categories={categories} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
