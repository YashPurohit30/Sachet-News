/**
 * Integration / regression tests against a RUNNING local server with a seeded test database.
 * Never point TEST_URL at the live site: these tests create users and stories.
 *   TEST_URL=http://localhost:3411 npm run test:int   (see docs/15-environment-setup.md → Tests)
 */
import { beforeAll, describe, expect, it } from 'vitest'

const BASE = (process.env.TEST_URL || 'http://localhost:3411').replace(/\/$/, '')
if (/vercel\.app|sachet(news|today)\.(com|in)/.test(BASE)) throw new Error('TEST_URL must be a local test server, never the live site')

const ADMIN = { email: process.env.TEST_ADMIN_EMAIL || 'admin@sachet.local', password: process.env.TEST_ADMIN_PASSWORD || 'Sachet#Dev2026' }
const RUN = Date.now().toString(36)
const PW = 'Test#Pass2026'

type Json = Record<string, any>
async function call(path: string, opts: { method?: string; token?: string; body?: unknown; redirect?: RequestRedirect } = {}) {
  const res = await fetch(BASE + path, {
    method: opts.method || 'GET',
    redirect: opts.redirect || 'follow',
    headers: { ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}), ...(opts.token ? { Authorization: `JWT ${opts.token}` } : {}) },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  })
  const text = await res.text()
  let json: Json = {}
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  return { status: res.status, json, text, headers: res.headers }
}
const login = async (email: string, password: string) => (await call('/api/users/login', { method: 'POST', body: { email, password } })).json.token as string
const lexical = (text: string) => ({ root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children: [{ type: 'text', version: 1, text, format: 0, detail: 0, mode: 'normal', style: '' }] }] } })

let admin = '', editor = '', reporter = '', reporter2 = ''
let reporterId = 0
let cat: Json, cat2: Json, tag: Json, media: Json, author: Json

/** Everything needed to publish a story from the form. */
const full = (over: Json = {}) => ({
  title: `परीक्षण ख़बर ${RUN} ${Math.random().toString(36).slice(2, 6)}`,
  slug: `test-${RUN}-${Math.random().toString(36).slice(2, 8)}`,
  summary: 'यह एक परीक्षण ख़बर का सार है जो सत्तर अक्षरों से अधिक लंबा होना चाहिए ताकि जाँच पूरी हो सके।',
  body: lexical('परीक्षण ख़बर की बॉडी।'),
  category: cat.id,
  author: author.id,
  tags: [tag.id],
  heroImage: media.id,
  metaTitle: 'परीक्षण मेटा टाइटल',
  metaDescription: 'परीक्षण मेटा विवरण जो काफ़ी लंबा है ताकि सत्तर अक्षर की सीमा पार हो जाए और जाँच पास हो।',
  type: 'article',
  ...over,
})
const publish = (token: string, over: Json = {}) => call('/api/articles', { method: 'POST', token, body: { ...full(over), _status: 'published' } })

beforeAll(async () => {
  const up = await fetch(BASE + '/api/users/me').catch(() => null)
  if (!up) throw new Error(`No server at ${BASE}. Start the local test server first (docs/15-environment-setup.md → Tests).`)
  admin = await login(ADMIN.email, ADMIN.password)
  expect(admin, 'admin login (seed admin)').toBeTruthy()
  for (const [role, email] of [['editor', `editor-${RUN}@test.local`], ['reporter', `reporter-${RUN}@test.local`], ['reporter', `reporter2-${RUN}@test.local`]] as const) {
    const r = await call('/api/users', { method: 'POST', token: admin, body: { email, password: PW, name: `${role} ${RUN}`, role } })
    expect(r.status, `create ${role}: ${r.text.slice(0, 200)}`).toBe(201)
    if (email.startsWith('reporter-')) reporterId = r.json.doc.id
  }
  editor = await login(`editor-${RUN}@test.local`, PW)
  reporter = await login(`reporter-${RUN}@test.local`, PW)
  reporter2 = await login(`reporter2-${RUN}@test.local`, PW)
  const cats = (await call('/api/categories?limit=50&depth=0', { token: admin })).json.docs as Json[]
  cat = cats.find((c) => c.slug === 'india') ?? cats[0]
  cat2 = cats.find((c) => c.id !== cat.id)!
  tag = (await call('/api/tags?limit=1&depth=0', { token: admin })).json.docs[0]
  media = (await call('/api/media?limit=1&depth=0', { token: admin })).json.docs[0]
  author = (await call('/api/authors?limit=1&depth=0', { token: admin })).json.docs[0]
  expect([cat, cat2, tag, media, author].every(Boolean), 'seed data (category, tag, media, author)').toBe(true)
})

describe('access control', () => {
  it('the public sees only published stories, never drafts', async () => {
    const d = await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { title: `गुप्त ड्राफ़्ट ${RUN}`, _status: 'draft' } })
    expect(d.status).toBe(201)
    const pub = await call(`/api/articles/${d.json.doc.id}`)
    expect(pub.status).toBe(404)
    const list = await call('/api/articles?limit=100&depth=0&draft=true&where[_status][equals]=draft')
    expect(list.json.docs ?? []).toHaveLength(0)
  })
  it('the public cannot create stories or read users, subscribers, activity log, tags or banners', async () => {
    expect((await call('/api/articles', { method: 'POST', body: { title: 'x' } })).status).toBe(403)
    for (const c of ['users', 'subscribers', 'activity-log', 'banners', 'push-notifications']) {
      const r = await call(`/api/${c}?limit=1`)
      expect([401, 403], `${c} → ${r.status}`).toContain(r.status)
    }
  })
  it('a reporter cannot publish: the story stays a draft and goes for approval', async () => {
    const r = await publish(reporter)
    expect(r.status, r.text.slice(0, 300)).toBe(201)
    const doc = (await call(`/api/articles/${r.json.doc.id}?draft=true&depth=0`, { token: admin })).json
    expect(doc._status).toBe('draft')
    expect(doc.needsApproval).toBe(true)
  })
  it("a reporter cannot see or edit another reporter's draft", async () => {
    const r = await call('/api/articles?draft=true', { method: 'POST', token: reporter, body: { title: `रिपोर्टर का ड्राफ़्ट ${RUN}` } })
    const id = r.json.doc.id
    expect((await call(`/api/articles/${id}?draft=true`, { token: reporter2 })).status).toBe(404)
    const edit = await call(`/api/articles/${id}?draft=true`, { method: 'PATCH', token: reporter2, body: { title: 'hijack' } })
    expect([403, 404]).toContain(edit.status)
  })
  it('a reporter cannot make themselves admin or create users', async () => {
    const r = await call(`/api/users/${reporterId}`, { method: 'PATCH', token: reporter, body: { role: 'admin' } })
    const me = (await call('/api/users/me', { token: reporter })).json.user
    expect(me.role, `PATCH status ${r.status}`).toBe('reporter')
    expect((await call('/api/users', { method: 'POST', token: reporter, body: { email: `x-${RUN}@t.local`, password: PW, role: 'admin' } })).status).toBe(403)
  })
  it('an editor cannot create users or change roles', async () => {
    expect((await call('/api/users', { method: 'POST', token: editor, body: { email: `y-${RUN}@t.local`, password: PW, role: 'admin' } })).status).toBe(403)
    await call(`/api/users/${reporterId}`, { method: 'PATCH', token: editor, body: { role: 'admin' } })
    expect((await call('/api/users/me', { token: reporter })).json.user.role).toBe('reporter')
  })
  it('only editor/admin may use the Breaking endpoint', async () => {
    expect((await call('/api/breaking', { method: 'POST', token: reporter, body: { ticker: true } })).status).toBe(403)
    expect((await call('/api/breaking', { method: 'POST', body: { ticker: true } })).status).toBe(403)
  })
})

