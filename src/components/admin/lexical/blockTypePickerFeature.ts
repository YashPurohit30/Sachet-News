import { createServerFeature } from '@payloadcms/richtext-lexical'

/** Body editor: "Text · H2 · H3 · H4" bar above the line being edited (needs HeadingFeature with h2–h4). */
export const BlockTypePickerFeature = createServerFeature({
  feature: { ClientFeature: '@/components/admin/lexical/BlockTypePickerClient#BlockTypePickerClient' },
  key: 'blockTypePicker',
})
