import type { Endpoint } from 'payload'

/**
 * POST /api/logout-user  { id }  – admin only.
 * Ends ALL sessions of that user (every phone/browser): they must log in again, so a changed role
 * or a reset password takes effect immediately.
 */
export const logoutUserEndpoint: Endpoint = {
  path: '/logout-user',
  method: 'post',
  handler: async (req) => {
    if ((req.user as { role?: string } | null)?.role !== 'admin') return Response.json({ error: 'Sirf Admin.' }, { status: 403 })
    const body = (await req.json?.().catch(() => null)) as { id?: string | number } | null
    if (!body?.id) return Response.json({ error: 'id missing' }, { status: 400 })
    const user = await req.payload.findByID({ collection: 'users', id: body.id, depth: 0, overrideAccess: true }).catch(() => null)
    if (!user) return Response.json({ error: 'User nahi mila' }, { status: 404 })
    await req.payload.update({ collection: 'users', id: body.id, data: { sessions: [] } as never, overrideAccess: true })
    return Response.json({ ok: true })
  },
}
