import type { Endpoint, Payload, PayloadRequest, Where } from 'payload'

/**
 * "Publish all drafts" (editor/admin only).
 *  GET  /api/publish-all          -> the stories that would go live: the Drafts tab (never-published drafts with a title,
 *                                    not in Trash), minus stories scheduled to publish later.
 *  POST /api/publish-all { ids }  -> publishes those ids (max 10 per call; the admin screen sends small batches so a long
 *                                    list never hits a server time limit). Every story goes through the normal publish
 *                                    checks: an incomplete one is NOT published and the reason is returned.
 * Live stories with unpublished edits are never touched (their edits may be half done).
 */
const MAX_PER_CALL = 10

type Staff = { id: number | string; role?: string } | null
const allowed = (req: PayloadRequest) => {
  const u = req.user as Staff
  return u?.role === 'admin' || u?.role === 'editor'
}

async function scheduledIds(payload: Payload): Promise<Set<string>> {
  const jobs = await payload.find({ collection: 'payload-jobs', where: { taskSlug: { equals: 'schedulePublish' }, completedAt: { exists: false }, hasError: { not_equals: true } }, limit: 1000, depth: 0, pagination: false, overrideAccess: true })
  const out = new Set<string>()
  for (const j of jobs.docs) {
    const input = j.input as { type?: string; doc?: { value?: number | { id: number } } } | null
    if (input?.type === 'unpublish') continue
    const v = input?.doc?.value
    if (v != null) out.add(String(typeof v === 'object' ? v.id : v))
  }
  return out
}

/** Drafts that would go live, newest first. */
export async function publishableDrafts(payload: Payload) {
  // The newest version of every story whose latest save is a draft …
  const where: Where = { and: [{ _status: { equals: 'draft' } }, { title: { exists: true } }, { deletedAt: { exists: false } }] }
  const drafts = await payload.find({ collection: 'articles', draft: true, where, pagination: false, depth: 0, sort: '-updatedAt', overrideAccess: true, select: { title: true, needsApproval: true, author: true, updatedAt: true } })
  if (!drafts.docs.length) return []
  // … minus stories that are already live (those are edits waiting on a live story) and scheduled ones.
  const live = await payload.find({ collection: 'articles', where: { and: [{ id: { in: drafts.docs.map((d) => d.id) } }, { _status: { equals: 'published' } }] }, pagination: false, depth: 0, select: { title: true }, overrideAccess: true })
  const liveIds = new Set(live.docs.map((d) => String(d.id)))
  const scheduled = await scheduledIds(payload)
  return drafts.docs
    .filter((d) => d.title?.trim() && !liveIds.has(String(d.id)) && !scheduled.has(String(d.id)))
    .map((d) => ({ id: d.id, title: d.title, needsApproval: !!d.needsApproval, updatedAt: d.updatedAt }))
}

const FIELD: Record<string, string> = { slug: 'URL', summary: 'Summary', heroImage: 'Main image', body: 'Body', category: 'Category', author: 'Author', tags: 'Tags', metaTitle: 'Meta Title', metaDescription: 'Meta Description' }
/** "URL: Use lowercase … · Summary: This field is required. · …" – which field, then what is wrong. */
export const reasonOf = (e: unknown) => {
  const errs = (e as { data?: { errors?: { message?: string; label?: unknown; path?: string }[] } }).data?.errors
  if (!errs?.length) return (e as Error).message || 'Unknown error'
  return errs
    .map((x) => {
      const key = (x.path ?? '').split('.').pop() ?? ''
      const name = FIELD[key] || (typeof x.label === 'string' ? x.label : '') || key
      return name ? `${name}: ${x.message}` : x.message
    })
    .filter(Boolean)
    .join(' · ')
}

export const publishAllPreviewEndpoint: Endpoint = {
  path: '/publish-all',
  method: 'get',
  handler: async (req) => {
    if (!allowed(req)) return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    return Response.json({ docs: await publishableDrafts(req.payload) })
  },
}

export const publishAllEndpoint: Endpoint = {
  path: '/publish-all',
  method: 'post',
  handler: async (req) => {
    if (!allowed(req)) return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { ids?: (number | string)[] } | null
    const ids = Array.isArray(body?.ids) ? body.ids.map(String).slice(0, MAX_PER_CALL) : []
    if (!ids.length) return Response.json({ error: 'No stories chosen.' }, { status: 400 })
    const { payload } = req
    // Only ids that are still publishable drafts right now (not published meanwhile, not scheduled, not trashed).
    const ok = new Set((await publishableDrafts(payload)).map((d) => String(d.id)))
    const published: string[] = []
    const reasons: Record<string, string> = {}
    for (const id of ids) {
      if (!ok.has(id)) {
        reasons[id] = 'Skipped: no longer a draft (already published, scheduled or in Trash).'
        continue
      }
      try {
        // Normal publish checks apply (photo, summary, tags, meta …); no skipSeoRequired here.
        await payload.update({ collection: 'articles', id, overrideAccess: true, user: req.user, data: { _status: 'published', needsApproval: false, reviewStatus: 'none', reviewNote: null } })
        published.push(id)
      } catch (e) {
        payload.logger.error(`publish-all ${id}: ${String(e)}`)
        reasons[id] = reasonOf(e)
      }
    }
    return Response.json({ ok: true, published, reasons })
  },
}
