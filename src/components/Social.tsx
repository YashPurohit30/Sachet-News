export const ICONS: Record<string, React.ReactNode> = {
  facebook: <path d="M14.5 3H12a4 4 0 0 0-4 4v3H5.5v4H8v7h4v-7h3l.5-4H12V7.5c0-.6.4-1 1-1h1.5z" fill="currentColor" />,
  youtube: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="m10 9 5 3-5 3z" fill="currentColor" />
    </>
  ),
  x: <path d="M5 4l14 16M19 4 5 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M9 8.3c0 3.6 2.8 6.6 6.6 6.6l.9-1.6-2-1-1 .9c-1.1-.5-2-1.4-2.5-2.5l.9-1-1-2z" fill="currentColor" />
    </>
  ),
}
const NAMES: Record<string, string> = { facebook: 'Facebook', youtube: 'YouTube', x: 'X', instagram: 'Instagram', whatsapp: 'WhatsApp' }

/** Footer social icons: only the accounts that have a link in Admin → Site settings → Social; an empty field hides
 *  that icon (client 2026-12-25: YouTube and Instagram hidden until those accounts exist). Nothing at all if no link. */
export function Social({ links, onDark = false }: { links?: Record<string, string | null | undefined> | null; onDark?: boolean }) {
  const base = `grid size-11 place-items-center rounded-full ${onDark ? 'bg-white/10 text-white hover:bg-red' : 'bg-chip text-ink2 hover:bg-red hover:text-white'}`
  const shown = Object.keys(ICONS).filter((k) => /^https?:\/\//.test(links?.[k]?.trim() ?? ''))
  if (!shown.length) return null
  return (
    <div className="my-3.5 flex flex-wrap gap-2" aria-label="सोशल मीडिया">
      {shown.map((k) => (
        <a key={k} href={links![k]!.trim()} rel="noopener me" target="_blank" aria-label={`${NAMES[k]} पर सचेत टुडे`} title={NAMES[k]} className={base}>
          <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">{ICONS[k]}</svg>
        </a>
      ))}
    </div>
  )
}
