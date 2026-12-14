import type { Block } from 'payload'
import { youtubeId } from '../lib/youtube'

/** "Video" block inside the article body: paste a YouTube link. */
export const YouTubeBlock: Block = {
  slug: 'youtube',
  labels: { singular: 'YouTube Video', plural: 'YouTube Videos' },
  fields: [
    { name: 'url', type: 'text', required: true, label: 'YouTube link', validate: (v: string | null | undefined) => Boolean(youtubeId(v)) || 'Paste a YouTube video link' },
    { name: 'caption', type: 'text' },
  ],
}
