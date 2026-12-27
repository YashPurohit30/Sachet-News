import Script from 'next/script'
import { INDEXING_ALLOWED } from '@/lib/site'

/**
 * Google's "Add to favorites" button (formerly Preferred Sources), next to the share button (Raghav 2026-12-27).
 * Google's own snippet: one async script + one <div google-favorites-btn>; Google draws the button and brings the reader
 * back to the story. Live site only (like the Analytics tag): it needs the real domain, and test / staging runs
 * make no calls to Google. The box keeps a fixed height so the page does not jump when the button appears.
 */
/** OFF for now (2026-12-27): Google answers "sachettoday.com can't be added at the moment" until it accepts the new site. Set to true to show it again. */
const SHOW = false

export function GoogleFavorite() {
  if (!SHOW || !INDEXING_ALLOWED) return null
  return (
    <>
      <div className="flex min-h-10 min-w-0 items-center" google-favorites-btn="" data-label="source" />
      <Script src="https://news.google.com/swg/js/v1/publisher.js" strategy="lazyOnload" />
    </>
  )
}
