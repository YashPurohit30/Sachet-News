import Link from 'next/link'
import { getSettings } from '@/lib/content'
import { Logo } from './Logo'
import { Social } from './Social'

const INFO: [string, string][] = [
  ['about-us', 'About Us'], ['contact-us', 'Contact Us'], ['editorial-policy', 'Editorial Policy'], ['privacy-policy', 'Privacy Policy'],
  ['terms-and-conditions', 'Terms & Conditions'], ['disclaimer', 'Disclaimer'], ['grievance-redressal', 'Grievance Redressal'], ['correction-policy', 'Correction Policy'],
]

export async function Footer() {
  const s = await getSettings()
  return (
    <footer className="mt-[30px] bg-navy py-[22px] pb-[26px] text-sm text-[#dbe3f5]">
      <div className="wrap">
        <Link href="/" className="inline-block text-white"><span className="sr-only">Sachet News – होम</span><Logo /></Link>
        <p className="mt-1.5 text-[13px] text-[#9fb0d6]">{s.tagline || 'आपका जागरुकता, देश की ताकत'}</p>
        <Social links={s.social as Record<string, string | null>} onDark />
        <nav aria-label="Information" lang="en" className="my-3 flex flex-wrap gap-x-[18px] gap-y-2.5">
          {INFO.map(([slug, label]) => <Link key={slug} href={`/page/${slug}`} className="hover:text-white hover:underline">{label}</Link>)}
        </nav>
        <small lang="en" className="text-[13px] text-[#9fb0d6]">© {new Date().getFullYear()} {s.siteName || 'Sachet News'}. All rights reserved.</small>
      </div>
    </footer>
  )
}
