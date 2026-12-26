import { RichText } from '@payloadcms/richtext-lexical/react'
import { captionText } from '@/lib/caption'
import React from 'react'
import { youtubeId } from '@/lib/youtube'
import { tweetRef } from '@/lib/tweet'
import { TweetEmbed } from './TweetEmbed'

type N = { type?: string; text?: string; fields?: { url?: string }; children?: N[] }

/** A paragraph that holds nothing but one link (or a bare pasted address) returns that address. */
function loneUrl(node: N): string | null {
  const kids = (node.children ?? []).filter((c) => !(c.type === 'text' && !c.text?.trim()))
  if (kids.length !== 1) return null
  const k = kids[0]
  if (k.type === 'link' || k.type === 'autolink') return k.fields?.url ?? null
  if (k.type === 'text') return k.text?.trim() ?? null
  return null
}

function YouTube({ id, caption }: { id: string; caption?: string }) {
  return (
    <figure className="my-5">
      <div className="relative aspect-video overflow-hidden rounded-[14px] bg-black">
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={caption || 'वीडियो'} loading="lazy" allowFullScreen className="absolute inset-0 size-full border-0" referrerPolicy="strict-origin-when-cross-origin" />
      </div>
      {caption && <figcaption className="mt-1.5 text-[13px] text-ink3">{caption}</figcaption>}
    </figure>
  )
}

type Media = { url?: string; alt?: string; caption?: string; credit?: string; width?: number; height?: number; mimeType?: string; filename?: string }

/** Article rich text, including photos, embedded YouTube videos and X (Twitter) posts.
 *  A YouTube or X link that sits alone in a paragraph is shown as the video / post itself. */
export function ArticleBody({ data }: { data: unknown }) {
  return (
    <RichText
      data={data as never}
      converters={({ defaultConverters }) => ({
        ...defaultConverters,
        paragraph: (({ node, nodesToJSX }: { node: N; nodesToJSX: (a: { nodes: never }) => React.ReactNode[] }) => {
          const url = loneUrl(node)
          const t = tweetRef(url)
          if (t) return <TweetEmbed url={t.url} />
          const y = youtubeId(url)
          if (y) return <YouTube id={y} />
          const children = nodesToJSX({ nodes: node.children as never })
          return children?.length ? <p>{children}</p> : <p><br /></p>
        }) as never,
        upload: (({ node }: { node: { value?: Media | string | number; fields?: { alt?: string } } }) => {
          const m = node.value
          if (!m || typeof m !== 'object' || !m.url) return null
          if (m.mimeType?.startsWith('video'))
            // a video uploaded into the story (🎬 Video button in the editor): plays here, loads only when tapped
            return (
              <figure className="my-5">
                <video src={m.url} controls playsInline preload="metadata" className="h-auto w-full rounded-[14px] bg-black" aria-label={node.fields?.alt || m.alt || 'वीडियो'} />
                {(m.caption || m.credit) && <figcaption className="mt-1.5 text-[13px] text-ink3">{captionText(m.caption, m.credit)}</figcaption>}
              </figure>
            )
          if (!m.mimeType?.startsWith('image')) return <a href={m.url} rel="noopener noreferrer">{m.filename}</a>
          return (
            <figure className="my-5">
              {/* eslint-disable-next-line @next/next/no-img-element -- photos come from the media library (Cloudinary) at their own size */}
              <img src={m.url} alt={node.fields?.alt || m.alt || ''} width={m.width} height={m.height} loading="lazy" className="h-auto w-full rounded-[14px]" />
              {(m.caption || m.credit) && <figcaption className="mt-1.5 text-[13px] text-ink3">{captionText(m.caption, m.credit)}</figcaption>}
            </figure>
          )
        }) as never,
        blocks: {
          youtube: ({ node }: { node: { fields: { url?: string; caption?: string } } }) => {
            const id = youtubeId(node.fields.url)
            return id ? <YouTube id={id} caption={node.fields.caption} /> : null
          },
          tweet: ({ node }: { node: { fields: { url?: string } } }) => {
            const t = tweetRef(node.fields.url)
            return t ? <TweetEmbed url={t.url} /> : null
          },
        },
      })}
    />
  )
}
