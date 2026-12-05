import { getPayloadClient } from '@/lib/site'

const hits = new Map<string, number[]>() // best-effort in-memory rate limit (per server instance)
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000)
  if (recent.length >= 5) return Response.json({ ok: false, error: 'too_many' }, { status: 429 })
  hits.set(ip, [...recent, now])

  const body = (await req.json().catch(() => ({}))) as { email?: string; website?: string }
  if (body.website) return Response.json({ ok: true }) // honeypot: bots fill hidden field
  const email = String(body.email ?? '').trim().toLowerCase().slice(0, 200)
  if (!EMAIL.test(email)) return Response.json({ ok: false, error: 'invalid' }, { status: 400 })

  const payload = await getPayloadClient()
  const exists = await payload.count({ collection: 'subscribers', where: { email: { equals: email } }, overrideAccess: true })
  if (!exists.totalDocs) await payload.create({ collection: 'subscribers', data: { email, consent: true }, overrideAccess: true })
  return Response.json({ ok: true }) // same answer for new/existing → no email enumeration
}