describe('News Flash (headline only, red bar)', () => {
  it('editor publishes a headline; it runs in the red bar as plain text; edit and remove work; reporters and visitors cannot', async () => {
    const headline = `न्यूज़ फ़्लैश परीक्षण ${RUN}`
    expect((await call('/api/news-flashes', { method: 'POST', token: reporter, body: { headline } })).status).toBe(403)
    expect((await call('/api/news-flashes', { method: 'POST', body: { headline } })).status).toBe(403)
    expect((await call('/api/news-flashes', { method: 'POST', token: editor, body: { headline: '   ' } })).status).toBe(400)
    const r = await call('/api/news-flashes', { method: 'POST', token: editor, body: { headline: `  ${headline}  ` } })
    expect(r.status, r.text.slice(0, 300)).toBe(201)
    expect(r.json.doc.headline).toBe(headline) // trimmed
    expect((await call('/api/news-flashes')).status).toBe(403) // list is not public
    const bar = async () => {
      const html = (await call('/')).text
      const i = html.indexOf('aria-label="News Flash"')
      return i < 0 ? '' : html.slice(i, html.indexOf('</header>', i))
    }
    let t = await bar()
    expect(t).toContain(headline)
    expect(t).toContain('href="/news-flash"') // the bar opens the list page
    const listPage = (await call('/news-flash')).text
    expect(listPage).toContain(headline)
    expect(listPage).not.toContain(`${headline}</a>`) // a flash is plain text there, not a link
    const edited = `${headline} (अपडेट)`
    expect((await call(`/api/news-flashes/${r.json.doc.id}`, { method: 'PATCH', token: editor, body: { headline: edited } })).status).toBe(200)
    expect(await bar()).toContain(edited)
    expect((await call(`/api/news-flashes/${r.json.doc.id}`, { method: 'DELETE', token: reporter })).status).toBe(403)
    expect((await call(`/api/news-flashes/${r.json.doc.id}`, { method: 'DELETE', token: editor })).status).toBe(200)
    t = await bar()
    expect(t).not.toContain(headline)
  })
})

describe('story lifecycle', () => {
  it('a draft saves with only a title (no SEO, tags or image needed)', async () => {
    const r = await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { title: `सिर्फ़ टाइटल ${RUN}` } })
    expect(r.status, r.text.slice(0, 300)).toBe(201)
    const auto = await call(`/api/articles/${r.json.doc.id}?draft=true&autosave=true`, { method: 'PATCH', token: editor, body: { title: `सिर्फ़ टाइटल ${RUN} (autosave)`, metaTitle: 'क'.repeat(90) } })
    expect(auto.status, 'autosave with a too-long Meta Title must still save a draft').toBe(200)
  })
  it('publishing without Meta, tags, body or image is refused with clear messages', async () => {
    const r = await call('/api/articles', { method: 'POST', token: editor, body: { title: `अधूरी ${RUN}`, slug: `incomplete-${RUN}`, summary: 's', category: cat.id, author: author.id, _status: 'published' } })
    expect(r.status).toBe(400)
    const msg = JSON.stringify(r.json)
    for (const m of ['Required (SEO)', 'Add at least one tag', 'Body is required', 'Main image is required']) expect(msg).toContain(m)
  })
  it('a complete story publishes, gets publishedAt, and its page opens', async () => {
    const r = await publish(editor)
    expect(r.status, r.text.slice(0, 400)).toBe(201)
    const d = r.json.doc
    expect(d._status).toBe('published')
    expect(d.publishedAt).toBeTruthy()
    const page = await call(`/${cat.slug}/${d.slug}`)
    expect(page.status).toBe(200)
    expect(page.text).toContain(d.title)
    expect(page.text).toContain(`<link rel="canonical" href="`)
  })
  it('the URL must be clean English; a trailing hyphen is dropped', async () => {
    expect((await publish(editor, { slug: 'Gold Price Today' })).status).toBe(400)
    const ok = await publish(editor, { slug: `gold-price-${RUN}-` })
    expect(ok.status, ok.text.slice(0, 200)).toBe(201)
    expect(ok.json.doc.slug).toBe(`gold-price-${RUN}`)
  })
  it('two stories cannot share a URL, not even with a story in Trash', async () => {
    const a = await publish(editor)
    expect((await publish(editor, { slug: a.json.doc.slug })).status).toBe(400)
    await call(`/api/articles/${a.json.doc.id}`, { method: 'PATCH', token: editor, body: { deletedAt: new Date().toISOString() } })
    expect((await publish(editor, { slug: a.json.doc.slug })).status, 'slug of a trashed story is still taken').toBe(400)
  })
  it('a story under the wrong category URL redirects to the right one', async () => {
    const a = (await publish(editor)).json.doc
    const r = await call(`/${cat2.slug}/${a.slug}`, { redirect: 'manual' })
    expect([301, 307, 308]).toContain(r.status)
    expect(r.headers.get('location') ?? '').toContain(`/${cat.slug}/${a.slug}`)
  })
  it('changing the URL of a live story makes a permanent redirect from the old URL', async () => {
    const a = (await publish(editor)).json.doc
    const newSlug = `${a.slug}-new`
    const u = await call(`/api/articles/${a.id}`, { method: 'PATCH', token: editor, body: { slug: newSlug, _status: 'published' } })
    expect(u.status, u.text.slice(0, 300)).toBe(200)
    const old = await call(`/${cat.slug}/${a.slug}`, { redirect: 'manual' })
    expect([301, 308]).toContain(old.status)
    expect(old.headers.get('location') ?? '').toContain(newSlug)
  })
  it('a story moved to Trash disappears from the site', async () => {
    const a = (await publish(editor)).json.doc
    await call(`/api/articles/${a.id}`, { method: 'PATCH', token: editor, body: { deletedAt: new Date().toISOString() } })
    expect((await call(`/${cat.slug}/${a.slug}`)).status).toBe(404)
    expect((await call(`/api/articles/${a.id}`)).status).toBe(404)
  })
  it('unpublished edits to a live story do not show on the site until published', async () => {
    const a = (await publish(editor)).json.doc
    await call(`/api/articles/${a.id}?draft=true`, { method: 'PATCH', token: editor, body: { title: `${a.title} — बदला हुआ ड्राफ़्ट`, _status: 'draft' } })
    const page = await call(`/${cat.slug}/${a.slug}`)
    expect(page.status).toBe(200)
    expect(page.text).not.toContain('बदला हुआ ड्राफ़्ट')
  })
  it('Meta Keywords: a pasted comma list is saved as separate keywords', async () => {
    const a = (await publish(editor, { newsKeywords: ['Aadhaar Card, Update, आधार अपडेट, aadhaar card'] })).json.doc
    expect(a.newsKeywords).toEqual(['Aadhaar Card', 'Update', 'आधार अपडेट'])
  })
  it('REGRESSION 2026-12-22: a written draft survives when the same person opens Create again', async () => {
    const d = (await call('/api/articles?draft=true&autosave=true', { method: 'POST', token: editor, body: { _status: 'draft' } })).json.doc
    await call(`/api/articles/${d.id}?draft=true&autosave=true`, { method: 'PATCH', token: editor, body: { title: `बचनी चाहिए ${RUN}` } })
    for (let i = 0; i < 2; i++) await call('/api/articles?draft=true&autosave=true', { method: 'POST', token: editor, body: { _status: 'draft' } })
    const got = await call(`/api/articles/${d.id}?draft=true&depth=0`, { token: editor })
    expect(got.status).toBe(200)
    expect(got.json.title).toBe(`बचनी चाहिए ${RUN}`)
  })
  it('Breaking: editor can trash a story through the Breaking list', async () => {
    const a = (await publish(editor, { breaking: true })).json.doc
    const r = await call('/api/breaking', { method: 'POST', token: editor, body: { id: a.id, trash: true } })
    expect(r.status).toBe(200)
    expect((await call(`/api/articles/${a.id}`)).status).toBe(404)
  })
})

