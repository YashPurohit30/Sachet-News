// Login / create-account page logo for the Payload admin: the site wordmark on a navy plate,
// so it reads the same in the admin's light and dark themes. Styles: (payload)/custom.scss (.sn-logo).
// Inter is loaded here because the admin doesn't load the site's fonts; the SVG "A" is sized for Inter.
import { Inter } from 'next/font/google'

const inter = Inter({ subsets: ['latin'], weight: ['800', '900'], display: 'swap' })

export default function AdminLogo() {
  return (
    <span className={`sn-logo ${inter.className}`} lang="en" role="img" aria-label="Sachet News">
      <span className="sn-logo__top" aria-hidden="true">
        S
        <svg viewBox="0 0 100 100">
          <path d="M0 100 L38 0 H62 L100 100 H74 L66 76 H34 L26 100Z" />
          <path className="sn-logo__tri" d="M50 26 L60 58 H40Z" />
        </svg>
        CHET
      </span>
      <span className="sn-logo__news" aria-hidden="true">
        <i />
        NEWS
        <i />
      </span>
    </span>
  )
}
