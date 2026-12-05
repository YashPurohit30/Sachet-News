import type { Metadata } from 'next'
import { StoryList } from '@/components/StoryList'
import { toCard, type Card } from '@/lib/content'
import { getPayloadClient } from '@/lib/site'

export const revalidate = 60
export const metadata: Metadata = { title: 'Live Updates in Hindi: लाइव अपडेट', description: 'पल-पल की लाइव अपडेट।', alternates: { canonical: '/live' } }

export default async function LivePage() {
  const payload = await getPayloadClient()
  const list = await payload.find({ collection: 'articles', depth: 2, limit: 30, sort: '-publishedAt', where: { _status: { equals: 'published' }, type: { equals: 'live' } } })
  return <StoryList title={<><i className="ldot" />LIVE अपडेट</>} items={list.docs.map(toCard).filter((x): x is Card => !!x)} base="/live" />
}
