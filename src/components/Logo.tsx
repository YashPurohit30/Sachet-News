// Wordmark, client's logo option 3: white SACHET (red triangle in the A) + red NEWS between red lines.
// The "A" is the real Inter ExtraBold glyph (same height, weight and spacing as the other letters);
// AFill paints its triangular counter red. Shared by the site and the admin login logo.
export function AFill({ className = 'wa' }: { className?: string }) {
  // viewBox = the A's advance width × cap height in Inter units (1000/em); the svg sits on the baseline
  // right over the glyph (negative margin), and the triangle covers the counter above the crossbar.
  return (
    <svg className={className} viewBox="0 0 769.5 727" aria-hidden="true">
      <path d="M379 150 L468 446 H292Z" />
    </svg>
  )
}

/** The wordmark is text + SVG, not an image file: role="img" with the brand name, so screen readers and SEO audit
 *  tools find a logo called "Sachet News" (the organisation schema points to /logo.png as the logo file). */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`wm ${className}`} lang="en" role="img" aria-label="Sachet News (सचेत न्यूज़)">
      <span className="wm1">
        SA
        <AFill />
        CHET
      </span>
      <span className="wm2">
        <i />
        <b className="wm-news">NEWS</b>
        <i />
      </span>
    </span>
  )
}