describe('SEO files and headers', () => {
  let live: Json
  beforeAll(async () => { live = (await publish(editor)).json.doc })
  it('robots.txt allows the site, blocks admin/api, lists both sitemaps', async () => {
    const r = await call('/robots.txt')
    expect(r.status).toBe(200)
    expect(r.text).toMatch(/Disallow: \/admin/)
    expect(r.text).toMatch(/Sitemap: .*\/sitemap\.xml/)
    expect(r.text).toMatch(/Sitemap: .*\/news-sitemap\.xml/)
    expect(r.text).not.toMatch(/Disallow: \/\s*$/m)
  })
  it('sitemap.xml lists a new published story and no drafts', async () => {
    const r = await call('/sitemap.xml')
    expect(r.status).toBe(200)
    expect(r.text.startsWith('<?xml')).toBe(true)
    expect(r.text).toContain(`/${cat.slug}/${live.slug}`)
    expect(r.text).not.toContain('incomplete-')
  })
  it('news-sitemap.xml has the story with a news:publication_date', async () => {
    const r = await call('/news-sitemap.xml')
    expect(r.status).toBe(200)
    expect(r.text).toContain(`/${cat.slug}/${live.slug}`)
    expect(r.text).toContain('<news:publication_date>')
  })
  it('rss.xml is valid RSS with items', async () => {
    const r = await call('/rss.xml')
    expect(r.status).toBe(200)
    expect(r.text).toContain('<rss')
    expect(r.text).toContain('<item>')
  })
  it('before launch every page says noindex (meta + X-Robots-Tag)', async () => {
    if (process.env.ALLOW_INDEXING === 'true') return
    const r = await call(`/${cat.slug}/${live.slug}`)
    expect(r.headers.get('x-robots-tag') ?? '').toContain('noindex')
    expect(r.text).toMatch(/<meta name="robots" content="noindex/)
  })
  it('Google Analytics tag only on the live site: not on test/staging pages, never in the admin', async () => {
    const home = await call('/')
    if (process.env.ALLOW_INDEXING !== 'true') expect(home.text).not.toContain('googletagmanager.com')
    expect((await call('/admin/login')).text).not.toContain('googletagmanager.com')
  })
  it("Google 'Add to favorites' button (Raghav 2026-12-27): on story pages of the live site only, never on staging", async () => {
    const r = await call(`/${cat.slug}/${live.slug}`)
    const on = false // button switched off 2026-12-27 (SHOW in GoogleFavorite.tsx) until Google accepts the site; set to ALLOW_INDEXING === 'true' when it is turned on again
    expect(r.text.includes('google-favorites-btn'), 'button box').toBe(on)
    expect(r.text.includes('news.google.com/swg/js/v1/publisher.js'), 'Google script').toBe(on)
    expect((await call('/')).text).not.toContain('google-favorites-btn')
  })
  it('an unknown page returns a real 404', async () => {
    expect((await call(`/${cat.slug}/no-such-story-${RUN}`)).status).toBe(404)
    expect((await call(`/no-such-section-${RUN}`)).status).toBe(404)
  })
  it('search escapes what people type (no script injection)', async () => {
    const r = await call(`/search?q=${encodeURIComponent('<script>alert(1)</script>')}`)
    expect(r.status).toBe(200)
    expect(r.text).not.toContain('<script>alert(1)</script>')
  })
  it('topic pages: tags link to /topic/<url>; under 3 stories noindex and not in sitemap; 3+ indexable; empty → 404', async () => {
    const t = await call('/api/tags', { method: 'POST', token: admin, body: { name: `टॉपिक जाँच ${RUN}` } })
    expect(t.status, t.text.slice(0, 200)).toBe(201)
    const tag = t.json.doc
    expect(tag.slug, 'URL made from the Hindi name').toMatch(/^[a-z0-9-]+$/)
    expect((await call(`/topic/${tag.slug}`)).status, 'tag with no stories').toBe(404)
    const first = await publish(editor, { tags: [tag.id], title: `टॉपिक ख़बर एक ${RUN}` })
    expect(first.status, first.text.slice(0, 300)).toBe(201)
    const story = await call(`/${cat.slug}/${first.json.doc.slug}`)
    expect(story.text).toContain(`#${tag.name}`)
    expect(story.text).toContain(`href="/topic/${tag.slug}"`)
    let page = await call(`/topic/${tag.slug}`)
    expect(page.status).toBe(200)
    expect(page.text).toContain(first.json.doc.slug)
    expect((await call('/sitemap.xml')).text).not.toContain(`/topic/${tag.slug}<`)
    for (const n of ['दो', 'तीन']) expect((await publish(editor, { tags: [tag.id], title: `टॉपिक ख़बर ${n} ${RUN}` })).status).toBe(201)
    page = await call(`/topic/${tag.slug}`)
    expect(page.text).toMatch(new RegExp(`<link rel="canonical" href="[^"]*/topic/${tag.slug}"`))
    expect((await call('/sitemap.xml')).text).toContain(`/topic/${tag.slug}</loc>`)
    expect((await call(`/topic/${tag.slug}?page=99`)).status).toBe(404)
    expect((await call(`/topic/no-such-topic-${RUN}`)).status).toBe(404)
  })
  it('changing a topic URL sends the old address to the new one (301)', async () => {
    const t = await call('/api/tags', { method: 'POST', token: admin, body: { name: `Old Topic ${RUN}` } })
    const tag = t.json.doc
    expect((await publish(editor, { tags: [tag.id] })).status).toBe(201)
    const u = await call(`/api/tags/${tag.id}`, { method: 'PATCH', token: admin, body: { slug: `new-topic-${RUN}` } })
    expect(u.status, u.text.slice(0, 200)).toBe(200)
    const r = await call(`/topic/${tag.slug}`, { redirect: 'manual' })
    expect([301, 308]).toContain(r.status)
    expect(r.headers.get('location')).toContain(`/topic/new-topic-${RUN}`)
  })
  it('author page shows the profile, the story count and a 404 past the last page', async () => {
    const page = await call(`/author/${author.slug}`)
    expect(page.status).toBe(200)
    expect(page.text).toContain(author.name)
    expect(page.text).toMatch(/\d+ ख़बरें/)
    expect(page.text).toContain('"ProfilePage"')
    expect((await call(`/author/${author.slug}?page=999`)).status).toBe(404)
  })
})

describe('SEO audit 2026-12-23', () => {
  const ldTypes = (html: string) =>
    [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].flatMap((m) => {
      const d = JSON.parse(m[1])
      return (Array.isArray(d) ? d : d['@graph'] ?? [d]).map((x: Json) => x['@type'])
    })
  const meta = (html: string, attr: 'name' | 'property', key: string) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1]
  const IST = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+05:30$/

  it('story page: dates in India time with seconds, summary is H2, share links, author link, ItemList-free', async () => {
    const p = await publish(editor, { title: `ऑडिट ख़बर ${RUN}` })
    expect(p.status, p.text.slice(0, 200)).toBe(201)
    const html = (await call(`/${cat.slug}/${p.json.doc.slug}`)).text
    expect(meta(html, 'property', 'article:published_time')).toMatch(IST)
    expect(meta(html, 'property', 'article:modified_time')).toMatch(IST)
    expect(html).toMatch(/"datePublished":"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+05:30"/)
    expect(html).toMatch(/<h2 class="summary-hi[^"]*">/)
    for (const share of ['https://wa.me/?text=', 'https://www.facebook.com/sharer/sharer.php?u=', 'https://x.com/intent/post?', 'https://t.me/share/url?']) expect(html).toContain(share)
    expect(html, 'Reddit share is back (Raghav 2026-12-26)').toContain('reddit.com/submit')
    expect(html, 'no "report a mistake" line at the end (2026-12-26)').not.toContain('कोई ग़लती दिखी')
    expect(html, 'byline links to the author page (desk too)').toContain(`href="/author/${author.slug}"`)
    expect(ldTypes(html)).toContain('NewsArticle')
  })
  it('profile Bio (Raghav 2026-12-27): shows the author bio, an editor saves their own, it appears on the author page', async () => {
    const a = await call('/api/authors', { method: 'POST', token: admin, body: { name: `बायो लेखक ${RUN}`, slug: `bio-writer-${RUN}`, bio: 'पुराना बायो' } })
    expect(a.status, a.text.slice(0, 200)).toBe(201)
    const me = (await call('/api/users/me', { token: editor })).json.user
    expect((await call(`/api/users/${me.id}`, { method: 'PATCH', token: admin, body: { authorProfile: a.json.doc.id } })).status).toBe(200)
    expect((await call(`/api/users/${me.id}?depth=0`, { token: editor })).json.bio, 'empty profile bio shows the author bio').toBe('पुराना बायो')
    const bio = `दस साल से राजनीति और प्रशासन पर रिपोर्टिंग ${RUN}`
    const saved = await call(`/api/users/${me.id}`, { method: 'PATCH', token: editor, body: { bio } })
    expect(saved.status, saved.text.slice(0, 200)).toBe(200)
    expect((await call(`/api/authors/${a.json.doc.id}?depth=0`)).json.bio, 'copied to the author profile').toBe(bio)
    expect((await call(`/api/users/${me.id}`, { method: 'PATCH', token: reporter, body: { bio: 'x' } })).status, "nobody edits someone else's bio").toBe(403)
    await publish(editor, { author: a.json.doc.id })
    expect((await call(`/author/bio-writer-${RUN}`)).text, 'shown on the author page').toContain(bio)
  })
  it('twitter:site and fb:app_id come from Site settings; twitter:creator from the author', async () => {
    const bad = await call('/api/globals/site-settings', { method: 'POST', token: admin, body: { facebookAppId: 'abc' } })
    expect(bad.status, 'App ID must be numbers').toBe(400)
    const ok = await call('/api/globals/site-settings', { method: 'POST', token: admin, body: { facebookAppId: '123456789012345', social: { x: 'https://x.com/SachetTest' } } })
    expect(ok.status, ok.text.slice(0, 200)).toBe(200)
    const writer = await call('/api/authors', { method: 'POST', token: admin, body: { name: `X लेखक ${RUN}`, slug: `x-writer-${RUN}`, bio: 'परीक्षण', social: [{ label: 'X', url: 'https://x.com/WriterTest' }] } })
    expect(writer.status, writer.text.slice(0, 200)).toBe(201)
    const p = await publish(editor, { author: writer.json.doc.id })
    const html = (await call(`/${cat.slug}/${p.json.doc.slug}`)).text
    expect(meta(html, 'name', 'twitter:site')).toBe('@SachetTest')
    expect(meta(html, 'property', 'fb:app_id')).toBe('123456789012345')
    expect(meta(html, 'name', 'twitter:creator')).toBe('@WriterTest')
    expect(meta((await call('/')).text, 'name', 'twitter:site')).toBe('@SachetTest')
    expect(meta((await call(`/author/x-writer-${RUN}`)).text, 'name', 'twitter:creator')).toBe('@WriterTest')
    const ld = ldTypes((await call('/')).text)
    expect(ld).toContain('NewsMediaOrganization')
    const org = (await call('/')).text.match(/"@type":"NewsMediaOrganization".*?"sameAs":\[([^\]]*)\]/)?.[1] ?? ''
    expect(org, 'App ID is not a profile link').not.toContain('123456789012345')
    await call('/api/globals/site-settings', { method: 'POST', token: admin, body: { facebookAppId: '', social: { x: '' } } })
  })
  it('home: one H1 for the page, story headlines H3, category headings link, WebPage + ItemList schema, logo named', async () => {
    const html = (await call('/')).text
    const h1 = [...html.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((m) => m[1])
    expect(h1).toHaveLength(1)
    expect(h1[0]).toContain('ताज़ा हिंदी ख़बरें')
    expect(html).toMatch(/<h2><a href="\/[a-z-]+">/) // category block heading is a link to its page
    expect(html).toMatch(/<h3[^>]*><a [^>]*href="\/[a-z-]+\/[^"]+"/) // story headline H3 with its link
    expect(ldTypes(html)).toEqual(expect.arrayContaining(['WebPage', 'ItemList']))
    expect(html).toContain('role="img" aria-label="Sachet Today')
  })
  it('category page: first story H2, the rest H3; category label and author are links; ItemList schema', async () => {
    const html = (await call(`/${cat.slug}`)).text
    expect((html.match(/<h2 class="text-base/g) ?? []).length).toBe(1)
    expect((html.match(/<h3 class="text-base/g) ?? []).length).toBeGreaterThan(0)
    expect(html).toMatch(/<a class="tagpill[^"]*" href="\/[a-z-]+">/)
    expect(html).toMatch(/<a class="relative z-\[1\][^"]*" href="\/author\/[a-z0-9-]+">/)
    expect(ldTypes(html)).toEqual(expect.arrayContaining(['CollectionPage', 'ItemList', 'BreadcrumbList']))
  })
  it('Meta Keywords go into <meta name="keywords"> (before the tags) and news_keywords', async () => {
    const p = await publish(editor, { newsKeywords: ['UIDAI News', 'Aadhaar Update, आधार'] })
    expect(p.status, p.text.slice(0, 200)).toBe(201)
    expect(p.json.doc.newsKeywords, 'comma text split on save').toEqual(['UIDAI News', 'Aadhaar Update', 'आधार'])
    const html = (await call(`/${cat.slug}/${p.json.doc.slug}`)).text
    const kw = meta(html, 'name', 'keywords') ?? ''
    expect(kw.startsWith('UIDAI News,Aadhaar Update,आधार')).toBe(true)
    expect(kw).toContain(tag.name.trim())
    expect(meta(html, 'name', 'news_keywords')).toBe('UIDAI News, Aadhaar Update, आधार')
  })
  it('"मुख्य बातें": three short bullets even when sentences end with "." (regression 2026-12-24)', async () => {
    const long = 'Aadhaar Email Update: अगर आपके आधार कार्ड में अभी तक ईमेल आईडी अपडेट नहीं है या आप पुरानी ईमेल आईडी बदलना चाहते हैं, तो आपके पास अच्छा मौका है और यह काम घर बैठे हो सकता है.'
    const text = `${long} UIDAI की ओर से सुविधा फिलहाल मुफ्त दी जा रही है. इस सुविधा का अब तक 60 लाख लोग फायदा उठा चुके हैं. यह ऑफर 31 दिसंबर 2026 तक उपलब्ध है.`
    const p = await publish(editor, { body: lexical(text) })
    expect(p.status, p.text.slice(0, 200)).toBe(201)
    const html = (await call(`/${cat.slug}/${p.json.doc.slug}`)).text
    const box = html.match(/मुख्य बातें<\/b><ul[^>]*>(.*?)<\/ul>/s)?.[1] ?? ''
    const items = [...box.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1])
    expect(items).toHaveLength(3)
    for (const i of items) expect(i.length).toBeLessThanOrEqual(135)
    expect(items[1]).toContain('UIDAI की ओर से')
    expect(items[2]).toContain('60 लाख') // a fact with a number, not simply the next line
  })
  it('tag names are trimmed on save ("Us tarrif " → "Us tarrif")', async () => {
    const t = await call('/api/tags', { method: 'POST', token: admin, body: { name: `  Spaced   Tag ${RUN}  ` } })
    expect(t.status, t.text.slice(0, 200)).toBe(201)
    expect(t.json.doc.name).toBe(`Spaced Tag ${RUN}`)
  })
})

describe('newsroom workflows', () => {
  it('admin list order (Raghav 2026-12-27): newest published on top; editing a story never moves it, whatever column is sorted', async () => {
    const ids: number[] = []
    for (let i = 0; i < 3; i++) {
      const r = await publish(editor, { category: cat2.id })
      expect(r.status, r.text.slice(0, 200)).toBe(201)
      ids.push(r.json.doc.id)
      await new Promise((ok) => setTimeout(ok, 1100)) // distinct publish times
    }
    const order = async (sort: string) => {
      const q = `where[id][in]=${ids.join(',')}&draft=true&depth=0&limit=10&sort=${encodeURIComponent(sort)}`
      const r = await call(`/api/articles?${q}`, { token: editor })
      expect(r.status, r.text.slice(0, 200)).toBe(200)
      return r.json.docs.map((d: Json) => d.id)
    }
    const newestFirst = [...ids].reverse()
    expect(await order('-publishedAt')).toEqual(newestFirst)
    // Edit the OLDEST story (a draft save and a re-publish), as the team does: it must stay at the bottom.
    expect((await call(`/api/articles/${ids[0]}?draft=true`, { method: 'PATCH', token: editor, body: { summary: full().summary + ' संपादित' } })).status).toBe(200)
    expect((await call(`/api/articles/${ids[0]}`, { method: 'PATCH', token: editor, body: { _status: 'published' } })).status).toBe(200)
    for (const sort of ['-publishedAt', '-_status', 'needsApproval', '_status']) expect(await order(sort), `sorted by ${sort}`).toEqual(newestFirst)
  })
  it('Schedule (Raghav 2026-12-27): always a PUBLISH; incomplete story refused with reasons and left untouched; reschedule replaces; cancel removes', async () => {
    const draft = (over: Json = {}) => call('/api/articles?draft=true', { method: 'POST', token: editor, body: { ...full(over), _status: 'draft' } })
    const soon = (min: number) => new Date(Date.now() + min * 60_000).toISOString()
    const pending = async (id: number) => (await call(`/api/schedule-story?id=${id}`, { token: editor })).json.at as string | null
    const a = (await draft()).json.doc
    expect((await call('/api/schedule-story', { method: 'POST', body: { id: a.id, at: soon(30) } })).status, 'anonymous').toBe(403)
    expect((await call('/api/schedule-story', { method: 'POST', token: reporter, body: { id: a.id, at: soon(30) } })).status, 'reporter').toBe(403)
    expect((await call('/api/schedule-story', { method: 'POST', token: editor, body: { id: a.id, at: new Date(Date.now() - 60_000).toISOString() } })).status, 'time in the past').toBe(400)
    // incomplete (no tags): refused with the reason, and the trial publish left nothing behind
    const b = (await draft({ tags: [] })).json.doc
    const refused = await call('/api/schedule-story', { method: 'POST', token: editor, body: { id: b.id, at: soon(30) } })
    expect(refused.status).toBe(400)
    expect(refused.json.error).toContain('Tags')
    expect((await call(`/api/articles/${b.id}?draft=true&depth=0`, { token: editor })).json._status).toBe('draft')
    expect((await call(`/api/articles/${b.id}`)).status, 'not live after the trial').toBe(404)
    expect(await pending(b.id)).toBeNull()
    // complete draft: scheduled as a publish, still a draft until the time comes
    const ok = await call('/api/schedule-story', { method: 'POST', token: editor, body: { id: a.id, at: soon(30) } })
    expect(ok.status, ok.text).toBe(200)
    expect((await call(`/api/articles/${a.id}`)).status, 'still not live after the trial').toBe(404)
    expect(await pending(a.id), 'a pending PUBLISH (the GET lists publish jobs only)').toBe(ok.json.at)
    // reschedule replaces the old time; cancel removes it
    const again = await call('/api/schedule-story', { method: 'POST', token: editor, body: { id: a.id, at: soon(45) } })
    expect(again.status).toBe(200)
    expect(await pending(a.id), 'the earlier time is gone, only the new one is left').toBe(again.json.at)
    expect((await call('/api/schedule-story', { method: 'POST', token: editor, body: { id: a.id, cancel: true } })).status).toBe(200)
    expect(await pending(a.id)).toBeNull()
  })
  it('publish all drafts: editor/admin only; publishes complete drafts, keeps incomplete ones with a reason, never touches live stories', async () => {
    expect((await call('/api/publish-all')).status, 'anonymous').toBe(403)
    expect((await call('/api/publish-all', { token: reporter })).status, 'reporter').toBe(403)
    expect((await call('/api/publish-all', { method: 'POST', token: reporter, body: { ids: [1] } })).status).toBe(403)
    const complete = await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { ...full({ title: `पूरा ड्राफ़्ट ${RUN}` }), _status: 'draft' } })
    const incomplete = await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { title: `अधूरा ड्राफ़्ट ${RUN}`, _status: 'draft' } })
    const empty = await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { _status: 'draft' } })
    const live = await publish(editor, { title: `लाइव ख़बर ${RUN}` })
    for (const r of [complete, incomplete, empty, live]) expect(r.status, r.text.slice(0, 200)).toBe(201)
    await call(`/api/articles/${live.json.doc.id}?draft=true`, { method: 'PATCH', token: editor, body: { title: `लाइव ख़बर का अधूरा बदलाव ${RUN}`, _status: 'draft' } })
    const [C, I, E, L] = [complete, incomplete, empty, live].map((r) => r.json.doc.id)
    const list = await call('/api/publish-all', { token: editor })
    expect(list.status).toBe(200)
    const ids = (list.json.docs as Json[]).map((d) => d.id)
    expect(ids).toContain(C)
    expect(ids).toContain(I)
    expect(ids, 'empty draft (no title) is not listed').not.toContain(E)
    expect(ids, 'live story with unpublished edits is not listed').not.toContain(L)
    const res = await call('/api/publish-all', { method: 'POST', token: editor, body: { ids: [C, I, L] } })
    expect(res.status, res.text.slice(0, 300)).toBe(200)
    expect(res.json.published).toEqual([String(C)])
    expect(res.json.reasons[String(I)], 'incomplete draft gets a reason').toBeTruthy()
    expect(res.json.reasons[String(L)]).toMatch(/Skipped/)
    expect((await call(`/api/articles/${C}`)).status, 'complete draft is now public').toBe(200)
    expect((await call(`/api/articles/${I}`)).status, 'incomplete draft stays private').toBe(404)
    expect((await call(`/api/articles/${L}`)).json.title, 'live story keeps its published title').toBe(`लाइव ख़बर ${RUN}`)
    expect(((await call('/api/publish-all', { token: admin })).json.docs as Json[]).map((d) => d.id), 'admin can use it too').not.toContain(C)
  })
  it('approve: a reporter story with a photo is published with its own text', async () => {
    const r = await publish(reporter, { title: `रिपोर्टर की पूरी ख़बर ${RUN}` })
    const id = r.json.doc.id
    const a = await call('/api/pending-approval', { method: 'POST', token: editor, body: { ids: [id], action: 'approve' } })
    expect(a.status, a.text.slice(0, 300)).toBe(200)
    const pub = await call(`/api/articles/${id}?depth=0`)
    expect(pub.status).toBe(200)
    expect(pub.json.title).toBe(`रिपोर्टर की पूरी ख़बर ${RUN}`)
    expect(pub.json.needsApproval).toBe(false)
  })
  it('approve without a photo is refused and the story keeps waiting', async () => {
    const r = await publish(reporter, { heroImage: null, title: `बिना फ़ोटो ${RUN}` })
    const id = r.json.doc.id
    const a = await call('/api/pending-approval', { method: 'POST', token: editor, body: { ids: [id], action: 'approve' } })
    expect(JSON.stringify(a.json)).toMatch(/image|फ़ोटो|photo|fail/i)
    expect((await call(`/api/articles/${id}`)).status).toBe(404)
    const d = (await call(`/api/articles/${id}?draft=true&depth=0`, { token: editor })).json
    expect(d.needsApproval).toBe(true)
  })
  it('send back: the story returns to the writer with the note', async () => {
    const id = (await publish(reporter)).json.doc.id
    const a = await call('/api/pending-approval', { method: 'POST', token: editor, body: { ids: [id], action: 'send-back', note: 'फ़ोटो बदलें' } })
    expect(a.status).toBe(200)
    const d = (await call(`/api/articles/${id}?draft=true&depth=0`, { token: reporter })).json
    expect(d).toMatchObject({ needsApproval: false, reviewStatus: 'revision', reviewNote: 'फ़ोटो बदलें', _status: 'draft' })
  })
  it('reporters cannot approve, review or change Display Order', async () => {
    expect((await call('/api/pending-approval', { method: 'POST', token: reporter, body: { ids: [1], action: 'approve' } })).status).toBe(403)
    expect((await call('/api/article-review', { method: 'POST', token: reporter, body: { id: 1, action: 'reject' } })).status).toBe(403)
    expect((await call('/api/display-order', { method: 'POST', token: reporter, body: { ids: [1] } })).status).toBe(403)
  })
  it('Display Order: the chosen stories become the leads in that order; limits are enforced', async () => {
    const a = (await publish(editor)).json.doc
    const b = (await publish(editor)).json.doc
    const r = await call('/api/display-order', { method: 'POST', token: editor, body: { ids: [b.id, a.id] } })
    expect(r.status, r.text).toBe(200)
    const rank = async (id: number) => (await call(`/api/articles/${id}?depth=0`)).json.featuredRank
    expect([await rank(b.id), await rank(a.id)]).toEqual([1, 2])
    const home = await call('/')
    expect(home.text.indexOf(b.title)).toBeGreaterThan(-1)
    expect(home.text.indexOf(b.title)).toBeLessThan(home.text.indexOf(a.title))
    expect((await call('/api/display-order', { method: 'POST', token: editor, body: { ids: [a.id, a.id] } })).status).toBe(400)
    expect((await call('/api/display-order', { method: 'POST', token: editor, body: { ids: Array.from({ length: 14 }, (_, i) => i + 1) } })).status).toBe(400)
  })
  it('Display Order: a live story with an unpublished draft can be added; the draft stays; a never-published story is refused (Raghav 2026-12-26)', async () => {
    const a = (await publish(editor)).json.doc
    const draftTitle = `${a.title} — अधूरा ड्राफ़्ट`
    await call(`/api/articles/${a.id}?draft=true`, { method: 'PATCH', token: editor, body: { title: draftTitle, _status: 'draft' } })
    const r = await call('/api/display-order', { method: 'POST', token: editor, body: { ids: [a.id] } })
    expect(r.status, r.text).toBe(200)
    const live = (await call(`/api/articles/${a.id}?depth=0`)).json
    expect(live).toMatchObject({ _status: 'published', title: a.title, featured: true, featuredRank: 1 })
    const draft = (await call(`/api/articles/${a.id}?draft=true&depth=0`, { token: editor })).json
    expect(draft).toMatchObject({ _status: 'draft', title: draftTitle, featured: true, featuredRank: 1 })
    // An old form value cannot undo the order when the draft is published later.
    const pub = await call(`/api/articles/${a.id}`, { method: 'PATCH', token: editor, body: { title: draftTitle, _status: 'published', featured: false, featuredRank: null } })
    expect(pub.status, pub.text).toBe(200)
    expect((await call(`/api/articles/${a.id}?depth=0`)).json).toMatchObject({ title: draftTitle, featured: true, featuredRank: 1 })
    const never = (await call('/api/articles?draft=true', { method: 'POST', token: editor, body: { title: `कभी नहीं छपी ${RUN}`, _status: 'draft' } })).json.doc
    const refused = await call('/api/display-order', { method: 'POST', token: editor, body: { ids: [a.id, never.id] } })
    expect(refused.status).toBe(409)
    expect(refused.json.error).toContain('Not published yet')
  })
  it('home top = only Display Order stories; a headline edit shows on the home page at once (Raghav 2026-12-26)', async () => {
    const a = (await publish(editor)).json.doc
    const other = (await publish(editor)).json.doc // newest story, but not in Display Order
    expect((await call('/api/display-order', { method: 'POST', token: editor, body: { ids: [a.id] } })).status).toBe(200)
    const top = (html: string) => html.slice(html.indexOf('data-top-stories'), html.indexOf('</section>', html.indexOf('data-top-stories')))
    let home = (await call('/')).text
    expect(top(home)).toContain(a.title)
    expect(top(home)).not.toContain(other.title)
    const edited = `${a.title} (बदली हेडिंग)`
    const r = await call(`/api/articles/${a.id}`, { method: 'PATCH', token: editor, body: { title: edited, _status: 'published' } })
    expect(r.status, r.text.slice(0, 200)).toBe(200)
    home = (await call('/')).text
    expect(top(home)).toContain(edited)
  })
  // Scheduling itself is set from the admin form (a server function, not REST): covered in tests/e2e/admin.spec.ts.
  it('the jobs runner is closed to the public', async () => {
    expect([401, 403]).toContain((await call('/api/payload-jobs/run?allQueues=true')).status)
  })
  it('a banner shows on the site while active and disappears after expiry', async () => {
    const link = `https://example.com/ad-${RUN}`
    const b = await call('/api/banners', { method: 'POST', token: editor, body: { name: `Test ${RUN}`, placement: 'mobile_center_300x50', image: media.id, url: link, active: true } })
    expect(b.status, b.text.slice(0, 200)).toBe(201)
    expect((await call('/latest')).text).toContain(link)
    expect((await call('/')).text, 'no ads on the home page for now (2026-12-26)').not.toContain(link)
    expect((await call('/latest')).text, 'only the real banner, no empty box for the other screen size').not.toContain('विज्ञापन की जगह')
    // a date already over is refused (2026-12-31), so expire it 2 s from now and wait
    const exp = await call(`/api/banners/${b.json.doc.id}`, { method: 'PATCH', token: editor, body: { expiresAt: new Date(Date.now() + 2_000).toISOString() } })
    expect(exp.status, exp.text.slice(0, 200)).toBe(200)
    await new Promise((r) => setTimeout(r, 3_000))
    const after = (await call('/latest')).text
    expect(after).not.toContain(link)
    expect(after, 'no banner = no ad box at all (2026-12-26)').not.toContain('aria-label="विज्ञापन"')
    await call(`/api/banners/${b.json.doc.id}`, { method: 'DELETE', token: editor })
  })
  it('a category banner shows only on that category and replaces the "all pages" banner there (2026-12-30)', async () => {
    const cats = (await call('/api/categories?limit=50&depth=0', { token: admin })).json.docs as Json[]
    const uk = cats.find((c) => c.slug === 'uttarakhand')!
    const bihar = cats.find((c) => c.slug === 'bihar')!
    expect(uk && bihar, 'seed categories uttarakhand + bihar').toBeTruthy()
    const ids: number[] = []
    const add = async (placement: string, url: string, categories: number[] = []) => {
      const r = await call('/api/banners', { method: 'POST', token: editor, body: { name: `Test ${url}`, placement, image: media.id, url, active: true, categories } })
      expect(r.status, r.text.slice(0, 200)).toBe(201)
      ids.push(r.json.doc.id)
    }
    try {
      const allTop = `https://example.com/all-top-${RUN}`, ukTop = `https://example.com/uk-top-${RUN}`
      const allRail = `https://example.com/all-rail-${RUN}`, ukRail = `https://example.com/uk-rail-${RUN}`
      await add('mobile_center_300x50', allTop)
      await add('mobile_center_300x50', ukTop, [uk.id])
      await add('desktop_right_300x250', allRail)
      await add('desktop_right_300x250', ukRail, [uk.id])
      const ukPage = (await call('/uttarakhand')).text
      expect(ukPage, 'Uttarakhand page: its own top banner').toContain(ukTop)
      expect(ukPage, 'Uttarakhand page: the general top banner is replaced').not.toContain(allTop)
      expect(ukPage, 'Uttarakhand page: its own side banner').toContain(ukRail)
      expect(ukPage, 'one side banner per size').not.toContain(allRail)
      for (const path of ['/bihar', '/latest']) {
        const html = (await call(path)).text
        expect(html, `${path}: general banners`).toContain(allTop)
        expect(html, `${path}: general side banner`).toContain(allRail)
        expect(html, `${path}: no Uttarakhand banner`).not.toContain(ukTop)
        expect(html, `${path}: no Uttarakhand side banner`).not.toContain(ukRail)
      }
    } finally {
      for (const id of ids) await call(`/api/banners/${id}`, { method: 'DELETE', token: editor })
    }
  })
  it('"any size" ads: one upload for desktop + mobile, stacked inside the story, at its end and on top of list pages (2026-12-30)', async () => {
    const cats = (await call('/api/categories?limit=50&depth=0', { token: admin })).json.docs as Json[]
    const uk = cats.find((c) => c.slug === 'uttarakhand')!
    const bihar = cats.find((c) => c.slug === 'bihar')!
    const storyOf = async (cat: Json) => {
      const a = (await call(`/api/articles?limit=1&depth=0&where[category][equals]=${cat.id}&where[_status][equals]=published&where[type][not_equals]=live`, { token: admin })).json.docs[0] as Json
      expect(a, `a published ${cat.slug} story in the seed`).toBeTruthy()
      return `/${cat.slug}/${a.slug}`
    }
    const ids: number[] = []
    const add = async (placement: string, url: string, extra: Json = {}) => {
      const r = await call('/api/banners', { method: 'POST', token: editor, body: { name: `Test ${url}`, placement, image: media.id, url, active: true, ...extra } })
      expect(r.status, r.text.slice(0, 200)).toBe(201)
      ids.push(r.json.doc.id)
      return r.json.doc as Json
    }
    try {
      const mid = `https://example.com/any-mid-${RUN}`, endUk = `https://example.com/any-end-uk-${RUN}`
      const topAll = `https://example.com/any-top-${RUN}`, topUk = `https://example.com/any-top-uk-${RUN}`
      expect((await add('any_story_middle', mid)).device, 'no device given = Desktop + Mobile').toBe('both')
      await add('any_story_end', endUk, { device: 'mobile', categories: [uk.id] })
      await add('any_page_top', topAll)
      await add('any_page_top', topUk, { device: 'desktop', categories: [uk.id] })

      const ukStory = (await call(await storyOf(uk))).text
      expect(ukStory, 'all-pages ad inside every story').toContain(mid)
      expect(ukStory, 'Uttarakhand ad at the end of Uttarakhand stories').toContain(endUk)
      expect(ukStory.indexOf('data-spot="any_story_middle"'), 'inside the story comes before the end').toBeLessThan(ukStory.indexOf('data-spot="any_story_end"'))
      expect(ukStory, 'mobile-only ad is hidden on desktop').toMatch(/class="block sm:hidden" data-device="mobile"/)
      expect(ukStory, 'pictures go through the image optimizer (smaller WebP per screen)').toMatch(/src="\/_next\/image\?url=[^"]+&amp;w=\d+/)
      const biharStory = (await call(await storyOf(bihar))).text
      expect(biharStory).toContain(mid)
      expect(biharStory, 'no Uttarakhand ad on a Bihar story').not.toContain(endUk)

      const ukPage = (await call('/uttarakhand')).text
      expect(ukPage, 'top of the page: both ads, stacked').toContain(topAll)
      expect(ukPage.indexOf(topUk), 'the category ad comes first').toBeLessThan(ukPage.indexOf(topAll))
      expect(ukPage, 'desktop-only ad is hidden on phones').toMatch(/class="hidden sm:block" data-device="desktop"/)
      expect(ukPage, 'stories are not "any size" ad spots on list pages').not.toContain(mid)
      const biharPage = (await call('/bihar')).text
      expect(biharPage).toContain(topAll)
      expect(biharPage).not.toContain(topUk)
    } finally {
      for (const id of ids) await call(`/api/banners/${id}`, { method: 'DELETE', token: editor })
    }
  })
  it('banners: an expiry already over is refused; "Remove" keeps the banner for History with who added and removed it (2026-12-31)', async () => {
    const url = `https://example.com/history-${RUN}`
    const past = await call('/api/banners', { method: 'POST', token: editor, body: { name: 'Test past', placement: 'desktop_right_300x600', image: media.id, url, expiresAt: '2017-01-23T18:29:59.000Z' } })
    expect(past.status).toBe(400)
    expect(past.text).toContain('has already passed')
    const b = await call('/api/banners', { method: 'POST', token: editor, body: { name: 'Test history', placement: 'desktop_right_300x600', image: media.id, url } })
    expect(b.status, b.text.slice(0, 200)).toBe(201)
    const id = b.json.doc.id
    try {
      expect(b.json.doc.createdBy?.id ?? b.json.doc.createdBy, 'who added it').toBeTruthy()
      await expect.poll(async () => (await call('/latest')).text.includes(url), { timeout: 15_000 }).toBe(true)
      const r = await call(`/api/banners/${id}`, { method: 'PATCH', token: editor, body: { removedAt: new Date().toISOString() } })
      expect(r.status, r.text.slice(0, 200)).toBe(200)
      const doc = (await call(`/api/banners/${id}?depth=0`, { token: admin })).json
      expect(doc.active, 'removed = off').toBe(false)
      expect(doc.removedAt).toBeTruthy()
      expect(doc.removedBy, 'who removed it').toBe(doc.createdBy)
      expect((await call('/latest')).text, 'a removed banner is not on the website').not.toContain(url)
    } finally {
      await call(`/api/banners/${id}`, { method: 'DELETE', token: editor })
    }
  })
  it('newsletter sign-up: validates, ignores bots, does not reveal existing emails, rate-limits', async () => {
    const sub = (body: Json) => call('/subscribe', { method: 'POST', body })
    expect((await sub({ email: 'not-an-email' })).status).toBe(400)
    expect((await sub({ email: `bot-${RUN}@t.local`, website: 'http://spam' })).status).toBe(200)
    expect((await sub({ email: `Reader-${RUN}@T.local` })).status).toBe(200)
    expect((await sub({ email: `reader-${RUN}@t.local` })).status).toBe(200)
    const list = (await call(`/api/subscribers?limit=10&where[email][contains]=${RUN}`, { token: admin })).json.docs as Json[]
    expect(list.map((d) => d.email)).toEqual([`reader-${RUN}@t.local`])
    let last = 0
    for (let i = 0; i < 3; i++) last = (await sub({ email: `x${i}-${RUN}@t.local` })).status
    expect(last).toBe(429)
  })
})

