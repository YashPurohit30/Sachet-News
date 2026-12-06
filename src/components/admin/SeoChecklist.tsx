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
const firstPara = (node: unknown) => {
  const r = (node as { root?: { children?: unknown[] } } | null)?.root
  return text(r?.children?.[0] ?? null)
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
    focus: ((fields.focusKeyphrase?.value as string) ?? '').trim().toLowerCase(),
    body: fields.body?.value,
    liveCount: Number(fields.liveUpdates?.value ?? 0),
    slug: (fields.slug?.value as string) ?? '',
    category: fields.category?.value,
    sources: Number(fields.sources?.value ?? 0),
  }))
  const live = f.type === 'live'
  const bodyText = text(f.body)
  const words = bodyText.split(/\s+/).filter(Boolean).length
  const effTitle = f.metaTitle || f.title
  const effDesc = f.metaDescription || f.summary
  const inText = (s: string) => !!f.focus && s.toLowerCase().includes(f.focus)

  const checks: Check[] = [
    { ok: f.title.length >= 25 && f.title.length <= 110, label: `Headline length (${f.title.length})`, tip: '25–110 characters. Precise, not clickbait.' },
    { ok: effTitle.length > 0 && effTitle.length <= 60, label: `Search title ≤ 60 (${effTitle.length})`, tip: 'Long headline? Fill “Meta Title” in the SEO tab.' },
    { ok: effDesc.length >= 70 && effDesc.length <= 160, label: `Description 70–160 (${effDesc.length})`, tip: 'Summary or Meta Description: who/what/where/when.' },
    { ok: !!f.hero, label: 'Main image added', tip: 'Required to publish. ≥1200px wide, own/licensed photo, alt + credit.' },
    { ok: !!f.category, label: 'Primary category set', tip: 'Decides the URL.' },
    { ok: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.slug) && f.slug.length <= 75, label: 'Clean English slug', tip: 'lowercase-english-words, ≤ 75 characters, never change after publishing.' },
    live
      ? { ok: f.liveCount >= 1, label: `Live updates (${f.liveCount})`, tip: 'Add at least one update before publishing.' }
      : { ok: words >= 150, label: `Story length (${words} words)`, tip: '150+ words of original reporting; thin copies rank poorly.' },
    { ok: !!f.focus, label: 'Focus keyphrase set', tip: 'SEO tab → the main phrase people search for.' },
    { ok: inText(f.title) || inText(effTitle), label: 'Keyphrase in headline', tip: 'Use the keyphrase (or its Hindi form) in the headline.' },
    { ok: inText(effDesc), label: 'Keyphrase in description', tip: 'Mention it in the summary / meta description.' },
    ...(live ? [] : [{ ok: inText(firstPara(f.body)), label: 'Keyphrase in first paragraph', tip: 'Key facts + keyphrase in paragraph 1.' }]),
    { ok: f.sources >= 1, label: 'Source linked', tip: 'Add an official source / document (trust, E-E-A-T).' },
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
