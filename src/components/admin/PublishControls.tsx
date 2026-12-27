'use client'
import React, { useCallback } from 'react'
import { FormSubmit, PublishButton, useAuth, useDocumentInfo, useForm } from '@payloadcms/ui'
import { armGoHome, useGoHomeAfterSave } from './goHome'
import { ScheduleButton } from './ScheduleButton'

/**
 * Admin / Editor: our Schedule button (ScheduleButton.tsx) and the normal Publish button. Writer: "Send for Approval" only.
 * After a successful Publish / Send for Approval the editor lands on the Articles list (a Breaking story: the Breaking News list), goHome.ts.
 */
export default function PublishControls() {
  const { user } = useAuth()
  const { submit } = useForm()
  const { hasPublishedDoc, savedDocumentData } = useDocumentInfo()
  const writer = (user as { role?: string } | null)?.role === 'reporter'
  const ok = useCallback((d: Record<string, unknown>) => (writer ? d.needsApproval === true : d._status === 'published'), [writer])
  const dest = useCallback((d: Record<string, unknown>) => (d.breaking === true ? '/admin/breaking-news' : '/admin/collections/articles'), [])
  useGoHomeAfterSave(ok, dest)
  const prev = (savedDocumentData as { updatedAt?: string } | undefined)?.updatedAt
  // Every article: "Publish" the first time, "Publish changes" once it is live. Only the main button arms the jump (not Schedule).
  if (!writer)
    return (
      <div style={{ display: 'contents' }} onClickCapture={(e) => { if ((e.target as HTMLElement).closest('#action-save')) armGoHome(prev) }}>
        <ScheduleButton />
        <PublishButton label={hasPublishedDoc ? 'Publish changes' : 'Publish'} />
      </div>
    )
  return (
    <FormSubmit
      buttonId="action-send-approval"
      type="button"
      size="medium"
      onClick={() => {
        armGoHome(prev)
        void submit({ overrides: { _status: 'published' } })
      }}
    >
      Send for Approval
    </FormSubmit>
  )
}
