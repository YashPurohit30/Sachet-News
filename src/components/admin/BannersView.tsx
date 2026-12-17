import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import BannersManager, { type BannerRow, type Announcement } from './BannersManager'

/** Admin → Banners (Publive style): Desktop / Mobile / Announcement tabs, one banner per placement. */
export default async function BannersView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let banners: BannerRow[] = []
  let announcement: Announcement = { enabled: false, text: '', url: '', expiresAt: null }
  if (allowed) {
    const [b, s] = await Promise.all([
      req.payload.find({ collection: 'banners', sort: '-priority', limit: 200, depth: 1, overrideAccess: true }),
      req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
    ])
    banners = b.docs.map((d) => ({
      id: d.id,
      placement: d.placement,
      url: d.url ?? '',
      expiresAt: d.expiresAt ?? null,
      active: d.active !== false,
      imageUrl: typeof d.image === 'object' && d.image ? d.image.url ?? null : null,
    }))
    const a = s.announcement
    announcement = { enabled: Boolean(a?.enabled), text: a?.text ?? '', url: a?.url ?? '', expiresAt: a?.expiresAt ?? null }
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Banners</h1>
        {allowed ? <BannersManager initial={banners} announcement={announcement} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
