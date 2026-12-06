import type { Metadata } from 'next'
import Link from 'next/link'
import { robotsMeta } from '@/lib/seo'

// Real 404 status (never a soft 404), clear title, and useful links so readers and crawlers can continue.
export const metadata: Metadata = { title: 'पेज नहीं मिला (404)', description: 'यह पेज मौजूद नहीं है या हटा दिया गया है।', robots: robotsMeta(true) }

export default function NotFound() {
  return (
    <div className="mx-auto max-w-[560px] py-14 text-center">
      <p className="font-latin text-5xl font-extrabold text-red">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">यह पेज नहीं मिला</h1>
      <p className="mt-2 text-ink2">हो सकता है लिंक ग़लत हो या ख़बर हटा दी गई हो।</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="rounded-xl bg-red px-5 py-3 font-bold text-white">होम पेज</Link>
        <Link href="/latest" className="rounded-xl bg-chip px-5 py-3 font-bold">ताज़ा ख़बरें</Link>
        <Link href="/search" className="rounded-xl bg-chip px-5 py-3 font-bold">खोजें</Link>
      </div>
    </div>
  )
}
