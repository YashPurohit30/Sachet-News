import { describe, expect, it } from 'vitest'
import { istDayStart, mergeTicker } from '@/lib/flash'

describe('News Flash: today only, India time', () => {
  it('day starts at 12 am IST (18:30 UTC the evening before)', () => {
    expect(istDayStart(new Date('2026-12-26T10:00:00+05:30'))).toBe('2026-12-25T18:30:00.000Z')
    expect(istDayStart(new Date('2026-12-26T23:59:00+05:30'))).toBe('2026-12-25T18:30:00.000Z')
  })
  it('just after 12 am IST a new day starts (yesterday 11:58 pm flash is out)', () => {
    const cut = istDayStart(new Date('2026-12-27T00:01:00+05:30'))
    expect(cut).toBe('2026-12-26T18:30:00.000Z')
    expect(new Date('2026-12-26T23:58:00+05:30').toISOString() < cut).toBe(true)
  })
  it('red bar mixes stories (links) and flashes (no link), newest first, at most 8', () => {
    const stories = [{ id: 1, title: 'story', href: '/desh/a', at: '2026-12-26T05:00:00.000Z' }]
    const flashes = Array.from({ length: 9 }, (_, i) => ({ id: i + 1, headline: `flash ${i + 1}`, createdAt: `2026-12-26T0${i < 5 ? 4 : 6}:${10 + i}:00.000Z` }))
    const items = mergeTicker(stories, flashes)
    expect(items).toHaveLength(8)
    expect(items[0]).toMatchObject({ id: 'f9', href: null })
    expect(items.find((x) => x.id === 'a1')).toMatchObject({ title: 'story', href: '/desh/a' })
    expect(items.map((x) => x.at)).toEqual([...items.map((x) => x.at)].sort().reverse())
  })
})
