import { ImageResponse } from 'next/og'

// Brand marks drawn in code (navy + red, CLAUDE.md §13) so there are no binary files to keep in sync.
const NAVY = '#0b2559'
const RED = '#c8102e'

/** Square app icon: white "S" + small red triangle on navy. */
export function iconImage(size: number) {
  const s = size
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: s * 0.18, position: 'relative' }}>
        <div style={{ color: '#fff', fontSize: s * 0.72, fontWeight: 900, lineHeight: 1, marginTop: -s * 0.04 }}>S</div>
        <div style={{ position: 'absolute', right: s * 0.12, bottom: s * 0.14, width: 0, height: 0, borderLeft: `${s * 0.11}px solid transparent`, borderRight: `${s * 0.11}px solid transparent`, borderBottom: `${s * 0.19}px solid ${RED}` }} />
      </div>
    ),
    { width: s, height: s },
  )
}

/** 1200×630 default share image (used when a page/story has no photo of its own). */
export function ogImage() {
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, background: NAVY, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
        <div style={{ fontSize: 150, fontWeight: 900, letterSpacing: 8, lineHeight: 1 }}>SACHET</div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 18 }}>
          <div style={{ width: 170, height: 6, background: RED }} />
          <div style={{ color: '#ff3b4f', fontSize: 64, fontWeight: 900, letterSpacing: 14, margin: '0 28px' }}>TODAY</div>
          <div style={{ width: 170, height: 6, background: RED }} />
        </div>
        <div style={{ marginTop: 46, fontSize: 30, opacity: 0.85, letterSpacing: 2 }}>Hindi News · Breaking News · Live Updates</div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
