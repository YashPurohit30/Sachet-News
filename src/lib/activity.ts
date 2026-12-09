import type { Payload } from 'payload'

type Who = { id?: number | string; name?: string | null; email?: string } | null | undefined

/** Write one activity-log row. Never throws – logging must not block saving a story. */
export async function logActivity(payload: Payload, action: string, article: { id?: number | string; title?: string | null }, user: Who, note?: string) {
  try {
    const who = user?.name || user?.email || 'system'
    await payload.create({
      collection: 'activity-log',
      overrideAccess: true,
      data: { action: action as never, articleId: article.id ? Number(article.id) : undefined, articleTitle: article.title ?? '', user: user?.id as never, userName: who, note, summary: `${who} – ${action} – ${article.title ?? ''}` },
    })
  } catch (e) {
    payload.logger.error(`activity log failed: ${String(e)}`)
  }
}
