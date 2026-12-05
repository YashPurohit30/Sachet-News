import Image from 'next/image'
import type { CSSProperties } from 'react'
import type { Card } from '@/lib/content'

/** Story image (or gradient placeholder until the editor adds a photo). Fixed aspect ratio → no layout shift. */
export function Thumb({ c, tag, className = '', priority = false, sizes = '(max-width: 720px) 100vw, 400px' }: { c: Card; tag?: boolean; className?: string; priority?: boolean; sizes?: string }) {
  return (
    <div className={`thumb ${className}`} style={{ '--a': c.a, '--b': c.b } as CSSProperties}>
      {c.img && <Image src={c.img} alt={c.alt} fill sizes={sizes} priority={priority} />}
      {tag && <span className={`tagpill ${c.breaking || c.live ? 'brk' : ''}`}>{c.live ? '● LIVE' : c.breaking ? 'BREAKING' : c.cat}</span>}
    </div>
  )
}
