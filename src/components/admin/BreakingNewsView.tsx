import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter } from '@payloadcms/ui'
import BreakingNewsList from './BreakingNewsList'

/** Admin → Breaking News: "Add new" writes a full breaking story (headline-only lines are on Admin → News Flash). */
export default async function BreakingNewsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, visibleEntities, locale } = initPageResult
  const role = (req.user as { role?: string } | null)?.role
  const allowed = role === 'admin' || role === 'editor'
  return (
    <DefaultTemplate i18n={req.i18n} locale={locale} params={params} payload={req.payload} permissions={permissions} searchParams={searchParams} user={req.user || undefined} visibleEntities={visibleEntities}>
      <Gutter>
        <h1>Breaking News</h1>
        {allowed ? <BreakingNewsList /> : <p>Only Admin and Editor can use this screen.</p>}
      </Gutter>
    </DefaultTemplate>
  )
}
