'use client'
import { useFormFields, useStepNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** Breaking stories show "Breaking News" at the top instead of "Articles / title". */
export default function BreakingCrumb() {
  const breaking = useFormFields(([f]) => f.breaking?.value as boolean | undefined)
  const { setStepNav } = useStepNav()
  useEffect(() => {
    if (!breaking) return
    const t = setTimeout(() => setStepNav([{ label: 'Breaking News', url: '/admin/breaking-news' }]), 300) // after Payload sets its own
    return () => clearTimeout(t)
  }, [breaking, setStepNav])
  return null
}
