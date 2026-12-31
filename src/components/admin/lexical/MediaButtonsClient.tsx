'use client'
import React, { useEffect, useRef, useState } from 'react'
import { $createUploadNode, createClientFeature, INSERT_BLOCK_COMMAND, useLexicalListDrawer } from '@payloadcms/richtext-lexical/client'
import { useLexicalComposerContext } from '@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext'
import { $getNodeByKey, $getSelection, $isRangeSelection, $setSelection, COMMAND_PRIORITY_EDITOR, createCommand, type BaseSelection } from '@payloadcms/richtext-lexical/lexical'
import { $insertNodeToNearestRoot } from '@payloadcms/richtext-lexical/lexical/utils'

type Kind = 'image' | 'video'
/** Our own command: open the "Add photo / Add video" box, then put the uploaded or chosen file where the cursor is. */
const SN_INSERT_MEDIA = createCommand<Kind>('SN_INSERT_MEDIA')

const MAX_MB: Record<Kind, number> = { image: 20, video: 90 } // video: the server's upload limit (payload.config.ts)
const ACCEPT: Record<Kind, string> = { image: 'image/jpeg,image/png,image/webp,image/gif,image/avif', video: 'video/mp4,video/webm' }

/** Upload to the media library with a progress callback (fetch has no upload progress). */
function uploadMedia(file: File, alt: string, credit: string, onProgress: (pct: number) => void) {
  return new Promise<number>((resolve, reject) => {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('_payload', JSON.stringify({ alt, credit }))
    const x = new XMLHttpRequest()
    x.open('POST', '/api/media')
    x.withCredentials = true
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    x.onload = () => {
      let j: { doc?: { id: number }; errors?: { message?: string; data?: { errors?: { message?: string }[] } }[] } = {}
      try { j = JSON.parse(x.responseText) } catch { /* not JSON */ }
      if (x.status < 300 && j.doc) resolve(j.doc.id)
      else reject(new Error(j.errors?.[0]?.data?.errors?.[0]?.message || j.errors?.[0]?.message || (x.status === 413 ? 'The file is too big.' : `Upload failed (error ${x.status}). Try again.`)))
    }
    x.onerror = () => reject(new Error('Upload stopped: check the internet connection and try again.'))
    x.send(fd)
  })
}

/**
 * "Add video" / "Add photo" box (Raghav 2026-12-31: the library's "Create New" was not seen as the upload button, so no
 * video was ever uploaded). Upload is the first, big choice; picking an earlier upload from the library is the second.
 */
