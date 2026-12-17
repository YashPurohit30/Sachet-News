import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import BannersManager, { type BannerRow } from './BannersManager'

/** Admin → Banners (Publive style): Desktop / Mobile tabs, one banner per placement. */
export default async function BannersView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let banners: BannerRow[] = []
  if (allowed) {
    const { docs } = await req.payload.find({ collection: 'banners', sort: '-priority', limit: 200, depth: 1, overrideAccess: true })
    banners = docs.map((d) => ({
      id: d.id,
      placement: d.placement,
      url: d.url ?? '',
      expiresAt: d.expiresAt ?? null,
      active: d.active !== false,
      imageUrl: typeof d.image === 'object' && d.image ? d.image.url ?? null : null,
    }))
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Banners</h1>
        {allowed ? <BannersManager initial={banners} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
