import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { pageMeta, pageSuffix } from '@/lib/seo'
import { StoryList } from '@/components/StoryList'
import { toCard, type Card } from '@/lib/content'
import { getPayloadClient } from '@/lib/site'

export const revalidate = 60
type Props = { searchParams: Promise<{ page?: string }> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  return pageMeta({
    title: 'Latest News in Hindi: ताज़ा ख़बरें' + pageSuffix(page),
    description: 'सचेत न्यूज़ की सबसे ताज़ा हिंदी ख़बरें – देश, दुनिया, राज्य, राजनीति, खेल और बिजनेस की हर नई अपडेट एक जगह।' + pageSuffix(page),
    canonical: page > 1 ? `/latest?page=${page}` : '/latest',
  })
}

export default async function LatestPage({ searchParams }: Props) {
  const page = Math.max(1, Number((await searchParams).page) || 1)
  const payload = await getPayloadClient()
  const list = await payload.find({ collection: 'articles', depth: 2, limit: 12, page, sort: '-publishedAt', where: { _status: { equals: 'published' } } })
  if (page > 1 && list.docs.length === 0) notFound()
  return <StoryList h1 title="ताज़ा ख़बरें" items={list.docs.map(toCard).filter((x): x is Card => !!x)} base="/latest" page={page} hasNext={list.hasNextPage} hasPrev={list.hasPrevPage} />
}
