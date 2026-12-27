import Link from 'next/link'
import React from 'react'
import type { Metadata, Viewport } from 'next'
import { Inter, Noto_Sans_Devanagari } from 'next/font/google'
import './styles.css'
import { JsonLd } from '@/components/JsonLd'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/header/Header'
import { BottomNav } from '@/components/header/BottomNav'
import { GOOGLE_TAG_ID, INDEXING_ALLOWED, SITE_NAME, SITE_NAME_HI, SITE_URL } from '@/lib/site'
import { DEFAULT_OG_IMAGE, robotsMeta, xHandle } from '@/lib/seo'
import { getSettings } from '@/lib/content'
import { organizationLd, websiteLd, mediaUrl } from '@/lib/schema'

const deva = Noto_Sans_Devanagari({ subsets: ['devanagari', 'latin'], display: 'swap', variable: '--font-deva' })
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME_HI} – Hindi News, ताज़ा हिंदी ख़बरें, ब्रेकिंग न्यूज़`, template: `%s – ${SITE_NAME_HI}` },
  description: 'देश-दुनिया की ताज़ा हिंदी ख़बरें और ब्रेकिंग न्यूज़। आपकी जागरूकता, देश की ताकत।',
  applicationName: SITE_NAME,
  // No canonical here on purpose: every page sets its own (a layout canonical would leak to 404/search pages).
  alternates: { types: { 'application/rss+xml': '/rss.xml' } },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'hi_IN', images: [DEFAULT_OG_IMAGE] },
  twitter: { card: 'summary_large_image', images: [DEFAULT_OG_IMAGE.url] },
  // Staging safety: nothing is indexed until ALLOW_INDEXING=true is set at launch (see lib/seo.ts).
  robots: robotsMeta(),
  formatDetection: { telephone: false },
}
export const viewport: Viewport = { themeColor: '#1d4695', width: 'device-width', initialScale: 1 }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  const logo = mediaUrl(settings.organization?.logo)
  const ann = settings.announcement
  const siteX = xHandle(settings.social?.x)
  return (
    // suppressHydrationWarning: the inline script below may set --fs on <html> before React loads
    <html lang="hi" className={`${deva.variable} ${inter.variable}`} suppressHydrationWarning>
      <head>
        {/* Google Analytics (Google tag), as Google gives it: right after <head>, async so it never blocks the page.
            Live site only (ALLOW_INDEXING=true); the admin has its own layout and never loads it. */}
        {INDEXING_ALLOWED && (
          <>
            <script async src={`https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_ID}`} />
            <script dangerouslySetInnerHTML={{ __html: "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());" }} />
          </>
        )}
        {/* Reader's A−/A+ text size applied before the first paint, so the story text never jumps (no layout shift / CLS) */}
        <script dangerouslySetInnerHTML={{ __html: "try{var v=parseFloat(localStorage.getItem('sn-fs2'));if(v>=0.85&&v<=1.4)document.documentElement.style.setProperty('--fs',String(v))}catch(e){}" }} />
        {/* Site-wide social tags from Site settings (a page's own twitter metadata would replace a layout-level twitter.site). */}
        {siteX && <meta name="twitter:site" content={siteX} />}
        {settings.facebookAppId && <meta property="fb:app_id" content={settings.facebookAppId} />}
      </head>
      <body>
        <JsonLd data={organizationLd(logo, Object.values(settings.social ?? {}).filter((v): v is string => typeof v === 'string' && /^https?:\/\//.test(v)))} />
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
