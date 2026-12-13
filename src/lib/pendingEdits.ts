import type { Payload } from 'payload'

/**
 * A published story can also have a newer, not-yet-published draft. A quick "flag only" update (breaking, display
 * order) would apply on top of that draft and could take the story offline, so callers must refuse those stories.
 * Returns the titles of the stories that have unpublished changes.
 */
export async function withUnpublishedChanges(payload: Payload, ids: (number | string)[]): Promise<string[]> {
  const titles: string[] = []
  for (const id of ids) {
    const latest = await payload.findByID({ collection: 'articles', id, draft: true, depth: 0, overrideAccess: true })
    if (latest._status !== 'published') titles.push(latest.title)
  }
  return titles
}
