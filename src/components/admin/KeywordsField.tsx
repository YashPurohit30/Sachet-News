'use client'
import React, { useEffect } from 'react'
import { TextField, useField } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'
import { KEYWORD_SEP, splitKeywords } from '../../lib/keywords'

/**
 * Meta Keywords: Payload's own chip field, plus one fix: a pasted (or typed) "a, b, c" line becomes separate chips.
 * Works for desktop paste and for phone keyboards that insert clipboard text without a paste event.
 */
export default function KeywordsField(props: TextFieldClientProps) {
  const path = props.path || 'newsKeywords'
  const { value, setValue } = useField<string[]>({ path })

  useEffect(() => {
    if (Array.isArray(value) && value.some((v) => KEYWORD_SEP.test(String(v)))) setValue(splitKeywords(value))
  }, [value, setValue])

  return <TextField {...props} />
}
