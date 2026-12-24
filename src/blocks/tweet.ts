import type { Block } from 'payload'
import { tweetRef } from '../lib/tweet'

/** "Tweet" block inside the article body: paste an X (Twitter) post link, the site shows the whole post. */
export const TweetBlock: Block = {
  slug: 'tweet',
  labels: { singular: 'Tweet (X post)', plural: 'Tweets (X posts)' },
  fields: [
    { name: 'url', type: 'text', required: true, label: 'X (Twitter) post link', validate: (v: string | null | undefined) => Boolean(tweetRef(v)) || 'Paste a post link like https://x.com/name/status/123…' },
  ],
}
