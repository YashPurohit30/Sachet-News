'use client'
import React from 'react'
import { useFormFields } from '@payloadcms/ui'

/** Plain text from Lexical JSON (form state). */
function text(node: unknown): string {
  const n = node as { root?: unknown; children?: unknown[]; text?: string } | null
  if (!n) return ''
  const r = (n.root ?? n) as { children?: unknown[]; text?: string }
  if (typeof r.text === 'string') return r.text
  return (r.children ?? []).map(text).join(' ')
}
type Check = { ok: boolean; label: string; tip: string }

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
  const bodyText = text(f.body)
  const words = bodyText.split(/\s+/).filter(Boolean).length
  const effDesc = f.metaDescription || f.summary
  const metaLen = f.metaTitle.length

  // Each check measures exactly the number its label shows (the old Heading check used the Meta Title for the upper limit).
  const checks: Check[] = [
    { ok: f.title.length >= 25 && f.title.length <= 110, label: `Heading length (${f.title.length})`, tip: '25–110 characters.' },
    { ok: metaLen >= 1 && metaLen <= 60, label: `Meta Title (${metaLen})`, tip: metaLen ? 'Up to 60 characters: shorten it.' : 'Write a Meta Title (up to 60 characters).' },
    { ok: effDesc.length >= 70 && effDesc.length <= 160, label: `Description 70–160 (${effDesc.length})`, tip: 'Summary or Meta Description.' },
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
            {!c.ok && <small>{c.tip}</small>}
          </li>
        ))}
      </ul>
    </div>
  )
}
