import type { Endpoint } from 'payload'
import { logActivity } from '../lib/activity'

/**
 * POST /api/article-review  { id, action: 'revision' | 'reject', note }  – editor/admin only.
 * Takes the story out of "Pending approval" and tells the writer why. The story stays a draft.
 * (Approve = the editor simply presses Publish on the story.)
 */
export const articleReviewEndpoint: Endpoint = {
  path: '/article-review',
  method: 'post',
  handler: async (req) => {
    const user = req.user as { id: number | string; role?: string; name?: string | null; email?: string } | null
    if (user?.role !== 'admin' && user?.role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { id?: number | string; action?: string; note?: string } | null
    if (!body?.id || (body.action !== 'revision' && body.action !== 'reject')) return Response.json({ error: 'id/action missing' }, { status: 400 })
    const note = (body.note ?? '').trim().slice(0, 500)
    if (body.action === 'revision' && !note) return Response.json({ error: 'Write a short note for the writer (what to fix).' }, { status: 400 })
    const art = await req.payload.findByID({ collection: 'articles', id: body.id, depth: 0, draft: true, overrideAccess: true }).catch(() => null)
    if (!art) return Response.json({ error: 'Story not found' }, { status: 404 })
    const updated = await req.payload.update({
      collection: 'articles',
      id: body.id,
      draft: true,
      overrideAccess: true,
      context: { skipLog: true, skipRevalidate: true, skipSeoRequired: true },
      data: { needsApproval: false, reviewStatus: body.action === 'revision' ? 'revision' : 'rejected', reviewNote: note || null, _status: 'draft' },
    })
    await logActivity(req.payload, body.action === 'revision' ? 'sent back for revision' : 'rejected', updated, user, note)
    return Response.json({ ok: true })
  },
}
