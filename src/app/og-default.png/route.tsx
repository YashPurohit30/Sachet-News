import { ogImage } from '@/lib/brand/marks'

export const dynamic = 'force-static'
export function GET() {
  return ogImage()
}