function AddMediaBox({ kind, onClose, onUploaded, onLibrary }: { kind: Kind; onClose: () => void; onUploaded: (id: number) => void; onLibrary: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [alt, setAlt] = useState('')
  const [credit, setCredit] = useState('Sachet Today')
  const [pct, setPct] = useState<number | null>(null)
  const [error, setError] = useState('')
  const word = kind === 'video' ? 'video' : 'photo'
  const busy = pct !== null
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [busy, onClose])
  const choose = (f: File | undefined) => {
    setError('')
    if (!f) return
    if (!ACCEPT[kind].split(',').includes(f.type)) return setError(kind === 'video' ? 'Use an MP4 or WebM video.' : 'Use a JPG, PNG, WebP, GIF or AVIF photo.')
    if (f.size > MAX_MB[kind] * 1024 * 1024) return setError(`This ${word} is ${(f.size / 1024 / 1024).toFixed(0)} MB. The limit is ${MAX_MB[kind]} MB.`)
    setFile(f)
    if (kind === 'video' && !alt) setAlt(f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 120))
  }
  const send = async () => {
    if (!file) return setError(`Choose the ${word} first.`)
    if (!alt.trim()) return setError(kind === 'video' ? 'Write in a few words what the video shows.' : 'Write in a few words what the photo shows (alt text).')
    if (!credit.trim()) return setError('Write the credit / source.')
    setError('')
    setPct(0)
    try {
      onUploaded(await uploadMedia(file, alt.trim(), credit.trim(), setPct))
    } catch (e) {
      setPct(null)
      setError((e as Error).message)
    }
  }
  return (
    <div className="sn-addmedia" role="dialog" aria-modal="true" aria-label={`Add ${word}`} onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="sn-addmedia__box">
        <div className="sn-addmedia__head">
          <h2>{kind === 'video' ? '🎬 Add video' : '📷 Add photo'}</h2>
          <button type="button" aria-label="Close" disabled={busy} onClick={onClose}>✕</button>
        </div>
        <label className={`sn-addmedia__pick${file ? ' sn-addmedia__pick--on' : ''}`}>
          <span className="sn-addmedia__big">⬆ Upload {word}</span>
          <span>{file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : kind === 'video' ? `From this computer or phone · MP4 or WebM, up to ${MAX_MB.video} MB` : 'From this computer or phone · JPG, PNG or WebP'}</span>
          <input type="file" accept={ACCEPT[kind]} disabled={busy} onChange={(e) => { choose(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {file && (
          <>
            <label htmlFor="sn-am-alt">{kind === 'video' ? 'What the video shows' : 'What the photo shows (alt text)'}</label>
            <input id="sn-am-alt" className="sn-addmedia__in" value={alt} disabled={busy} maxLength={200} onChange={(e) => setAlt(e.target.value)} />
            <label htmlFor="sn-am-credit">Credit / source</label>
            <input id="sn-am-credit" className="sn-addmedia__in" value={credit} disabled={busy} onChange={(e) => setCredit(e.target.value)} />
            {busy ? (
              <div className="sn-addmedia__bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Uploading">
                <i style={{ width: `${pct}%` }} />
                <span>{pct < 100 ? `Uploading… ${pct}%` : 'Saving…'} Keep this page open.</span>
              </div>
            ) : (
              <button type="button" className="sn-addmedia__go" onClick={send}>Upload and add to the story</button>
            )}
          </>
        )}
        {error && <p role="alert" className="sn-addmedia__err">{error}</p>}
        <div className="sn-addmedia__or"><span>or</span></div>
        <button type="button" className="sn-addmedia__lib" disabled={busy} onClick={onLibrary}>Choose an already uploaded {word}</button>
      </div>
    </div>
  )
}

function MediaDrawers() {
  const [editor] = useLexicalComposerContext()
  const [kind, setKind] = useState<Kind>('image')
  const [box, setBox] = useState(false)
  // where the cursor was when 📷 / 🎬 was tapped: the box takes the focus, the file still goes to that place
  const cursor = useRef<BaseSelection | null>(null)
  const $restoreCursor = () => {
    const c = cursor.current
    if ($isRangeSelection(c) && $getNodeByKey(c.anchor.key) && $getNodeByKey(c.focus.key)) $setSelection(c.clone())
  }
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
          cursor.current = $getSelection()?.clone() ?? null
          setBox(true)
          return true
        },
        COMMAND_PRIORITY_EDITOR,
      ),
    [editor],
  )
  const library = () => {
    setBox(false)
    // After this click is over (the drawer would take the same click as a click outside it), and inside the editor:
    // the drawer notes the cursor position when it opens.
    setTimeout(() => editor.update(() => { $restoreCursor(); if (kind === 'video') openVideos(); else openPhotos() }), 60)
  }
  const insert = (id: number | string, close: () => void) => {
    close()
    editor.update(() => {
      if (!$getSelection()) $restoreCursor()
      // same node Payload's own "Upload" item inserts (fields: none)
      $insertNodeToNearestRoot($createUploadNode({ data: { fields: null as never, relationTo: 'media', value: id } as never }))
    })
  }
  return (
    <>
      <photos.ListDrawer onSelect={({ doc }) => insert(doc.id as number, photos.closeListDrawer)} />
      <videos.ListDrawer onSelect={({ doc }) => insert(doc.id as number, videos.closeListDrawer)} />
      {box && <AddMediaBox kind={kind} onClose={() => setBox(false)} onLibrary={library} onUploaded={(id) => insert(id, () => setBox(false))} />}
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
