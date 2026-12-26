'use client'
import React from 'react'
import { useFormFields } from '@payloadcms/ui'

import { bodyStats } from '../../lib/bodyText'
type Check = { ok: boolean; label: string; tip: string; limit?: string }

/**
 * Publive-style live SEO score in the article sidebar. Purely advisory – it never blocks saving.
 * Rules follow docs/22 + CLAUDE.md §14 (Google News / Discover guidelines).
 */
export default function SeoChecklist() {
  const f = useFormFields(([fields]) => ({
    type: fields.type?.value as string | undefined,
    title: (fields.title?.value as string) ?? '',
    summary: (fields.summary?.value as string) ?? '',
    metaTitle: (fields.metaTitle?.value as string) ?? '',
    metaDescription: (fields.metaDescription?.value as string) ?? '',
    hero: fields.heroImage?.value,
    body: fields.body?.value,
    liveCount: Number(fields.liveUpdates?.value ?? 0),
  }))
  const live = f.type === 'live'
  const words = bodyStats(f.body).words
  const effDesc = f.metaDescription || f.summary
  const metaLen = f.metaTitle.length

  // Each check measures exactly the number its label shows (the old Heading check used the Meta Title for the upper limit).
  // Every row always shows "count / limit" (Raghav 2026-12-26: show the limits of heading, meta title and description).
  const checks: Check[] = [
    { ok: f.title.length >= 25 && f.title.length <= 110, label: `Heading ${f.title.length}/110`, limit: '25–110 characters', tip: f.title.length > 110 ? 'Too long: shorten it.' : 'Too short: at least 25 characters.' },
    { ok: metaLen >= 1 && metaLen <= 60, label: `Meta Title ${metaLen}/60`, limit: 'up to 60 characters', tip: metaLen ? 'Too long: shorten it to 60.' : 'Write a Meta Title.' },
    { ok: effDesc.length >= 70 && effDesc.length <= 160, label: `${f.metaDescription ? 'Meta Description' : 'Description (Summary)'} ${effDesc.length}/160`, limit: '70–160 characters', tip: effDesc.length > 160 ? 'Too long: shorten it to 160.' : 'Too short: at least 70 characters (Meta Description, or the Summary is used).' },
    { ok: !!f.hero, label: 'Image added', tip: 'Required to publish.' },
    live
      ? { ok: f.liveCount >= 1, label: `Live updates (${f.liveCount})`, tip: 'Add at least one update.' }
      : { ok: words >= 150, label: `Story length (${words} words)`, tip: '150+ words.' },
  ]
  const passed = checks.filter((c) => c.ok).length
  const score = Math.round((passed / checks.length) * 100)
  const colour = score >= 80 ? '#1a7f37' : score >= 50 ? '#b26a00' : '#c8102e'

  return (
    <div className="sn-seo">
      <div className="sn-seo__head">
        <span>SEO score</span>
        <b style={{ color: colour }}>{score}</b>
      </div>
      <ul>
        {checks.map((c) => (
          <li key={c.label} title={c.tip} className={c.ok ? 'ok' : 'no'}>
            <span aria-hidden="true">{c.ok ? '✓' : '✗'}</span> {c.label}
            {c.limit && <small style={{ opacity: 0.75 }}>Limit: {c.limit}</small>}
            {!c.ok && <small>{c.tip}</small>}
          </li>
        ))}
      </ul>
    </div>
  )
}
