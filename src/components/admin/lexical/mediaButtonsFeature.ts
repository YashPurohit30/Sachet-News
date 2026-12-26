import { createServerFeature } from '@payloadcms/richtext-lexical'

/** Body editor: big "📷 Photo · 🎬 Video · ▶ YouTube" buttons in the toolbar (Raghav 2026-12-26: the + menu was hard to find). */
export const MediaButtonsFeature = createServerFeature({
  feature: { ClientFeature: '@/components/admin/lexical/MediaButtonsClient#MediaButtonsClient' },
  key: 'snMediaButtons',
})
