import Image from 'next/image'
import Link from 'next/link'
import { permanentRedirect } from 'next/navigation'
import { ArticleBody } from '@/components/ArticleBody'
import { youtubeId } from '@/lib/youtube'
import { Section, RowN } from '@/components/Cards'
import { AdRail, FlexAds, railBanners } from '@/components/AdSlot'
import { captionText } from '@/lib/caption'
import { ArticleTools } from '@/components/ArticleTools'
import { ShareBar } from '@/components/ShareBar'
import { GoogleFavorite } from '@/components/GoogleFavorite'
import { Ago } from '@/components/Ago'
import { JsonLd } from '@/components/JsonLd'
import { ReadProgress } from '@/components/ReadProgress'
import { toCard, type Card } from '@/lib/content'
import { keyPointsOf } from '@/lib/bodyText'
import { SITE_NAME_HI, SITE_URL, articleUrl, authorUrl, categoryUrl, getPayloadClient, iso, lexicalToText } from '@/lib/site'
import { articleLd, breadcrumbLd, claimReviewLd } from '@/lib/schema'
import type { Article, Author, Category, Media } from '@/payload-types'

const fmt = (d?: string | null) => (d ? new Intl.DateTimeFormat('hi-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(d)) + ' IST' : '')
const clock = (d: string) => new Intl.DateTimeFormat('hi-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(d)) + ' IST'
const VERDICT: Record<string, string> = { true: 'सही', false: 'ग़लत', misleading: 'भ्रामक', partly: 'आंशिक रूप से सही', unproven: 'सबूत नहीं' }
const LABEL: Record<string, string> = { agency: 'एजेंसी', opinion: 'राय (Opinion)', sponsored: 'Sponsored', ugc: 'पाठक की ओर से' }

type LexRoot = { root: { children: unknown[] } & Record<string, unknown> }
/** Split rich text after the 2nd paragraph so an ad slot can sit in the middle of the story. */
function splitBody(body: unknown): [LexRoot | null, LexRoot | null] {
  const b = body as LexRoot | null
  if (!b?.root?.children) return [null, null]
  const kids = b.root.children
  if (kids.length <= 2) return [b, null]
  return [{ root: { ...b.root, children: kids.slice(0, 2) } }, { root: { ...b.root, children: kids.slice(2) } }]
}

/** The whole story page. Used for the public URL and for the staff-only preview of a saved draft. */
export async function ArticleView({ a, category, preview }: { a: Article; category?: string; preview?: boolean }) {
  const cat = a.category as Category
  const catIds = [cat.id, ...(a.additionalCategories ?? []).map((c) => (typeof c === 'object' ? c.id : c))]
  const rail = await railBanners('article', catIds)
  const author = a.author as Author
  const authorPhoto = author && typeof author.photo === 'object' ? (author.photo as Media | null) : null
  const editor = typeof a.editedBy === 'object' ? (a.editedBy as Author | null) : null
  const yt = youtubeId(a.videoUrl)
  // Tags show under the story; each opens its topic page (/topic/<slug>). Tags without a URL yet fall back to search.
  const tags = (a.tags ?? []).flatMap((t) => (typeof t === 'object' && t?.name?.trim() ? [{ name: t.name.trim(), href: t.slug ? `/topic/${t.slug}` : `/search?q=${encodeURIComponent(t.name.trim())}` }] : []))
  const claimLd = claimReviewLd(a, articleUrl(cat.slug, a.slug))
  // Wrong category in URL → one-to-one permanent redirect to the canonical URL.
  if (!preview && category && cat.slug !== category) permanentRedirect(`/${cat.slug}/${a.slug}`)

  const payload = await getPayloadClient()
  // Every byline links to an author page – also "News Desk" and stories with the writer's name hidden (they show the desk).
  const desk = a.hideAuthor ? (await payload.find({ collection: 'authors', where: { isDesk: { equals: true } }, limit: 1, depth: 0 })).docs[0] : null
  const { docs: relDocs } = await payload.find({ collection: 'articles', depth: 2, limit: 3, sort: '-publishedAt', where: { _status: { equals: 'published' }, category: { equals: cat.id }, id: { not_equals: a.id } } })
  const related = relDocs.map(toCard).filter((x): x is Card => !!x)

  const hero = a.heroImage as Media | null | undefined
  const isLive = a.type === 'live'
  const liveNow = isLive && !a.liveEnded // finished live blogs keep the timeline but lose the LIVE badge
  const updates = [...(a.liveUpdates ?? [])].sort((x, y) => +new Date(y.postedAt) - +new Date(x.postedAt))
  const showModified = a.modifiedAt && a.publishedAt && a.modifiedAt !== a.publishedAt
  const [head, tail] = splitBody(a.body)
  const words = lexicalToText(a.body).split(/\s+/).filter(Boolean).length
  const mins = Math.max(1, Math.round(words / 180))
  const keyPoints = !isLive && a.body ? keyPointsOf(a.body) : []

  return (
    <div className={rail.length ? 'lg:grid lg:grid-cols-[minmax(0,760px)_300px] lg:justify-center lg:gap-7' : undefined}>
    <article className={rail.length ? 'mx-auto w-full max-w-[760px] lg:mx-0' : 'mx-auto max-w-[760px]'}>
      <ReadProgress />
      <JsonLd data={articleLd(a, cat, author, editor)} />
      {claimLd && <JsonLd data={claimLd} />}
      <JsonLd data={breadcrumbLd([{ name: 'होम', url: SITE_URL }, { name: cat.name, url: categoryUrl(cat.slug) }, { name: a.title, url: articleUrl(cat.slug, a.slug) }])} />

      <nav className="mt-4 flex flex-wrap gap-1.5 text-[13px] text-ink3" aria-label="ब्रेडक्रम्ब">
        <Link className="font-semibold text-red" href="/">होम</Link> › <Link className="font-semibold text-red" href={`/${cat.slug}`}>{cat.name}</Link>
      </nav>
      <span className="mt-3 inline-block font-latin text-xs font-extrabold text-red">
        {liveNow ? <><i className="ldot" />LIVE</> : a.breaking ? 'BREAKING NEWS' : cat.name}
        {a.contentLabel && a.contentLabel !== 'staff' && <span className="ml-2 rounded bg-chip px-1.5 py-0.5 text-ink2">{LABEL[a.contentLabel]}</span>}
      </span>
      <h1 className="my-2.5 text-[clamp(27px,5vw,41px)] leading-[1.25] font-extrabold tracking-[-0.4px]">
        {liveNow && <span className="mr-1 font-latin text-red">LIVE:</span>}{a.title}
      </h1>
      <h2 className="summary-hi font-normal text-ink2">{a.summary}</h2>

      <div className="my-4 flex flex-wrap items-center gap-2.5 border-y border-line py-3">
        {!a.hideAuthor && authorPhoto?.url ? (
          <Image src={authorPhoto.sizes?.thumb?.url || authorPhoto.url} alt="" width={40} height={40} className="size-10 rounded-full object-cover" />
        ) : (
          <span className="grid size-10 place-items-center rounded-full bg-red font-extrabold text-white" aria-hidden="true">{a.hideAuthor ? 'स' : author.name[0]}</span>
        )}
        <div className="min-w-[140px] flex-1 text-sm">
          <b className="block">{a.hideAuthor ? (desk ? <Link href={`/author/${desk.slug}`}>{`${SITE_NAME_HI} डेस्क`}</Link> : `${SITE_NAME_HI} डेस्क`) : <Link href={`/author/${author.slug}`}>{author.name}</Link>}</b>
          {a.publishedAt ? <time dateTime={iso(a.publishedAt)}>प्रकाशित: {fmt(a.publishedAt)}</time> : <span>ड्राफ्ट (अभी प्रकाशित नहीं)</span>}
          {showModified && <> · <time dateTime={iso(a.modifiedAt)}>अपडेट: {fmt(a.modifiedAt)}</time></>}
          {editor && <> · संपादन: <Link href={`/author/${editor.slug}`}>{editor.name}</Link></>}
          {!isLive && <> · {mins} मिनट में पढ़ें</>}
        </div>
        <ArticleTools title={a.title} />
        <GoogleFavorite />
      </div>
      <ShareBar url={articleUrl(cat.slug, a.slug)} title={a.title} />

      {hero?.url && (
        <figure className="my-1.5">
          <div className="thumb !rounded-[14px]">
            <Image src={hero.sizes?.hero?.url || hero.url} alt={hero.alt} fill priority sizes="(max-width: 760px) 100vw, 760px" />
          </div>
          <figcaption className="mt-1.5 mb-[18px] text-[13px] text-ink3">{captionText(hero.caption, hero.credit)}</figcaption>
        </figure>
      )}

      {a.factCheck?.claim && a.factCheck.rating && (
        <div className="mt-1 mb-[18px] rounded-xl border border-line border-l-4 border-l-navy bg-card px-4 py-3.5">
          <b className="block font-latin text-xs text-red">FACT CHECK</b>
          <p className="my-1 text-[15px]"><b>दावा:</b> {a.factCheck.claim}{a.factCheck.claimant && <> <span className="text-ink3">({a.factCheck.claimant})</span></>}</p>
          <p className="text-[15px]"><b>नतीजा:</b> {VERDICT[a.factCheck.rating]}</p>
        </div>
      )}

      {yt && (
        <div className="relative my-4 aspect-video overflow-hidden rounded-xl bg-black">
          <iframe src={`https://www.youtube-nocookie.com/embed/${yt}`} title={a.title} loading="lazy" allowFullScreen className="absolute inset-0 size-full border-0" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}

      {keyPoints.length > 0 && (
        <div className="mt-1 mb-[22px] rounded-xl border border-line border-l-4 border-l-red bg-card px-4 py-3.5">
          <b className="mb-1.5 block">मुख्य बातें</b>
          <ul className="list-disc pl-[18px] text-[15px]">{keyPoints.map((k, n) => <li key={n} className="my-1">{k}</li>)}</ul>
        </div>
      )}

      {isLive ? (
        <>
          {a.liveIntro && <div className="prose-hi"><ArticleBody data={a.liveIntro} /></div>}
          <section className="my-[22px]" aria-label="लाइव अपडेट">
            <div className="sh"><h2><i className="ldot" style={{ background: '#fff' }} />लाइव अपडेट</h2>{updates[0] && <span className="text-[13px] text-ink3">आख़िरी अपडेट <Ago at={updates[0].postedAt} /></span>}</div>
            <ol className="tl">
              {updates.map((u) => {
                const im = u.image as Media | null | undefined
                return (
                  <li key={u.id}>
                    <time dateTime={iso(u.postedAt)}>{clock(u.postedAt)}</time>
                    <p className="mb-2 leading-[1.7]">{u.text}</p>
                    {im?.url && (
                      <div className="thumb !mt-1.5 !rounded-[10px]"><Image src={im.sizes?.card?.url || im.url} alt={im.alt} fill sizes="(max-width: 760px) 100vw, 700px" /></div>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        </>
      ) : (
        <div className="prose-hi">
          {head && <ArticleBody data={head as never} />}
          {/* "Any size" ads after the 2nd paragraph (Raghav 2026-12-30); a short story gets them after its text */}
          <FlexAds spot="any_story_middle" page="article" categoryIds={catIds} />
          {tail && <ArticleBody data={tail as never} />}
        </div>
      )}

      {a.sources && a.sources.length > 0 && (
        <Section title="स्रोत"><ul className="list-disc pl-5">{a.sources.map((s) => <li key={s.id}>{s.url ? <a className="font-semibold text-red underline" href={s.url} rel="noopener nofollow">{s.label}</a> : s.label}</li>)}</ul></Section>
      )}
      {a.corrections && a.corrections.length > 0 && (
        <section className="mt-5 rounded-xl border border-line bg-card p-4"><h2 className="mb-2 font-extrabold">सुधार</h2>{a.corrections.map((c) => <p key={c.id}><b>{fmt(c.date)}:</b> {c.note}</p>)}</section>
      )}
      {tags.length > 0 && (
        <nav aria-label="टैग" className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[14px] font-extrabold text-ink2">टैग:</span>
          {tags.map((t) => (
            <Link key={t.href} href={t.href} className="inline-flex min-h-10 items-center rounded-full border border-line bg-card px-3.5 text-[14px] font-semibold text-ink2 hover:border-red hover:text-red">{`#${t.name}`}</Link>
          ))}
        </nav>
      )}
      <ShareBar url={articleUrl(cat.slug, a.slug)} title={a.title} />
      <FlexAds spot="any_story_end" page="article" categoryIds={catIds} />

      {related.length > 0 && (
        <Section title="ये भी पढ़ें"><div className="rounded-[14px] border border-line bg-card px-3.5">{related.map((c) => <RowN key={c.id} c={c} />)}</div></Section>
      )}
    </article>
    <AdRail items={rail} />
    </div>
  )
}
