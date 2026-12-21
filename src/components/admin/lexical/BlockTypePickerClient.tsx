'use client'
import { createClientFeature } from '@payloadcms/richtext-lexical/client'
import { BlockTypePickerPlugin } from './BlockTypePicker'

export const BlockTypePickerClient = createClientFeature({
  plugins: [{ Component: BlockTypePickerPlugin, position: 'floatingAnchorElem' }],
})
