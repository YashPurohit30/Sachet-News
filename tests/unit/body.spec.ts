import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ArticleBody } from '@/components/ArticleBody'
import { tweetRef } from '@/lib/tweet'

const text = (t: string) => ({ type: 'text', text: t, version: 1 })
const para = (...children: unknown[]) => ({ type: 'paragraph', version: 1, children })
const root = (...children: unknown[]) => ({ root: { type: 'root', version: 1, children } })
const html = (...children: unknown[]) => renderToStaticMarkup(React.createElement(ArticleBody, { data: root(...children) }))

describe('tweetRef', () => {
  it('accepts x.com and twitter.com post links and drops tracking', () => {
    expect(tweetRef('https://x.com/nainitalpolice_/status/2136017541403447487?wN=7LfnVZb3_zm8PLBYcv8&s=20')).toEqual({ id: '2136017541403447487', user: 'nainitalpolice_'.slice(0, 15), url: 'https://twitter.com/nainitalpolice_/status/2136017541403447487' })
    expect(tweetRef('https://twitter.com/abc/status/1234567890123')?.id).toBe('1234567890123')
  })
  it('rejects other links', () => {
    expect(tweetRef('https://x.com/abc')).toBeNull()
    expect(tweetRef('https://evil.com/x.com/abc/status/1234567890')).toBeNull()
    expect(tweetRef(null)).toBeNull()
  })
})

describe('ArticleBody', () => {
  const url = 'https://x.com/nainitalpolice_/status/2136017541403447487?s=20'
  it('shows a tweet link pasted alone in a paragraph as an embed', () => {
    const a = html(para({ type: 'autolink', version: 1, fields: { url }, children: [text(url)] }))
    expect(a).toContain('twitter-tweet')
    expect(a).toContain('twitter.com/nainitalpolice_/status/2136017541403447487')
    expect(a).not.toContain('s=20')
    expect(html(para(text(url)))).toContain('twitter-tweet') // plain pasted text too
  })
  it('keeps a link inside a sentence as a normal link', () => {
    const a = html(para(text('देखिए '), { type: 'link', version: 1, fields: { url, linkType: 'custom' }, children: [text('यह ट्वीट')] }))
    expect(a).not.toContain('twitter-tweet')
    expect(a).toContain('यह ट्वीट')
  })
  it('shows a lone YouTube link as a video', () => {
    expect(html(para(text('https://youtu.be/dQw4w9WgXcQ')))).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ')
  })
  it('renders tweet and YouTube blocks', () => {
    const b = (blockType: string, fields: object) => ({ type: 'block', version: 2, fields: { blockType, ...fields } })
    const a = html(b('tweet', { url }), b('youtube', { url: 'https://youtu.be/dQw4w9WgXcQ', caption: 'क्लिप' }))
    expect(a).toContain('twitter-tweet')
    expect(a).toContain('क्लिप')
  })
  it('renders a body photo with caption and credit', () => {
    const a = html({ type: 'upload', version: 3, relationTo: 'media', value: { id: 1, url: '/media/x.png', alt: 'सड़क', caption: 'बर्फ़बारी', credit: 'Sachet Today', width: 800, height: 600, mimeType: 'image/png' } })
    expect(a).toContain('<img')
    expect(a).toContain('alt="सड़क"')
    expect(a).toContain('बर्फ़बारी')
    expect(a).toContain('बर्फ़बारी (Sachet Today)')
  })
})
