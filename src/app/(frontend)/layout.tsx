import Link from 'next/link'
import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_Devanagari } from 'next/font/google'
import './styles.css'
import { JsonLd } from '@/components/JsonLd'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/header/Header'
import { BottomNav } from '@/components/header/BottomNav'
import { INDEXING_ALLOWED, SITE_NAME, SITE_NAME_HI, SITE_URL } from '@/lib/site'
import { getSettings } from '@/lib/content'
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
  const settings = await getSettings()
  const logo = mediaUrl(settings.organization?.logo)
  const ann = settings.announcement
  return (
    <html lang="hi" className={`${deva.variable} ${inter.variable}`}>
      <body>
        <JsonLd data={organizationLd(logo)} />
        <JsonLd data={websiteLd()} />
        <Header />
        {ann?.enabled && ann.text && (!ann.expiresAt || new Date(ann.expiresAt) > new Date()) && (
          <div className="bg-navy px-4 py-2 text-center text-sm font-semibold text-white" role="region" aria-label="सूचना">
            {ann.url ? <Link href={ann.url} className="underline-offset-2 hover:underline">{ann.text} →</Link> : ann.text}
          </div>
        )}
        <main className="wrap pb-2">{children}</main>
        <Footer />
        <BottomNav />
      </body>
    </html>
  )
}
