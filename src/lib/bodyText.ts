/**
 * Reads a story body (Lexical JSON) block by block. Pure functions, used by the site (key points) and by the CMS
 * (word / character counter, SEO checklist), so every number means the same thing everywhere.
 */
type Node = { type?: string; text?: string; children?: Node[] }
export type Block = { kind: 'p' | 'h' | 'li' | 'q'; text: string }

const inline = (n: Node): string => (typeof n.text === 'string' ? n.text : n.type === 'linebreak' ? ' ' : (n.children ?? []).map(inline).join(''))

/** Paragraphs, headings, list items and quotes in reading order (inline formatting joined without stray spaces; blocks such as YouTube are skipped). */
export function bodyBlocks(body: unknown): Block[] {
  const root = ((body as { root?: Node } | null)?.root ?? null) as Node | null
  const out: Block[] = []
  const add = (kind: Block['kind'], n: Node) => {
    const text = inline(n).replace(/\s+/g, ' ').trim()
    if (text) out.push({ kind, text })
  }
  for (const n of root?.children ?? []) {
    if (n.type === 'paragraph') add('p', n)
    else if (n.type === 'heading') add('h', n)
    else if (n.type === 'quote') add('q', n)
    else if (n.type === 'list') for (const li of n.children ?? []) add('li', li)
  }
  return out
}

/** Word, character and character-without-spaces counts of the whole body (headings and lists included). */
export function bodyStats(body: unknown) {
  const text = bodyBlocks(body).map((b) => b.text).join(' ')
  return {
    words: text.split(/\s+/).filter(Boolean).length,
    chars: Array.from(text).length,
    charsNoSpaces: Array.from(text.replace(/\s+/g, '')).length,
  }
}

const MAX_POINT = 130

/** Cut at a word boundary and add "…" when longer than max. */
function shorten(s: string, max = MAX_POINT) {
  if (s.length <= max) return s
  const cut = s.slice(0, max - 1)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 30)).trim() + '…'
}

// Words that only make sense after the previous sentence ("However, …"): such a sentence is a poor stand-alone point.
const LEANS_ON_PREVIOUS = /^(हालांकि|हालाँकि|लेकिन|मगर|परंतु|पर |वहीं|इसके अलावा|इसके साथ|साथ ही|इसलिए|इस वजह|इसी|यह |ये |वह |वे |उन्होंने|उनके|उसके|इस पर|ऐसे में|बता दें|गौरतलब|दरअसल|also|but|however)/i

/**
 * "मुख्य बातें" box (Raghav 2026-12-26: not 3 lines in a row; important points from different parts of the story).
 * Point 1 is the story's first sentence (the lead). Points 2 and 3 come from other paragraphs (one per paragraph), the
 * best one each: facts with numbers, dates or amounts score higher, a sentence that leans on the one before ("हालांकि…",
 * "उन्होंने…") lower. With only one paragraph the points are spread out (never two neighbouring sentences when avoidable).
 * Shown in reading order. Only paragraphs count (never headings, lists or quotes); sentences end at । . ! ? + space
 * (so "2.5 लाख" is not cut). Fewer than 3 usable sentences → no box.
 */
export function keyPointsOf(body: unknown): string[] {
  const sentences: { text: string; para: number; at: number }[] = []
  bodyBlocks(body)
    .filter((b) => b.kind === 'p')
    .forEach((b, para) => {
      for (const raw of b.text.split(/(?<=[।.!?])\s+/)) {
        const text = raw.replace(/[।.!?]+$/, '').trim()
        if (text.length >= 20) sentences.push({ text, para, at: sentences.length })
      }
    })
  if (sentences.length < 3) return []
  const score = (x: { text: string; para: number }) =>
    (/[0-9०-९]/.test(x.text) ? 3 : 0) + // a number, date, amount or count
    (x.text.length >= 40 && x.text.length <= 170 ? 1 : 0) +
    (LEANS_ON_PREVIOUS.test(x.text) ? -3 : 0)
  const picked = [sentences[0]]
  const near = (x: { at: number }) => picked.some((p) => Math.abs(p.at - x.at) <= 1)
  // 1st choice: best sentence of a paragraph not used yet; 2nd: not next to a picked one; last: anything left
  const rounds = [
    (x: (typeof sentences)[number]) => !picked.some((p) => p.para === x.para),
    (x: (typeof sentences)[number]) => !near(x),
    () => true,
  ]
  for (const ok of rounds) {
    while (picked.length < 3) {
      const next = sentences.filter((x) => !picked.includes(x) && ok(x)).sort((a, b) => score(b) - score(a) || a.at - b.at)[0]
      if (!next) break
      picked.push(next)
    }
  }
  return picked.sort((a, b) => a.at - b.at).map((x) => shorten(x.text))
}
