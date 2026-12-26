'use client'
import { useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

/**
 * After Publish (stories, Breaking) or Save (tags) the editor goes back to the admin Home (Raghav 2026-12-26), but only
 * once the server has saved it: a refused publish (missing photo, SEO …) keeps the form open with its errors.
 * A click arms it (sessionStorage, so it also works when Payload opens the new document's own URL after a first save);
 * the jump happens when the saved document changes and passes `ok`. An arm older than a minute is ignored.
 */
const KEY = 'sn-go-home'
type Arm = { at: number; prev: string | null }
type Doc = Record<string, unknown> | undefined

export function armGoHome(prevUpdatedAt: unknown) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), prev: typeof prevUpdatedAt === 'string' ? prevUpdatedAt : null } satisfies Arm))
  } catch {
    /* private mode: no jump, nothing breaks */
  }
}

export function useGoHomeAfterSave(ok: (doc: NonNullable<Doc>) => boolean) {
  const { savedDocumentData } = useDocumentInfo()
  const router = useRouter()
  const doc = savedDocumentData as Doc
  useEffect(() => {
    let arm: Arm | null = null
    try {
      arm = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    } catch {
      arm = null
    }
    if (!arm || !doc) return
    if (Date.now() - arm.at > 60_000) return sessionStorage.removeItem(KEY)
    const updated = typeof doc.updatedAt === 'string' ? doc.updatedAt : null
    if (!updated || updated === arm.prev || !ok(doc)) return
    sessionStorage.removeItem(KEY)
    router.push('/admin')
  }, [doc, ok, router])
}
