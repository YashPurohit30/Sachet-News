import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_Devanagari } from 'next/font/google'
import Link from 'next/link'
import './styles.css'
import { JsonLd } from '@/components/JsonLd'
import { INDEXING_ALLOWED, SITE_NAME, SITE_NAME_HI, SITE_URL, getPayloadClient } from '@/lib/site'
import { organizationLd, websiteLd, mediaUrl } from '@/lib/schema'

const deva = Noto_Sans_Devanagari({ subsets: ['devanagari', 'latin'], display: 'swap', variable: '--font-deva' })
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME_HI} – Hindi News, ताज़ा हिंदी ख़बरें, ब्रेकिंग न्यूज़`, template: `%s – ${SITE_NAME_HI}` },
  description: 'देश-दुनिया की ताज़ा हिंदी ख़बरें और ब्रेकिंग न्यूज़। सच के साथ, हर पल सचेत।',
  applicationName: SITE_NAME,
  alternates: { canonical: '/', types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'hi_IN' },
  twitter: { card: 'summary_large_image' },
  // Staging safety: nothing is indexed until ALLOW_INDEXING=true is set at launch.
  robots: INDEXING_ALLOWED ? { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } : { index: false, follow: false },
}
export const viewport: Viewport = { themeColor: '#1d4695', width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getPayloadClient()
  const [{ docs: cats }, settings] = await Promise.all([
    payload.find({ collection: 'categories', sort: 'order', limit: 50, depth: 0, pagination: false }),
    payload.findGlobal({ slug: 'site-settings', depth: 1 }),
  ])
  const logo = mediaUrl(settings.organization?.logo)
  return (
    <html lang="hi" className={`${deva.variable} ${inter.variable}`}>
      <body>
        <JsonLd data={organizationLd(logo)} />
        <JsonLd data={websiteLd()} />
        <header className="site-header">
          <Link href="/" className="logo" aria-label={`${SITE_NAME} होम`}>
            SACHET <span>NEWS</span>
          </Link>
          {/* Plain <a href> links so every category is crawlable */}
          <nav aria-label="सेक्शन">
            <Link href="/">होम</Link>
            {cats.map((c) => (
              <Link key={c.id} href={`/${c.slug}`}>{c.name}</Link>
            ))}
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <nav aria-label="Information">
            {['about-us', 'contact-us', 'editorial-policy', 'privacy-policy', 'terms-and-conditions', 'disclaimer', 'grievance-redressal', 'correction-policy'].map((s) => (
              <Link key={s} href={`/page/${s}`}>{s.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')}</Link>
            ))}
          </nav>
          <p>© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
        </footer>
      </body>
    </html>
  )
}
