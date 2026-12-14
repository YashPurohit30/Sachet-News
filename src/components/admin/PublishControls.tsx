'use client'
import React from 'react'
import { FormSubmit, PublishButton, useAuth, useForm } from '@payloadcms/ui'

/** Admin / Editor: the normal Publish button (with Schedule). Writer: "Send for Approval" only. */
export default function PublishControls() {
  const { user } = useAuth()
  const { submit } = useForm()
  if ((user as { role?: string } | null)?.role !== 'reporter') return <PublishButton />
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
