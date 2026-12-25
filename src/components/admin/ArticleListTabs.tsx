'use client'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import React from 'react'
import PublishAllButton from './PublishAllButton'

/** Articles list: Published (default), Drafts and Scheduled as separate views, plus "Publish all drafts" (Admin / Editor). Trash is Payload's own "Trash" tab above. */
export default function ArticleListTabs() {
  const sp = useSearchParams()
  if (sp.get('trash') === 'true') return null
  const drafts = sp.get('status') === 'draft'
  const scheduled = sp.get('status') === 'scheduled'
  const tab = (on: boolean): React.CSSProperties => ({ minHeight: 40, padding: '0 16px', display: 'inline-flex', alignItems: 'center', borderRadius: 999, fontWeight: 700, textDecoration: 'none', border: '1px solid var(--theme-elevation-200)', background: on ? 'var(--theme-text)' : 'transparent', color: on ? 'var(--theme-bg)' : 'var(--theme-text)' })
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '0 0 12px' }}>
      <Link href="/admin/collections/articles" style={tab(!drafts && !scheduled)}>Published</Link>
      <Link href="/admin/collections/articles?status=draft" style={tab(drafts)}>Drafts</Link>
      <Link href="/admin/collections/articles?status=scheduled" style={tab(scheduled)}>Scheduled</Link>
      <PublishAllButton />
    </div>
  )
}
