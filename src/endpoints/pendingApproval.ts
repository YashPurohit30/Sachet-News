import type { Endpoint } from 'payload'
import { logActivity } from '../lib/activity'

/**
 * POST /api/pending-approval  { ids: (number|string)[], action: 'approve' | 'send-back' | 'delete', note? } – editor/admin only.
 * Used by the Post for Approval screen on one or many writer stories at once.
 *  approve    -> published, approval flag cleared
 *  send-back  -> back to the writer as a draft ("revision required") with a note
 *  delete     -> story moved to Trash (can be restored)
 */
export const pendingApprovalEndpoint: Endpoint = {
  path: '/pending-approval',
  method: 'post',
  handler: async (req) => {
    const user = req.user as { id: number | string; role?: string; name?: string | null; email?: string } | null
    if (user?.role !== 'admin' && user?.role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { ids?: (number | string)[]; action?: string; note?: string } | null
    const ids = Array.isArray(body?.ids) ? body.ids.slice(0, 100) : []
    const action = body?.action
    if (!ids.length || (action !== 'approve' && action !== 'send-back' && action !== 'delete')) return Response.json({ error: 'ids/action missing' }, { status: 400 })
    const note = (body?.note ?? '').trim().slice(0, 500)
    const { payload } = req
    let done = 0
    const failed: string[] = []
    for (const id of ids) {
      try {
        const art = await payload.findByID({ collection: 'articles', id, depth: 0, draft: true, overrideAccess: true })
        if (!art.needsApproval) continue // only stories that are really waiting
        if (action === 'delete') {
          // Articles use Trash: delete = move to Trash (restorable); the save hook writes the activity-log line.
          await payload.update({ collection: 'articles', id, overrideAccess: true, user: req.user, data: { deletedAt: new Date().toISOString(), needsApproval: false }, context: { skipSeoRequired: true } })
        } else if (action === 'approve') {
          await payload.update({ collection: 'articles', id, overrideAccess: true, user: req.user, context: { skipSeoRequired: true }, data: { _status: 'published', needsApproval: false, reviewStatus: 'none', reviewNote: null } })
        } else {
          await payload.update({
            collection: 'articles',
            id,
            draft: true,
            overrideAccess: true,
            context: { skipLog: true, skipRevalidate: true, skipSeoRequired: true },
            data: { needsApproval: false, reviewStatus: 'revision', reviewNote: note || 'Please check the story and send it again.', _status: 'draft' },
          })
          await logActivity(payload, 'sent back for revision', art, user, note)
        }
        done++
      } catch (e) {
        payload.logger.error(`pending-approval ${action} ${id}: ${String(e)}`)
        failed.push(String(id))
      }
    }
    if (!done && failed.length) return Response.json({ error: 'Could not finish. Open the story and try there.', failed }, { status: 500 })
    return Response.json({ ok: true, done, failed })
  },
}
