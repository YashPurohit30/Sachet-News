import type { Endpoint } from 'payload'
import { refreshArticlePaths } from '../lib/revalidate'
import { withUnpublishedChanges } from '../lib/pendingEdits'

const MAX_TOP = 20

/**
 * POST /api/display-order  { ids: [articleId, …] }  – editor/admin only.
 * The order of ids becomes the Lead order: featured = true, featuredRank = 1..n.
 * Any other story that was Lead stops being Lead.
 */
export const displayOrderEndpoint: Endpoint = {
  path: '/display-order',
  method: 'post',
  handler: async (req) => {
    const role = (req.user as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { ids?: unknown } | null
    const ids = Array.isArray(body?.ids) ? (body!.ids as (string | number)[]) : null
    if (!ids || ids.length > MAX_TOP || new Set(ids).size !== ids.length) return Response.json({ error: `Max ${MAX_TOP} unique stories.` }, { status: 400 })

    const { payload } = req
    const current = await payload.find({ collection: 'articles', where: { featured: { equals: true } }, limit: 200, depth: 0, select: { featuredRank: true, featured: true }, overrideAccess: true })
    const changing = [...current.docs.filter((d) => !ids.some((id) => String(id) === String(d.id))).map((d) => d.id), ...ids]
    const blocked = await withUnpublishedChanges(payload, changing)
    if (blocked.length) return Response.json({ error: `These stories have unpublished changes. Publish them first: ${blocked.join(', ')}` }, { status: 409 })
    const touched: { slug?: string | null; category?: unknown; additionalCategories?: unknown[] | null }[] = []

    for (const doc of current.docs) {
      if (ids.some((id) => String(id) === String(doc.id))) continue
      const u = await payload.update({ collection: 'articles', id: doc.id, data: { featured: false, featuredRank: null }, overrideAccess: true, context: { skipRevalidate: true, skipSeoRequired: true } })
      touched.push(u)
    }
    for (const [i, id] of ids.entries()) {
      const u = await payload.update({ collection: 'articles', id, data: { featured: true, featuredRank: i + 1 }, overrideAccess: true, context: { skipRevalidate: true, skipSeoRequired: true } })
      touched.push(u)
    }
    await refreshArticlePaths(payload, touched)
    return Response.json({ ok: true, count: ids.length })
  },
}