describe('uploads and private data', () => {
  const upload = async (token: string, name: string, type: string, bytes: Uint8Array | string) => {
    const fd = new FormData()
    fd.append('file', new Blob([bytes], { type }), name)
    fd.append('_payload', JSON.stringify({ alt: 'test', credit: 'test' }))
    const r = await fetch(BASE + '/api/media', { method: 'POST', headers: { Authorization: `JWT ${token}` }, body: fd })
    return { status: r.status, text: await r.text() }
  }
  it('an SVG (can carry a script) cannot be uploaded', async () => {
    const r = await upload(editor, `x-${RUN}.svg`, 'image/svg+xml', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
    expect(r.status, r.text.slice(0, 200)).toBe(400)
  })
  it('a camera-size photo is shrunk on upload to at most 1600 px (smaller files, longer free storage)', async () => {
    const sharp = (await import('sharp')).default
    const big = await sharp({ create: { width: 4000, height: 3000, channels: 3, background: { r: 30, g: 80, b: 160 } } }).jpeg({ quality: 95 }).toBuffer()
    const r = await upload(editor, `big-${RUN}.jpg`, 'image/jpeg', new Uint8Array(big))
    expect(r.status, r.text.slice(0, 200)).toBe(201)
    const doc = JSON.parse(r.text).doc
    expect(Math.max(doc.width, doc.height)).toBe(1600)
    expect(doc.width / doc.height).toBeCloseTo(4 / 3, 2)
    expect(doc.sizes.hero.width, 'story size still made').toBe(1280)
    const small = await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 200, g: 40, b: 40 } } }).png().toBuffer()
    const s = await upload(editor, `small-${RUN}.png`, 'image/png', new Uint8Array(small))
    expect(JSON.parse(s.text).doc.width, 'small photos are not enlarged').toBe(900)
  })
  it('an HTML file pretending to be a photo cannot be uploaded', async () => {
    const r = await upload(editor, `x-${RUN}.png`, 'image/png', '<html><script>alert(1)</script></html>')
    expect(r.status, r.text.slice(0, 200)).toBe(400)
  })
  it("other people's phone numbers are hidden from editors and reporters; admin sees them", async () => {
    await call(`/api/users/${reporterId}`, { method: 'PATCH', token: admin, body: { phone: '9999999999' } })
    for (const t of [reporter2, editor]) expect((await call('/api/users?limit=100', { token: t })).text).not.toContain('9999999999')
    expect((await call('/api/users?limit=100', { token: admin })).text).toContain('9999999999')
    expect((await call('/api/users/me', { token: reporter })).text).toContain('9999999999')
  })
})

