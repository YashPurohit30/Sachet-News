'use client'
import React from 'react'
import { SaveButton, useDocumentInfo } from '@payloadcms/ui'
import { armGoHome, useGoHomeAfterSave } from './goHome'

const always = () => true

/** Save button for Tags: after a successful save the editor lands on the admin Home (Raghav 2026-12-26). */
export default function SaveAndGoHome() {
  const { savedDocumentData } = useDocumentInfo()
  useGoHomeAfterSave(always)
  const prev = (savedDocumentData as { updatedAt?: string } | undefined)?.updatedAt
  return (
    <div style={{ display: 'contents' }} onClickCapture={(e) => { if ((e.target as HTMLElement).closest('button')) armGoHome(prev) }}>
      <SaveButton />
    </div>
  )
}
