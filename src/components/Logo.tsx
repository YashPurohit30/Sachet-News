// Wordmark, client's logo option 3: white SACHET (red triangle in the A) + red NEWS between red lines.
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`wm ${className}`} lang="en" aria-hidden="true">
      <span className="wm1">
        S
        <svg className="wa" viewBox="0 0 100 100" aria-hidden="true">
          <path d="M0 100 L38 0 H62 L100 100 H74 L66 76 H34 L26 100Z" />
          <path className="wi" d="M50 26 L60 58 H40Z" />
        </svg>
        CHET
      </span>
      <span className="wm2">
        <i />
        NEWS
        <i />
      </span>
    </span>
  )
}
