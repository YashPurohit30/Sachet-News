'use client'
import { useFormFields, useStepNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** Tags: breadcrumb reads "Tags / New tag" (or the tag name) instead of "Untitled". */
export default function TagCrumb() {
  const name = useFormFields(([f]) => f.name?.value as string | undefined)
  const { setStepNav } = useStepNav()
  useEffect(() => {
    const t = setTimeout(() => setStepNav([{ label: 'Tags', url: '/admin/collections/tags' }, { label: name?.trim() || 'New tag' }]), 300) // after Payload sets its own
    return () => clearTimeout(t)
  }, [name, setStepNav])
  return null
}
