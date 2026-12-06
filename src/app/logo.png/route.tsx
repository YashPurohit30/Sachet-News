import { iconImage } from '@/lib/brand/marks'

// Publisher logo for NewsMediaOrganization schema (square, ≥112px).
export const dynamic = 'force-static'
export function GET() {
  return iconImage(512)
}
