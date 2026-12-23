'use client'
import React from 'react'
import { useFormFields } from '@payloadcms/ui'
import { bodyStats } from '../../lib/bodyText'

/** Live word and character count under the story body (counts headings and lists too; advisory only). */
export default function BodyCount() {
  const body = useFormFields(([fields]) => fields.body?.value)
  const { words, chars, charsNoSpaces } = bodyStats(body)
  return (
    <p className="sn-bodycount" aria-live="off" style={{ margin: '6px 0 18px', display: 'flex', flexWrap: 'wrap', gap: '4px 18px', fontSize: 14, color: 'var(--theme-elevation-600)' }}>
      <span>Words: <b style={{ color: 'var(--theme-text)' }}>{words}</b></span>
      <span>Characters: <b style={{ color: 'var(--theme-text)' }}>{chars}</b></span>
      <span>Without spaces: <b style={{ color: 'var(--theme-text)' }}>{charsNoSpaces}</b></span>
    </p>
  )
}