describe('no draft leaks to the public', () => {
  let a: Json
  beforeAll(async () => {
    a = (await publish(editor)).json.doc
    await call(`/api/articles/${a.id}?draft=true`, { method: 'PATCH', token: editor, body: { title: `गुप्त बदलाव ${RUN}`, _status: 'draft' } })
  })
  it('REST ?draft=true shows the public only the published text', async () => {
    const r = await call(`/api/articles/${a.id}?draft=true`)
    expect(r.text).not.toContain(`गुप्त बदलाव ${RUN}`)
    const l = await call(`/api/articles?draft=true&limit=100&where[id][equals]=${a.id}`)
    expect(l.text).not.toContain(`गुप्त बदलाव ${RUN}`)
  })
  it('version history is not public', async () => {
    const r = await call(`/api/articles/versions?limit=5`)
    expect([401, 403]).toContain(r.status)
  })
  it('GraphQL is switched off (unused; one less public endpoint)', async () => {
    const r = await call('/api/graphql', { method: 'POST', body: { query: `{ Articles(draft: true, limit: 100) { docs { id title } } }` } })
    expect(r.status).not.toBe(200)
    expect(r.text).not.toContain(`गुप्त बदलाव ${RUN}`)
  })
  it('the preview page asks a visitor to log in instead of showing the draft', async () => {
    const r = await call(`/preview/${a.id}`)
    expect(r.text).not.toContain(`गुप्त बदलाव ${RUN}`)
    expect(r.text).toContain('log in')
  })
})

