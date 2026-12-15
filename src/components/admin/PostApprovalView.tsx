import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import PostApprovalList, { type Row } from './PostApprovalList'

/** Admin → Post for Approval: writers' stories waiting for an editor. Total count, then Approve / Send to author / Delete. */
export default async function PostApprovalView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  let rows: Row[] = []
  let total = 0
  if (allowed) {
    const res = await req.payload.find({
      collection: 'articles',
      where: { needsApproval: { equals: true } },
      sort: '-updatedAt',
      limit: 100,
      depth: 1,
      draft: true,
      select: { title: true, category: true, createdBy: true, updatedAt: true },
      overrideAccess: true,
    })
    total = res.totalDocs
    rows = res.docs.map((d) => ({
      id: d.id,
      title: d.title || '(no title)',
      category: typeof d.category === 'object' && d.category ? d.category.name ?? '' : '',
      writer: typeof d.createdBy === 'object' && d.createdBy ? (d.createdBy.name || d.createdBy.email || '') : '',
      updatedAt: d.updatedAt,
    }))
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Post for Approval</h1>
        {allowed ? <PostApprovalList initial={rows} total={total} /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
