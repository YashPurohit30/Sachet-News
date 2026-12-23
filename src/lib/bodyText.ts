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

/**
 * "मुख्य बातें" box: the first 3 sentences of the story's paragraphs (never headings, lists or quotes), each short.
 * Sentences end at । . ! ? followed by a space (so "2.5 लाख" is not cut). Fewer than 3 sentences → no box.
 */
export function keyPointsOf(body: unknown): string[] {
  const text = bodyBlocks(body)
    .filter((b) => b.kind === 'p')
    .map((b) => b.text)
    .join(' ')
  const sentences = text
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.replace(/[।.!?]+$/, '').trim())
    .filter((s) => s.length >= 20)
  return sentences.length >= 3 ? sentences.slice(0, 3).map((s) => shorten(s)) : []
}
