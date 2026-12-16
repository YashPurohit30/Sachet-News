'use client'
import React from 'react'
import { FormSubmit, PublishButton, useAuth, useDocumentInfo, useForm } from '@payloadcms/ui'

/** Admin / Editor: the normal Publish button (with Schedule). Writer: "Send for Approval" only. */
export default function PublishControls() {
  const { user } = useAuth()
  const { submit } = useForm()
  const { hasPublishedDoc } = useDocumentInfo()
  // Every article: "Publish" the first time, "Publish changes" once it is live.
  if ((user as { role?: string } | null)?.role !== 'reporter') return <PublishButton label={hasPublishedDoc ? 'Publish changes' : 'Publish'} />
  return (
    <FormSubmit
      buttonId="action-send-approval"
      type="button"
      size="medium"
      onClick={() => void submit({ overrides: { _status: 'published' } })}
    >
      Send for Approval
    </FormSubmit>
  )
}
