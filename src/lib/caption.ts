/** Photo caption line (Raghav 2026-12-26): "caption (credit)"; only the credit → "(credit)"; nothing → ''. */
export function captionText(caption?: string | null, credit?: string | null): string {
  const c = (caption ?? '').trim()
  const cr = (credit ?? '').trim()
  if (c && cr) return `${c} (${cr})`
  return c || (cr ? `(${cr})` : '')
}
