'use client'
import React, { useEffect } from 'react'
import { TextField, useField } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'
import { KEYWORD_SEP, splitKeywords } from '../../lib/keywords'

/**
 * Meta Keywords: Payload's own chip field, plus two fixes:
 *  1. a pasted (or typed) "a, b, c" line becomes separate chips (desktop paste and phone keyboards alike);
 *  2. text still in the box when the editor leaves it (clicks elsewhere, taps Save, closes the phone keyboard) is kept
 *     as chips. Payload's chip box only keeps text on Enter and silently dropped the rest – keywords were never saved.
 */
export default function KeywordsField(props: TextFieldClientProps) {
  const path = props.path || 'newsKeywords'
  const { value, setValue } = useField<string[]>({ path })

  useEffect(() => {
    if (Array.isArray(value) && value.some((v) => KEYWORD_SEP.test(String(v)))) setValue(splitKeywords(value))
  }, [value, setValue])

  // Capture phase: runs before the chip box clears its text on blur.
  const keepTyped = (e: React.FocusEvent<HTMLDivElement>) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement)) return
    const typed = el.value.trim()
    if (typed) setValue(splitKeywords([...(Array.isArray(value) ? value : []), typed]))
  }

  return (
    <div onBlurCapture={keepTyped}>
      <TextField {...props} />
    </div>
  )
}
