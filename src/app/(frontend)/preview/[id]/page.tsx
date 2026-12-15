import type { Metadata } from 'next'
import { headers } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArticleView } from '@/components/ArticleView'
import { getPayloadClient } from '@/lib/site'

// Staff-only preview of the latest saved draft. Never cached, never indexed.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } }

const note = 'sticky top-0 z-50 bg-[#c8102e] px-4 py-2 text-center text-sm font-bold text-white'

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) {
    return (
      <p className="mx-auto my-16 max-w-md text-center">
        Please <Link className="font-bold text-red underline" href="/admin/login">log in to the admin</Link> first, then open the preview again.
      </p>
    )
  }
  const a = await payload.findByID({ collection: 'articles', id, draft: true, depth: 2, user, overrideAccess: false }).catch(() => null)
  if (!a) notFound()
  if (typeof a.category !== 'object' || !a.category || typeof a.author !== 'object' || !a.author) {
    return <p className="mx-auto my-16 max-w-md text-center">To see the preview, first choose a Primary Category and an Author, then save.</p>
  }
  return (
    <>
      <div className={note}>PREVIEW: {a._status === 'published' ? 'this is the live version.' : 'saved draft, not live until you publish it.'}</div>
      <ArticleView a={a} preview />
    </>
  )
}
