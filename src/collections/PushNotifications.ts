import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin, isStaff } from '../access'

/**
 * Push notifications (OneSignal). Editor/Admin write a title + message (+ optional story), tick "Send now" and Save.
 * Needs ONESIGNAL_APP_ID + ONESIGNAL_API_KEY in the environment; without them the entry is saved as "Not configured"
 * and nothing is sent. Each entry is sent at most once.
 */
export const PushNotifications: CollectionConfig = {
  slug: 'push-notifications',
  labels: { singular: 'Push Notification', plural: 'Push Notifications' },
  admin: { useAsTitle: 'title', group: 'Content Creation', defaultColumns: ['title', 'article', 'status', 'sentAt', 'result'], hidden: ({ user }) => user?.role === 'reporter' },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  fields: [
    { name: 'title', type: 'text', required: true, maxLength: 60, label: 'Title (short)' },
    { name: 'message', type: 'textarea', required: true, maxLength: 140, label: 'Message' },
    { name: 'article', type: 'relationship', relationTo: 'articles', label: 'Open this story (optional)', admin: { description: 'Tap on the notification opens this story. Empty = home page.' } },
    { name: 'sendNow', type: 'checkbox', defaultValue: false, label: 'Send now (on Save)', admin: { condition: (_, s) => s?.status !== 'sent' } },
    { name: 'status', type: 'select', defaultValue: 'draft', options: [{ label: 'Draft', value: 'draft' }, { label: 'Sent', value: 'sent' }, { label: 'Not configured (keys missing)', value: 'not-configured' }, { label: 'Failed', value: 'failed' }], admin: { readOnly: true, position: 'sidebar' } },
    { name: 'sentAt', type: 'date', admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'result', type: 'text', admin: { readOnly: true, position: 'sidebar' } },
  ],
  hooks: {
    beforeChange: [
      async ({ data, originalDoc, req, operation }) => {
        const already = originalDoc?.status === 'sent'
        if (already || !data.sendNow) return data
        const appId = process.env.ONESIGNAL_APP_ID
        const key = process.env.ONESIGNAL_API_KEY
        data.sendNow = false
        if (!appId || !key) {
          data.status = 'not-configured'
          data.result = 'Add ONESIGNAL_APP_ID and ONESIGNAL_API_KEY on Vercel, then tick Send now again.'
          return data
        }
        let url = process.env.NEXT_PUBLIC_SITE_URL || 'https://sachet-news.vercel.app'
        if (data.article) {
          const a = await req.payload.findByID({ collection: 'articles', id: typeof data.article === 'object' ? data.article.id : data.article, depth: 1, req }).catch(() => null)
          const cat = a && typeof a.category === 'object' ? a.category : null
          if (a && cat) url = `${url}/${cat.slug}/${a.slug}`
        }
        try {
          const r = await fetch('https://api.onesignal.com/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Key ${key}` },
            body: JSON.stringify({ app_id: appId, included_segments: ['Total Subscriptions'], target_channel: 'push', headings: { en: data.title, hi: data.title }, contents: { en: data.message, hi: data.message }, url }),
          })
          const j = (await r.json().catch(() => ({}))) as { id?: string; errors?: unknown }
          if (!r.ok || !j.id) throw new Error(JSON.stringify(j.errors ?? r.status))
          data.status = 'sent'
          data.sentAt = new Date().toISOString()
          data.result = `OneSignal id ${j.id}`
        } catch (e) {
          data.status = 'failed'
          data.result = String((e as Error).message).slice(0, 200)
        }
        void operation
        return data
      },
    ],
  },
}
