import type { Endpoint } from 'payload'
import { withUnpublishedChanges } from '../lib/pendingEdits'

/**
 * POST /api/breaking – editor/admin only.
 *  { id, breaking: boolean }  add / remove a published story from Breaking News
 *  { ticker: boolean }        show / hide the red Breaking bar on the website
 */
export const breakingEndpoint: Endpoint = {
  path: '/breaking',
  method: 'post',
  handler: async (req) => {
    const role = (req.user as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { id?: number | string; breaking?: boolean; ticker?: boolean } | null
    const { payload } = req
    if (typeof body?.ticker === 'boolean') {
      const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
      await payload.updateGlobal({ slug: 'site-settings', data: { homeSections: { ...settings.homeSections, showTicker: body.ticker } }, overrideAccess: true })
      return Response.json({ ok: true })
    }
    if (!body?.id || typeof body.breaking !== 'boolean') return Response.json({ error: 'id/breaking missing' }, { status: 400 })
    const blocked = await withUnpublishedChanges(payload, [body.id])
    if (blocked.length) return Response.json({ error: 'This story has unpublished changes. Open it and Publish first.' }, { status: 409 })
    await payload.update({ collection: 'articles', id: body.id, data: { breaking: body.breaking }, overrideAccess: true, user: req.user, context: { skipSeoRequired: true } })
    return Response.json({ ok: true })
  },
}
