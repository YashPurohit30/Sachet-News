import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Social } from '@/components/Social'

const html = (links: Record<string, string | null>) => renderToStaticMarkup(React.createElement(Social, { links }))

describe('footer social icons', () => {
  it('shows only the accounts that have a link (YouTube / Instagram hidden while empty)', () => {
    const out = html({ facebook: 'https://www.facebook.com/profile.php?id=1', x: 'https://x.com/Sachet_today', whatsapp: 'https://whatsapp.com/channel/abc', youtube: '', instagram: null })
    expect(out.match(/<a /g)).toHaveLength(3)
    expect(out).toContain('href="https://x.com/Sachet_today"')
    expect(out).not.toMatch(/YouTube|Instagram|<button/)
  })
  it('renders nothing when no link is set, and ignores text that is not a link', () => {
    expect(html({ facebook: '', x: 'Sachet_today' })).toBe('')
  })
})
