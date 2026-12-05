import { getPayloadClient } from './site'

export const getLatestHoroscope = async () => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'horoscopes', where: { _status: { equals: 'published' } }, sort: '-date', limit: 1, depth: 0 })
  return docs[0] ?? null
}

export const getStories = async (limit = 12) => {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'web-stories', where: { _status: { equals: 'published' } }, sort: '-publishedAt', limit, depth: 1 })
  return docs
}

export const signLabel: Record<string, string> = { aries: 'मेष', taurus: 'वृषभ', gemini: 'मिथुन', cancer: 'कर्क', leo: 'सिंह', virgo: 'कन्या', libra: 'तुला', scorpio: 'वृश्चिक', sagittarius: 'धनु', capricorn: 'मकर', aquarius: 'कुंभ', pisces: 'मीन' }
export const dayLabel = (d: string) => new Intl.DateTimeFormat('hi-IN', { dateStyle: 'long', timeZone: 'Asia/Kolkata' }).format(new Date(d))
