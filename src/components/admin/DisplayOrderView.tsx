import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import DisplayOrderList, { type Item } from './DisplayOrderList'

export const MAX_TOP = 13 // same limit as src/endpoints/displayOrder.ts

/** Admin → Display Order: the top stories (home slider order). Editors/admins move them up/down, add or remove. */
export default async function DisplayOrderView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const user = req.user as { role?: string } | null
  const allowed = user?.role === 'admin' || user?.role === 'editor'
  let top: Item[] = []
  let more: Item[] = []
  if (allowed) {
    const sel = { title: true, featuredRank: true, featured: true, category: true, publishedAt: true } as const
    const [t, m] = await Promise.all([
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, featured: { equals: true } }, sort: 'featuredRank', limit: 100, depth: 1, select: sel, overrideAccess: true }),
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, featured: { not_equals: true } }, sort: '-publishedAt', limit: 100, depth: 1, select: sel, overrideAccess: true }),
    ])
    const toItem = (d: (typeof t.docs)[number]): Item => ({ id: d.id, title: d.title, category: typeof d.category === 'object' && d.category ? d.category.name : '', at: d.publishedAt ?? '' })
    top = t.docs.map(toItem)
    more = m.docs.map(toItem)
  }
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Display Order</h1>
        {allowed ? (
          <>
            <p style={{ maxWidth: 640 }}>
              Only these stories show at the top of the home page, in this order: no. 1 is the big story, the next ones the small cards. Hold ⋮⋮ and drag a story up or down. ✕ removes a story. To add, tick stories under <b>Add stories</b> and tap <b>+ Add selected</b> (max {MAX_TOP}). The list below is newest first. Then tap <b>Save order</b>: the website changes at once.
            </p>
            <DisplayOrderList initialTop={top} candidates={more} max={MAX_TOP} />
          </>
        ) : (
          <p>Only Admin and Editor can use this screen.</p>
        )}
      </Gutter>
    </DefaultTemplate>
  )
}
