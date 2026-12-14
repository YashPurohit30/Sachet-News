'use client'
import React, { useEffect, useRef, useState } from 'react'
import { FieldDescription, TextInput, useDocumentInfo, useField, useFormFields } from '@payloadcms/ui'
import { slugify } from '../../lib/slugify'

/** URL field: fills itself from the Title on a new story (editable), and warns when the URL is already used. */
export default function SlugField({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path: path || 'slug' })
  const title = useFormFields(([f]) => f.title?.value as string | undefined)
  const { id } = useDocumentInfo()
  const manual = useRef(false)
  const [taken, setTaken] = useState(false)

  useEffect(() => {
    if (id || manual.current) return // never change the URL of a saved story by itself
    setValue(slugify(title ?? ''))
  }, [title, id, setValue])

  useEffect(() => {
    if (!value) return setTaken(false)
    const t = setTimeout(async () => {
      const r = await fetch(`/api/articles?draft=true&depth=0&limit=2&where[slug][equals]=${encodeURIComponent(value)}`, { credentials: 'include' }).catch(() => null)
      const j = await r?.json().catch(() => null)
      setTaken(Boolean(j?.docs?.some((d: { id: number | string }) => String(d.id) !== String(id ?? ''))))
    }, 500)
    return () => clearTimeout(t)
  }, [value, id])

  return (
    <div className="field-type text" style={{ marginBottom: 'var(--base)' }}>
      <TextInput
        path={path || 'slug'}
        label="URL"
        required
        value={value ?? ''}
        showError={showError}
        onChange={(e: unknown) => {
          manual.current = true
          setValue((e as React.ChangeEvent<HTMLInputElement>).target.value)
        }}
      />
      {showError && errorMessage && <p style={{ color: '#c8102e', fontSize: 13 }}>{errorMessage}</p>}
      {taken && <p role="alert" style={{ color: '#c8102e', fontSize: 13, fontWeight: 700 }}>⚠ This URL is already used by another story. Change it.</p>}
      <FieldDescription path={path || 'slug'} description="Made from the Title. You can edit it before publishing; do not change it afterwards." />
    </div>
  )
}
