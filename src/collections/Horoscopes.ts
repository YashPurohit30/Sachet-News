import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin, publishedOrStaff } from '../access'
import { refreshAll } from '../lib/revalidate'

export const SIGNS: [string, string][] = [
  ['aries', 'मेष'], ['taurus', 'वृषभ'], ['gemini', 'मिथुन'], ['cancer', 'कर्क'], ['leo', 'सिंह'], ['virgo', 'कन्या'],
  ['libra', 'तुला'], ['scorpio', 'वृश्चिक'], ['sagittarius', 'धनु'], ['capricorn', 'मकर'], ['aquarius', 'कुंभ'], ['pisces', 'मीन'],
]

// One document per day with all 12 signs. Needs astrologer-written text (never copy from other sites).
export const Horoscopes: CollectionConfig = {
  slug: 'horoscopes',
  labels: { singular: 'राशिफल (Horoscope)', plural: 'राशिफल (Horoscopes)' },
  admin: { useAsTitle: 'date', group: 'Content Creation', hidden: editorNav },
  access: { read: publishedOrStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  versions: { drafts: true, maxPerDoc: 5 },
  fields: [
    { name: 'date', type: 'date', required: true, unique: true, index: true, admin: { date: { pickerAppearance: 'dayOnly' }, description: 'The day this horoscope is for' } },
    {
      name: 'signs',
      type: 'array',
      minRows: 12,
      maxRows: 12,
      admin: { description: 'Exactly 12 – one per sign' },
      fields: [
        { name: 'sign', type: 'select', required: true, options: SIGNS.map(([value, label]) => ({ value, label })) },
        { name: 'text', type: 'textarea', required: true },
      ],
    },
    { name: 'author', type: 'relationship', relationTo: 'authors', admin: { description: 'Who wrote it (credit the astrologer)' } },
  ],
}
