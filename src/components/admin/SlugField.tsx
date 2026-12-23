'use client'
import React, { useEffect, useState } from 'react'
import { slugify } from '../../lib/slugify'
import { FieldDescription, TextInput, useDocumentInfo, useField } from '@payloadcms/ui'

/** Typing helper: spaces become hyphens, capitals become small, anything else not allowed is dropped. Hindi is turned into English letters. */
const clean = (v: string) => {
  const t = /[\u0900-\u097F]/.test(v) ? slugify(v) : v
  return t.toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-{2,}/g, '-').replace(/^-+/, '')
}

/** URL field: typed by hand (never made from the Title); warns when the URL is already used. */
export default function SlugField({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path: path || 'slug' })
  const { id } = useDocumentInfo()
  // '' = free, 'live' = another story uses it, 'trash' = a story in Trash still holds it (the database blocks it on Publish)
  const [taken, setTaken] = useState<'' | 'live' | 'trash'>('')

  useEffect(() => {
    if (!value) return setTaken('')
    const t = setTimeout(async () => {
      // trash=true also finds stories in Trash: their URL stays reserved until they are deleted permanently
      const r = await fetch(`/api/articles?draft=true&trash=true&depth=0&limit=5&where[slug][equals]=${encodeURIComponent(value)}`, { credentials: 'include' }).catch(() => null)
      const j = await r?.json().catch(() => null)
      const others = ((j?.docs ?? []) as { id: number | string; deletedAt?: string | null }[]).filter((d) => String(d.id) !== String(id ?? ''))
      setTaken(others.some((d) => !d.deletedAt) ? 'live' : others.length ? 'trash' : '')
    }, 500)
    return () => clearTimeout(t)
  }, [value, id])

  return (
    <div className="field-type text" style={{ marginBottom: 'var(--base)' }} onBlur={() => value && /-$/.test(value) && setValue(value.replace(/-+$/, ''))}>
      <TextInput
        path={path || 'slug'}
        label="URL"
        required
        value={value ?? ''}
        showError={showError}
        onChange={(e: unknown) => {
          setValue(clean((e as React.ChangeEvent<HTMLInputElement>).target.value))
        }}
      />
      {showError && errorMessage && <p style={{ color: '#c8102e', fontSize: 13 }}>{errorMessage}</p>}
      {taken && (
        <p role="alert" style={{ color: '#c8102e', fontSize: 13, fontWeight: 700 }}>
          {taken === 'live' ? '⚠ This URL is already used by another story. Change it.' : '⚠ A story in Trash still uses this URL. Change it, or delete that story permanently from Trash first.'}
        </p>
      )}
      <FieldDescription path={path || 'slug'} description="Type the English URL yourself, e.g. gold price today falls. Spaces turn into hyphens by themselves. It is not made from the Title. Do not change it after publishing." />
    </div>
  )
}
