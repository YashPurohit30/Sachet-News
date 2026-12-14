import { RichText } from '@payloadcms/richtext-lexical/react'
import React from 'react'
import { youtubeId } from '@/lib/youtube'

/** Article rich text, including embedded YouTube videos. */
export function ArticleBody({ data }: { data: unknown }) {
  return (
    <RichText
      data={data as never}
      converters={({ defaultConverters }) => ({
        ...defaultConverters,
        blocks: {
          youtube: ({ node }: { node: { fields: { url?: string; caption?: string } } }) => {
            const id = youtubeId(node.fields.url)
            if (!id) return null
            return (
              <figure className="my-5">
                <div className="relative aspect-video overflow-hidden rounded-[14px] bg-black">
                  <iframe src={`https://www.youtube-nocookie.com/embed/${id}`} title={node.fields.caption || 'वीडियो'} loading="lazy" allowFullScreen className="absolute inset-0 size-full border-0" referrerPolicy="strict-origin-when-cross-origin" />
                </div>
                {node.fields.caption && <figcaption className="mt-1.5 text-[13px] text-ink3">{node.fields.caption}</figcaption>}
              </figure>
            )
          },
        },
      })}
    />
  )
}
