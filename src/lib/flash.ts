/**
 * News Flash (client request 2026-12-26): headline-only breaking lines typed on Admin → Breaking News. They run in the
 * red bar next to breaking stories, are not links, and show only on the day they were published: at 12 am India time
 * the red bar starts empty again.
 */

/** 00:00 today in India time, as a UTC ISO string (the cut-off for today's flashes). */
export function istDayStart(now = new Date()): string {
  const ist = new Date(now.getTime() + 330 * 60_000)
  ist.setUTCHours(0, 0, 0, 0)
  return new Date(ist.getTime() - 330 * 60_000).toISOString()
}

export type TickerItem = { id: string; title: string; href: string | null; at: string }

/** Breaking stories and today's flashes in one list, newest first. */
export function mergeTicker(
  stories: { id: number; title: string; href: string; at: string }[],
  flashes: { id: number | string; headline: string; createdAt: string }[],
  limit = 8,
): TickerItem[] {
  return [
    ...stories.map((s) => ({ id: `a${s.id}`, title: s.title, href: s.href, at: s.at })),
    ...flashes.map((f) => ({ id: `f${f.id}`, title: f.headline, href: null, at: f.createdAt })),
  ]
    .sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
    .slice(0, limit)
}
