import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import type { Card } from '@/lib/content'

/** Story image (or gradient placeholder until the editor adds a photo). Fixed aspect ratio → no layout shift. */
/** tagLink: the category label links to its category page (inside a card whose headline link covers the card). */
export function Thumb({ c, tag, tagLink = false, className = '', priority = false, big = false, sizes = '(max-width: 720px) 100vw, 400px' }: { c: Card; tag?: boolean; tagLink?: boolean; className?: string; priority?: boolean; big?: boolean; sizes?: string }) {
  const special = c.live || c.breaking
  return (
    <div className={`thumb ${className}`} style={{ '--a': c.a, '--b': c.b } as CSSProperties}>
      {c.img && <Image src={(big && c.imgBig) || c.img} alt={c.alt} fill sizes={sizes} priority={priority} />}
      {tag && (tagLink && !special ? (
        <Link href={`/${c.catSlug}`} className="tagpill !z-[2] hover:underline">{c.cat}</Link>
      ) : (
        <span className={`tagpill ${special ? 'brk' : ''}`}>{c.live ? '● LIVE' : c.breaking ? 'BREAKING' : c.cat}</span>
      ))}
    </div>
  )
}