describe('public pages open', () => {
  it.each([
    ['/', 200], ['/latest', 200], ['/live', 200], ['/web-stories', 200], ['/rashifal', 200], ['/search?q=test', 200],
    ['/author/news-desk', 200], ['/author/no-such-person', 404], ['/india', 200], ['/india?page=2', 200], ['/india?page=abc', 200],
    ['/manifest.webmanifest', 200], ['/ads.txt', 200], ['/og-default.png', 200],
  ])('%s → %i', async (path, code) => {
    const r = await call(path as string)
    expect(r.status, r.text.slice(0, 120)).toBe(code)
  })
  it('the site icon linked from the page loads', async () => {
    const href = (await call('/')).text.match(/<link rel="icon" href="([^"]+)"/)?.[1]
    expect(href).toBeTruthy()
    expect((await call(href!.replace(/&amp;/g, '&'))).status).toBe(200)
  })
  it('a far page number of a section is a 404, not an empty page', async () => {
    expect((await call('/india?page=9999')).status).toBe(404)
  })
})

describe('categories hidden from the menu (crime, politics)', () => {
  it('a story that already has a hidden category can still be edited and saved', async () => {
    const make = await call('/api/categories', { method: 'POST', token: admin, body: { name: `छिपी ${RUN}`, slug: `hidden-${RUN}` } })
    expect(make.status, make.text.slice(0, 200)).toBe(201)
    const hid = make.json.doc
    const s = await publish(admin, { category: hid.id })
    expect(s.status, s.text.slice(0, 300)).toBe(201)
    expect((await call(`/api/categories/${hid.id}`, { method: 'PATCH', token: admin, body: { showInMenu: false, showOnHome: false } })).status).toBe(200)
    const edit = await call(`/api/articles/${s.json.doc.id}`, { method: 'PATCH', token: admin, body: { title: `${s.json.doc.title} (सुधार)` } })
    expect(edit.status, edit.text.slice(0, 300)).toBe(200)
    await call(`/api/categories/${hid.id}`, { method: 'PATCH', token: admin, body: { showInMenu: true, showOnHome: true } }) // leave the test database as found
  })
})
