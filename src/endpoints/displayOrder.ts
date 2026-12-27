import type { Endpoint } from 'payload'
import { refreshArticlePaths } from '../lib/revalidate'
import { setLeadFlags } from '../lib/leadFlags'

const MAX_TOP = 13 // Raghav 2026-12-27: Display Order holds at most 13 stories (1 big + 12 small)

/**
 * POST /api/display-order  { ids: [articleId, …] }  – editor/admin only.
 * The order of ids becomes the Lead order: featured = true, featuredRank = 1..n.
 * Any other story that was Lead stops being Lead. Only published stories can be added. A story with a newer unpublished
 * draft is fine: only the order flags change, the draft stays as it is (`src/lib/leadFlags.ts`).
 */
export const displayOrderEndpoint: Endpoint = {
  path: '/display-order',
  method: 'post',
  handler: async (req) => {
    const role = (req.user as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { ids?: unknown } | null
    const ids = Array.isArray(body?.ids) ? (body!.ids as (string | number)[]) : null
    if (!ids || ids.length > MAX_TOP || new Set(ids.map(String)).size !== ids.length) return Response.json({ error: `Max ${MAX_TOP} unique stories.` }, { status: 400 })

    const { payload } = req
    const same = (a: unknown, b: unknown) => String(a) === String(b)
    const sel = { title: true, slug: true, category: true, additionalCategories: true, _status: true } as const
    const chosen = ids.length ? await payload.find({ collection: 'articles', where: { id: { in: ids } }, limit: MAX_TOP, depth: 0, select: sel, overrideAccess: true }) : { docs: [] }
    const notLive = ids.filter((id) => chosen.docs.find((d) => same(d.id, id))?._status !== 'published')
    if (notLive.length) {
      const names = notLive.map((id) => chosen.docs.find((d) => same(d.id, id))?.title || `#${id}`)
      return Response.json({ error: `Only published stories can be in Display Order. Not published yet: ${names.join(', ')}` }, { status: 409 })
    }

    const current = await payload.find({ collection: 'articles', where: { featured: { equals: true } }, limit: 200, depth: 0, select: sel, overrideAccess: true })
    const dropped = current.docs.filter((d) => !ids.some((id) => same(id, d.id)))
    for (const d of dropped) await setLeadFlags(payload, d.id, false, null)
    for (const [i, id] of ids.entries()) await setLeadFlags(payload, id, true, i + 1)
    await refreshArticlePaths(payload, [...dropped, ...chosen.docs])
    return Response.json({ ok: true, count: ids.length })
  },
}
