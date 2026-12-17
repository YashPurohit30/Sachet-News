'use client'
import React, { useEffect, useState } from 'react'
import { FieldDescription, TextInput, useDocumentInfo, useField } from '@payloadcms/ui'

/** URL field: typed by hand (never made from the Title); warns when the URL is already used. */
export default function SlugField({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path: path || 'slug' })
  const { id } = useDocumentInfo()
  const [taken, setTaken] = useState(false)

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
          setValue((e as React.ChangeEvent<HTMLInputElement>).target.value)
        }}
      />
      {showError && errorMessage && <p style={{ color: '#c8102e', fontSize: 13 }}>{errorMessage}</p>}
      {taken && <p role="alert" style={{ color: '#c8102e', fontSize: 13, fontWeight: 700 }}>⚠ This URL is already used by another story. Change it.</p>}
      <FieldDescription path={path || 'slug'} description="Type the English URL yourself (lowercase, hyphens), e.g. gold-price-today-falls. It is not made from the Title. Do not change it after publishing." />
    </div>
  )
}
