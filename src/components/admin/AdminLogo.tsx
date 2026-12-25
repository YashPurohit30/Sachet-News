// Login / create-account page logo for the Payload admin: the site wordmark on a navy plate,
// so it reads the same in the admin's light and dark themes. Styles: (payload)/custom.scss (.sn-logo).
// Inter is loaded here because the admin doesn't load the site's fonts; the red A-counter is sized for Inter.
import { Inter } from 'next/font/google'
import { AFill } from '../Logo'

const inter = Inter({ subsets: ['latin'], weight: ['800', '900'], display: 'swap' })

export default function AdminLogo() {
  return (
    <span className={`sn-logo ${inter.className}`} lang="en" role="img" aria-label="Sachet Today">
      <span className="sn-logo__top" aria-hidden="true">
        SA
        <AFill className="sn-logo__a" />
        CHET
      </span>
      <span className="sn-logo__news" aria-hidden="true">
        <i />
        <b>TODAY</b>
        <i />
      </span>
    </span>
  )
}
