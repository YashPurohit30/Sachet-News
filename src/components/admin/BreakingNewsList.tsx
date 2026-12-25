'use client'
import { useStepNav } from '@payloadcms/ui'
import Link from 'next/link'
import React, { useEffect } from 'react'

/**
 * Admin → Breaking News (Raghav 2026-12-26): only "Add new". The lists of stories in the red bar and "Add a published
 * story" were removed at his request; headline-only lines are on Admin → News Flash.
 */
export default function BreakingNewsList() {
  const { setStepNav } = useStepNav()
  useEffect(() => setStepNav([{ label: 'Breaking News' }]), [setStepNav])
  const btn: React.CSSProperties = { minHeight: 40, padding: '0 14px', borderRadius: 8, border: '1px solid var(--theme-elevation-200)', background: 'var(--theme-elevation-50)', color: 'var(--theme-text)', cursor: 'pointer', fontWeight: 600, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }
  return (
    <div style={{ maxWidth: 760 }}>
      <p style={{ opacity: 0.8 }}>Add new writes a full breaking story. When you publish it, it joins the red bar on the website. For a headline only (no story), use News Flash in the menu.</p>
      <div style={{ margin: '16px 0 8px' }}>
        <Link href="/admin/collections/articles/create?breaking=1" style={btn}>Add new</Link>
      </div>
    </div>
  )
}
