import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import { findUnusedMedia } from '../../lib/unusedMedia'
import UnusedMediaList from './UnusedMediaList'

/** Admin → Unused Images: images that are not used on any story/banner/author. Delete to free space. */
export default async function UnusedMediaView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  const items = allowed ? await findUnusedMedia(req.payload) : []
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Unused Images</h1>
        {allowed ? (
          <>
            <p style={{ maxWidth: 640 }}>These images are not used in any story, banner or author. Delete them if you do not need them (this cannot be undone).</p>
            <UnusedMediaList initial={items} />
          </>
        ) : (
          <p>Only Admin and Editor can use this screen.</p>
        )}
      </Gutter>
    </DefaultTemplate>
  )
}
