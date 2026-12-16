import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import DisplayOrderList, { type Item } from './DisplayOrderList'

export const MAX_TOP = 20

/** Admin → Display Order: the top stories (home slider order). Editors/admins move them up/down, add or remove. */
export default async function DisplayOrderView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const user = req.user as { role?: string } | null
  const allowed = user?.role === 'admin' || user?.role === 'editor'
  let top: Item[] = []
  let more: Item[] = []
  if (allowed) {
    const sel = { title: true, featuredRank: true, featured: true, category: true } as const
    const [t, m] = await Promise.all([
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, featured: { equals: true } }, sort: 'featuredRank', limit: MAX_TOP, depth: 1, select: sel, overrideAccess: true }),
      req.payload.find({ collection: 'articles', where: { _status: { equals: 'published' }, featured: { not_equals: true } }, sort: '-publishedAt', limit: 40, depth: 1, select: sel, overrideAccess: true }),
    ])
    const toItem = (d: (typeof t.docs)[number]): Item => ({ id: d.id, title: d.title, category: typeof d.category === 'object' && d.category ? d.category.name : '' })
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
              These are the top stories of the home page slider, first to last (1 = first slide). Hold the ⋮⋮ handle and drag a story up or down to change the order. ✕ removes a story. Add more from the list below (max {MAX_TOP}). Then tap <b>Save order</b>: the website changes at once. The same list is the <b>Priority (top story)</b> checkbox inside each article: tick it there and the story joins the end of this list.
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
