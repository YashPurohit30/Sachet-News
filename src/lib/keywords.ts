/** Separators an editor may paste between keywords: comma (also the Hindi/Chinese forms), semicolon, new line. */
export const KEYWORD_SEP = /[,，、;\n]/

/** "a, b, c" pasted as one entry → ["a", "b", "c"]; trims, drops empties and case-insensitive duplicates, keeps order. */
export function splitKeywords(values: unknown[]): string[] {
  const out: string[] = []
  for (const v of values) {
    for (const part of String(v ?? '').split(KEYWORD_SEP)) {
      const t = part.trim()
      if (t && !out.some((o) => o.toLowerCase() === t.toLowerCase())) out.push(t)
    }
  }
  return out
}
