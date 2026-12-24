'use client'
import React, { useEffect, useRef } from 'react'

type Twttr = { widgets?: { load: (el?: Element) => void } }
let loading: Promise<void> | null = null
function loadWidgets() {
  if (!loading) {
    loading = new Promise<void>((resolve) => {
      const s = document.createElement('script')
      s.src = 'https://platform.twitter.com/widgets.js'
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => { loading = null; resolve() } // blocked: the plain link below stays
      document.head.appendChild(s)
    })
  }
  return loading
}

/** The whole post (text, photos, video) from X. Until it loads, or if X is blocked, readers see a plain link. */
export function TweetEmbed({ url }: { url: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let off = false
    loadWidgets().then(() => { if (!off && box.current) (window as unknown as { twttr?: Twttr }).twttr?.widgets?.load(box.current) })
    return () => { off = true }
  }, [url])
  return (
    <div ref={box} className="tweet-embed my-5 flex justify-center">
      <blockquote className="twitter-tweet" data-dnt="true" data-lang="hi" data-conversation="none">
        <a href={url} target="_blank" rel="noopener noreferrer">X पर यह पोस्ट देखें</a>
      </blockquote>
    </div>
  )
}
