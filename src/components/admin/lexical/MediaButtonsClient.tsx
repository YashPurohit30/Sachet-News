'use client'
import React, { useEffect, useState } from 'react'
import { $createUploadNode, createClientFeature, INSERT_BLOCK_COMMAND, useLexicalListDrawer } from '@payloadcms/richtext-lexical/client'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { COMMAND_PRIORITY_EDITOR, createCommand } from '@payloadcms/richtext-lexical/lexical'
import { $insertNodeToNearestRoot } from '@payloadcms/richtext-lexical/lexical/utils'

type Kind = 'image' | 'video'
/** Our own command: open the media library for photos or for videos, then put the chosen file where the cursor is. */
const SN_INSERT_MEDIA = createCommand<Kind>('SN_INSERT_MEDIA')

function MediaDrawers() {
  const [editor] = useLexicalComposerContext()
  const [kind, setKind] = useState<Kind>('image')
  const photos = useLexicalListDrawer({ collectionSlugs: ['media'], uploads: true, filterOptions: { media: { mimeType: { contains: 'image' } } } })
  const videos = useLexicalListDrawer({ collectionSlugs: ['media'], uploads: true, filterOptions: { media: { mimeType: { contains: 'video' } } } })
  const { openListDrawer: openPhotos } = photos
  const { openListDrawer: openVideos } = videos
  useEffect(
    () =>
      editor.registerCommand(
        SN_INSERT_MEDIA,
        (k) => {
          setKind(k)
          if (k === 'video') openVideos()
          else openPhotos()
          return true
        },
        COMMAND_PRIORITY_EDITOR,
      ),
    [editor, openPhotos, openVideos],
  )
  const insert = (id: number | string, close: () => void) => {
    close()
    editor.update(() => {
      // same node Payload's own "Upload" item inserts (fields: none)
      $insertNodeToNearestRoot($createUploadNode({ data: { fields: null as never, relationTo: 'media', value: id } as never }))
    })
  }
  return (
    <>
      <photos.ListDrawer onSelect={({ doc }) => insert(doc.id as number, photos.closeListDrawer)} />
      <videos.ListDrawer onSelect={({ doc }) => insert(doc.id as number, videos.closeListDrawer)} />
      <span hidden data-sn-media-kind={kind} />
    </>
  )
}

const label = (icon: string, text: string) => {
  const L = () => (
    <span className="sn-mediabtn">
      <span aria-hidden="true">{icon}</span> {text}
    </span>
  )
  L.displayName = `MediaButton(${text})`
  return L
}

export const MediaButtonsClient = createClientFeature({
  plugins: [{ Component: MediaDrawers, position: 'normal' }],
  toolbarFixed: {
    groups: [
      {
        type: 'buttons',
        key: 'snMedia',
        order: 1,
        items: [
          { key: 'snPhoto', label: 'Photo', ChildComponent: label('📷', 'Photo'), onSelect: ({ editor }) => editor.dispatchCommand(SN_INSERT_MEDIA, 'image') },
          { key: 'snVideo', label: 'Video', ChildComponent: label('🎬', 'Video'), onSelect: ({ editor }) => editor.dispatchCommand(SN_INSERT_MEDIA, 'video') },
          { key: 'snYouTube', label: 'YouTube', ChildComponent: label('▶', 'YouTube'), onSelect: ({ editor }) => editor.dispatchCommand(INSERT_BLOCK_COMMAND, { blockType: 'youtube' } as never) },
        ],
      },
    ],
  },
})
