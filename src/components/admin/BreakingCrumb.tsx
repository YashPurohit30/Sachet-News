'use client'
import { useFormFields, useStepNav } from '@payloadcms/ui'
import { useEffect } from 'react'

/** New (not yet published) Breaking stories show "Breaking News" at the top instead of "Articles / title". */
export default function BreakingCrumb() {
  const breaking = useFormFields(([f]) => !!f.breaking?.value && !f.publishedAt?.value)
  const { setStepNav } = useStepNav()
  useEffect(() => {
    // lets the stylesheet hide the big title / tabs / status line on Breaking stories only
    if (breaking) document.documentElement.dataset.snBreaking = '1'
    else delete document.documentElement.dataset.snBreaking
    return () => {
      delete document.documentElement.dataset.snBreaking
    }
  }, [breaking])
  useEffect(() => {
    if (!breaking) return
    const t = setTimeout(() => setStepNav([{ label: 'Breaking News', url: '/admin/breaking-news' }]), 300) // after Payload sets its own
    return () => clearTimeout(t)
  }, [breaking, setStepNav])
  return null
}
