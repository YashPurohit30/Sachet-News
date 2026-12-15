import type { Endpoint } from 'payload'
import { findUnusedMedia } from '../lib/unusedMedia'

/** GET /api/media-unused – admin/editor: images not used anywhere. */
export const mediaUnusedEndpoint: Endpoint = {
  path: '/media-unused',
  method: 'get',
  handler: async (req) => {
    const role = (req.user as { role?: string } | null)?.role
    if (role !== 'admin' && role !== 'editor') return Response.json({ error: 'Only Admin or Editor.' }, { status: 403 })
    return Response.json({ docs: await findUnusedMedia(req.payload) })
  },
}
