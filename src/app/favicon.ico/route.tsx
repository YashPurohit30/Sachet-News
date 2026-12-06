import { iconImage } from '@/lib/brand/marks'

// Browsers and crawlers request /favicon.ico directly; a PNG body is accepted by all modern browsers.
export const dynamic = 'force-static'
export function GET() {
  return iconImage(48)
}
