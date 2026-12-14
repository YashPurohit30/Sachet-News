/** Headline (Hindi or English) → clean lowercase English URL slug, e.g. "सोना सस्ता हुआ" → "sona-sasta-hua". */
const VOWELS: Record<string, string> = { अ: 'a', आ: 'a', इ: 'i', ई: 'i', उ: 'u', ऊ: 'u', ऋ: 'ri', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', ऍ: 'e' }
const MATRAS: Record<string, string> = { 'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'e' }
const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l',
}
const NUKTA: Record<string, string> = { क: 'q', ख: 'kh', ग: 'g', ज: 'z', फ: 'f', ड: 'r', ढ: 'rh' }
const DIGITS = '०१२३४५६७८९'

function word(w: string): string {
  const s = [...w.normalize('NFD')]
  const units: { c: string; v: string; inherent: boolean }[] = []
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (CONSONANTS[ch]) {
      let c = CONSONANTS[ch]
      if (s[i + 1] === '़') { c = NUKTA[ch] ?? c; i++ }
      const next = s[i + 1]
      if (MATRAS[next]) { units.push({ c, v: MATRAS[next], inherent: false }); i++ }
      else if (next === '्') { units.push({ c, v: '', inherent: false }); i++ }
      else units.push({ c, v: 'a', inherent: true })
    } else if (VOWELS[ch]) units.push({ c: '', v: VOWELS[ch], inherent: false })
    else if (ch === 'ं' || ch === 'ँ') units.push({ c: 'n', v: '', inherent: false })
    else if (ch === 'ः') units.push({ c: 'h', v: '', inherent: false })
    else if (DIGITS.includes(ch)) units.push({ c: String(DIGITS.indexOf(ch)), v: '', inherent: false })
    else if (ch !== '़') units.push({ c: ch, v: '', inherent: false })
  }
  // Hindi drops the unwritten "a" at the end of a word and often in the middle (सस्ता → sasta, सरकार → sarkar).
  for (let i = units.length - 1; i > 0; i--) {
    const u = units[i]
    if (!u.inherent) continue
    const prev = units[i - 1]
    const next = units[i + 1]
    if (!next || (prev.v && next.c && next.v)) u.v = ''
  }
  return units.map((u) => u.c + u.v).join('')
}

export function slugify(title: string, max = 70): string {
  const latin = title
    .split(/([ऀ-ॿ]+)/)
    .map((part) => (/[ऀ-ॿ]/.test(part) ? word(part.replace(/[।॥]/g, ' ')) : part))
    .join('')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (latin.length <= max) return latin
  const cut = latin.slice(0, max + 1)
  return cut.slice(0, cut.lastIndexOf('-') > 20 ? cut.lastIndexOf('-') : max).replace(/-+$/, '')
}
