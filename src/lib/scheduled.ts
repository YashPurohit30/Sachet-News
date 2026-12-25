import type { Payload } from 'payload'

/** Stories waiting for a scheduled publish (Payload's schedulePublish jobs not run yet). Used by the dashboard count
 *  and the Articles list "Scheduled" view (?status=scheduled), so both always agree. */
export async function scheduledArticleIds(payload: Payload): Promise<number[]> {
  const { docs } = await payload.find({
    collection: 'payload-jobs',
    where: { taskSlug: { equals: 'schedulePublish' }, completedAt: { exists: false }, hasError: { not_equals: true } },
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const ids = new Set<number>()
  for (const j of docs) {
    const input = (j as { input?: { type?: string; doc?: { relationTo?: string; value?: string | number } } }).input
    if (input?.doc?.relationTo === 'articles' && (input.type ?? 'publish') === 'publish') ids.add(Number(input.doc.value))
  }
  return [...ids].filter((n) => Number.isFinite(n))
}
