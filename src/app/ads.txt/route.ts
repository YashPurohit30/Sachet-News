import { getPayloadClient } from '@/lib/site'

export const revalidate = 300

// AdSense / Ad Manager authorised sellers. Admin pastes the lines in Site settings → ads.txt.
export async function GET() {
  const payload = await getPayloadClient()
  const s = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const body = (s.adsTxt ?? '').trim()
  return new Response(body ? body + '\n' : '# ads.txt – no ad partners configured yet\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
