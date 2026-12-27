import { expect, test, type Page } from '@playwright/test'

/** Public website at phone and desktop width: every page opens cleanly, fits the screen and is SEO-complete. */

// The top of the home page shows ONLY the Display Order stories (Raghav 2026-12-26): give it 13 so the layout tests
// have a big story and 12 small cards. Same order for both devices, so setting it twice is harmless.
const ADMIN = { email: process.env.TEST_ADMIN_EMAIL || 'admin@sachet.local', password: process.env.TEST_ADMIN_PASSWORD || 'Sachet#Dev2026' }
let ordered: number[] = []
test.beforeAll(async ({ request }) => {
  const token = (await (await request.post('/api/users/login', { data: ADMIN })).json()).token as string
  const H = { Authorization: `JWT ${token}` }
  const docs = (await (await request.get('/api/articles?where[_status][equals]=published&sort=id&limit=13&depth=0', { headers: H })).json()).docs as { id: number }[]
  ordered = docs.map((d) => d.id)
  const r = await request.post('/api/display-order', { headers: H, data: { ids: ordered } })
  expect(r.status()).toBe(200)
})

type Issues = { console: string[]; page: string[]; failed: string[] }
function watch(page: Page): Issues {
  const i: Issues = { console: [], page: [], failed: [] }
  page.on('console', (m) => m.type() === 'error' && i.console.push(m.text().slice(0, 200)))
  page.on('pageerror', (e) => i.page.push(e.message.slice(0, 200)))
  page.on('response', (r) => {
    const u = r.url()
    if (r.status() >= 400 && new URL(u).origin === new URL(page.url() || u).origin && !u.includes('/_next/webpack-hmr')) i.failed.push(`${r.status()} ${u}`)
  })
  return i
}

/** Checks every page must pass. */
async function healthy(page: Page, i: Issues) {
  const f = await page.evaluate(() => {
    const canon = document.querySelector('link[rel=canonical]')?.getAttribute('href') ?? ''
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => {
      try { JSON.parse(s.textContent || ''); return 'ok' } catch { return 'bad' }
    })
    const imgs = [...document.images].filter((im) => im.getBoundingClientRect().width > 0)
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      h1: document.querySelectorAll('h1').length,
      canon,
      title: document.title,
      desc: document.querySelector('meta[name=description]')?.getAttribute('content') ?? '',
      ldBad: ld.filter((x) => x === 'bad').length,
      noAlt: imgs.filter((im) => !im.hasAttribute('alt')).map((im) => im.src.slice(0, 80)),
      lang: document.documentElement.lang,
    }
  })
  expect(f.overflow, 'page must not be wider than the screen').toBeLessThanOrEqual(0)
  expect(f.h1, 'exactly one H1').toBe(1)
  expect(f.canon, 'absolute canonical URL').toMatch(/^https?:\/\//)
  expect(f.title.length, 'title').toBeGreaterThan(5)
  expect(f.desc.length, 'meta description').toBeGreaterThan(20)
  expect(f.ldBad, 'JSON-LD must be valid JSON').toBe(0)
  expect(f.noAlt, 'every image has an alt attribute').toEqual([])
  expect(f.lang).toMatch(/^hi/)
  expect(i.page, 'no JavaScript errors').toEqual([])
  expect(i.console.filter((c) => !/Download the React DevTools|\[HMR\]|webpack-hmr|favicon/i.test(c)), 'no console errors').toEqual([])
  expect(i.failed, 'no failed requests (404/500) on the page').toEqual([])
}

let storyPath = ''
test.beforeAll(async ({ request }) => {
  const r = await request.get('/api/articles?limit=1&depth=1&sort=-publishedAt&where[type][equals]=article')
  const d = (await r.json()).docs[0]
  storyPath = `/${d.category.slug}/${d.slug}`
})

const PAGES = ['/', '/latest', '/india', '/live', '/news-flash', '/search?q=%E0%A4%A8%E0%A4%AE%E0%A5%82%E0%A4%A8%E0%A4%BE', '/web-stories', '/rashifal', '/author/news-desk', '/topic/namuna']

for (const path of PAGES) {
  test(`page ${decodeURIComponent(path)} opens cleanly`, async ({ page }) => {
    const i = watch(page)
    const res = await page.goto(path, { waitUntil: 'load' })
    expect(res?.status()).toBe(200)
    await page.waitForTimeout(800)
    await healthy(page, i)
  })
}

test('story page: readable Hindi text, A−/A+ changes body and summary together, share works', async ({ page, context }) => {
  const i = watch(page)
  await page.goto(storyPath, { waitUntil: 'load' })
  await healthy(page, i)
  const size = () => page.evaluate(() => ({
    body: parseFloat(getComputedStyle(document.querySelector('.prose-hi p')!).fontSize),
    lh: parseFloat(getComputedStyle(document.querySelector('.prose-hi p')!).lineHeight) / parseFloat(getComputedStyle(document.querySelector('.prose-hi p')!).fontSize),
    summary: parseFloat(getComputedStyle(document.querySelector('.summary-hi')!).fontSize),
  }))
  const a = await size()
  expect(a.body).toBe(a.summary)
  expect(a.lh, 'Hindi line height ≥ 1.65').toBeGreaterThanOrEqual(1.65)
  await page.getByRole('button', { name: /A\+/ }).click()
  const b = await size()
  expect(b.body).toBeGreaterThan(a.body)
  expect(b.body).toBe(b.summary)
  await page.getByRole('button', { name: /A−/ }).click()
  await page.getByRole('button', { name: /A−/ }).click()
  expect((await size()).body).toBeLessThan(a.body)
  // reload keeps the reader's choice
  await page.reload()
  // the size must already be right before scripts finish loading (no jump)
  expect((await size()).body).toBeLessThan(a.body)
  await page.evaluate(() => localStorage.removeItem('sn-fs2'))
  await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
  await page.evaluate(() => { (navigator as { share?: unknown }).share = undefined })
  await page.getByRole('button', { name: 'शेयर करें' }).click()
  await expect(page.getByText('लिंक कॉपी हुआ')).toBeVisible()
})

test('red News Flash bar: one headline, standing still, no arrow; tapping it opens the News Flash page with times', async ({ page }) => {
  await page.goto('/')
  const bar = page.locator('[aria-label="News Flash"]')
  await expect(bar).toBeVisible()
  await expect(bar).toContainText('NEWS FLASH')
  await expect(bar.locator('details, summary, svg')).toHaveCount(0) // no "और N" / down arrow
  const x = await bar.locator('a').boundingBox()
  await page.waitForTimeout(800)
  expect((await bar.locator('a').boundingBox())?.x).toBe(x?.x) // not scrolling sideways
  // As wide as the menu items (Raghav 2026-12-27): starts at होम, ends where the menu ends, never edge to edge.
  const home = await page.locator('nav.cats a').first().boundingBox()
  const nav = await page.locator('nav.cats').boundingBox()
  const last = await page.locator('nav.cats a').last().boundingBox()
  const vw = page.viewportSize()!.width
  expect(Math.abs((x?.x ?? 0) - (home?.x ?? 0))).toBeLessThanOrEqual(2)
  expect(Math.abs((x?.x ?? 0) + (x?.width ?? 0) - ((nav?.x ?? 0) + (nav?.width ?? 0)))).toBeLessThanOrEqual(2)
  expect((x?.x ?? 0) + (x?.width ?? 0)).toBeLessThanOrEqual(vw - 10)
  // when every section fits (no sideways scroll), the bar ends exactly at the last section
  if ((last?.x ?? 0) + (last?.width ?? 0) <= (nav?.x ?? 0) + (nav?.width ?? 0)) expect(Math.abs((x?.x ?? 0) + (x?.width ?? 0) - ((last?.x ?? 0) + (last?.width ?? 0)))).toBeLessThanOrEqual(2)
  await bar.locator('a').click()
  await page.waitForURL(/\/news-flash$/)
  await expect(page.locator('h1')).toContainText('News Flash')
  const rows = page.locator('[data-flash-page] li')
  expect(await rows.count()).toBeGreaterThan(0)
  await expect(rows.first().locator('time')).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/news-flash$/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})

test('home top shows only Display Order stories, in that order (a newer story not in the order is not there)', async ({ page, request }) => {
  const newest = (await (await request.get('/api/articles?where[_status][equals]=published&sort=-publishedAt&limit=30&depth=0')).json()).docs as { id: number; slug: string }[]
  const outside = newest.find((d) => !ordered.includes(d.id))
  await page.goto('/')
  const links = await page.locator('[data-top-stories] article h3 a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))
  expect(links).toHaveLength(Math.min(ordered.length, 13))
  if (outside) expect(links.some((h) => h?.endsWith(`/${outside.slug}`))).toBe(false)
})

test('home: no ad boxes on the home page; a story has no ad inside it and no "report a mistake" line; photo credit in brackets', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('main .ad')).toHaveCount(0)
  await page.locator('[data-top-stories] article h3 a').first().click()
  await page.waitForLoadState('load')
  await expect(page.locator('.prose-hi .ad')).toHaveCount(0)
  await expect(page.getByText('विज्ञापन की जगह')).toHaveCount(0)
  await expect(page.getByText('कोई ग़लती दिखी')).toHaveCount(0)
  await expect(page.locator('a[href*="reddit.com/submit"]').first()).toBeVisible()
  const cap = page.locator('figure figcaption').first()
  if (await cap.count()) await expect(cap).toHaveText(/\(.+\)$/)
})

test('tapping the logo or होम on the home page loads the page again (fresh), not nothing', async ({ page, isMobile }) => {
  await page.goto('/')
  await page.evaluate(() => ((window as unknown as { __mark: number }).__mark = 1))
  await page.locator('header a[aria-label="Sachet Today – होम"]').locator('visible=true').first().click()
  await page.waitForLoadState('load')
  expect(await page.evaluate(() => (window as unknown as { __mark?: number }).__mark)).toBeUndefined() // a real reload
  if (!isMobile) {
    await page.evaluate(() => ((window as unknown as { __mark: number }).__mark = 1))
    await page.locator('nav.cats a', { hasText: 'होम' }).click()
    await page.waitForLoadState('load')
    expect(await page.evaluate(() => (window as unknown as { __mark?: number }).__mark)).toBeUndefined()
  }
})

test('a wrong URL shows the 404 page with a way back', async ({ page }) => {
  const res = await page.goto('/india/no-such-story-xyz')
  expect(res?.status()).toBe(404)
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  await expect(page.locator('a[href="/"]').first()).toBeVisible()
})

test('every link on the home page and a story page leads somewhere (no 404)', async ({ page, request }) => {
  test.setTimeout(15 * 60_000) // the dev server builds each page on first visit
  const links = new Set<string>()
  for (const p of ['/', storyPath]) {
    await page.goto(p, { waitUntil: 'load' })
    for (const h of await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href)))
      if (h.startsWith(new URL(page.url()).origin) && !h.includes('#')) links.add(h.split('?')[0])
  }
  const bad: string[] = []
  const queue = [...links]
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let l = queue.shift(); l; l = queue.shift()) {
      // one retry: the dev server sometimes drops a connection while it builds a page for the first time
      const get = () => request.get(l, { maxRedirects: 5, timeout: 120_000 })
      const r = await get().catch(() => get())
      if (r.status() >= 400) bad.push(`${r.status()} ${l}`)
    }
  }))
  expect(bad, `${links.size} links checked`).toEqual([])
})

test('newsletter box: a reader can subscribe', async ({ page }) => {
  await page.goto('/#subscribe')
  const box = page.locator('#subscribe')
  await box.getByRole('textbox', { name: 'ईमेल' }).fill(`reader-${Date.now()}@example.com`)
  await box.getByRole('button', { name: 'Subscribe' }).click()
  await expect(box.getByRole('status')).toContainText('धन्यवाद')
})

test('dark mode reads well and still fits the screen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(storyPath)
  const c = await page.evaluate(() => {
    const p = document.querySelector('.prose-hi p')!
    return { color: getComputedStyle(p).color, bg: getComputedStyle(document.body).backgroundColor, overflow: document.documentElement.scrollWidth - innerWidth }
  })
  expect(c.overflow).toBeLessThanOrEqual(0)
  expect(c.color).not.toBe(c.bg)
})

test.describe('phone only', () => {
  test.skip(({ isMobile }) => !isMobile, 'phone layout')
  test('menu drawer opens, shows sections, closes with ✕ and Esc', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'मेन्यू खोलें' }).click()
    const drawer = page.locator('#drawer')
    await expect(drawer).toHaveClass(/open/)
    await expect(drawer.getByRole('link', { name: 'ताजा खबरें' })).toBeVisible()
    await page.getByRole('button', { name: 'मेन्यू बंद करें' }).click()
    await expect(drawer).not.toHaveClass(/open/)
    await page.getByRole('button', { name: 'मेन्यू खोलें' }).click()
    await page.keyboard.press('Escape')
    await expect(drawer).not.toHaveClass(/open/)
  })
  test('bottom bar takes the reader to latest news and search', async ({ page }) => {
    await page.goto('/')
    const bar = page.locator('nav.fixed.bottom-0')
    await expect(bar).toBeVisible()
    await bar.getByRole('link').nth(1).click()
    await expect(page).toHaveURL(/\/latest/)
  })
  test('header buttons are big enough to tap (≥ 44 px)', async ({ page }) => {
    await page.goto('/')
    for (const name of ['मेन्यू खोलें', 'खोजें']) {
      const b = await page.getByRole(name === 'खोजें' ? 'link' : 'button', { name }).first().boundingBox()
      expect(Math.min(b!.width, b!.height), name).toBeGreaterThanOrEqual(44)
    }
  })
  test('home: story no. 1 big, then compact rows with the photo on the left', async ({ page }) => {
    await page.goto('/')
    const box = await page.evaluate(() => {
      const top = document.querySelector('[data-top-stories]')!
      const [lead, ...small] = Array.from(top.querySelectorAll('article'))
      const row = small[0], t = row.querySelector('.thumb')!.getBoundingClientRect(), h = row.querySelector('h3')!.getBoundingClientRect()
      return { leadW: lead.getBoundingClientRect().width, vw: document.documentElement.clientWidth, small: small.length, photoLeft: t.left < h.left, thumbW: t.width }
    })
    expect(box.leadW).toBeGreaterThan(box.vw * 0.85) // the big story uses the full width
    expect(box.small).toBeGreaterThan(0)
    expect(box.photoLeft).toBe(true)
    expect(box.thumbW).toBeLessThan(130)
  })
})

test.describe('desktop only', () => {
  test.skip(({ isMobile }) => !!isMobile, 'desktop layout')
  test('home: story no. 1 big on the left, 4 small stories beside it, the rest below in rows of 4', async ({ page }) => {
    await page.goto('/')
    const r = await page.evaluate(() => {
      const top = document.querySelector('[data-top-stories]')!
      const cards = Array.from(top.querySelectorAll('article')).map((a) => a.getBoundingClientRect())
      const [lead, ...small] = cards
      return { lead: { l: lead.left, r: lead.right, b: lead.bottom, w: lead.width }, side: small.slice(0, 4).map((c) => ({ l: c.left, t: c.top })), below: small.slice(4, 8).map((c) => ({ t: c.top, w: c.width })) }
    })
    expect(r.side).toHaveLength(4)
    for (const s of r.side) expect(s.l).toBeGreaterThan(r.lead.r) // beside the big story
    expect(r.below).toHaveLength(4)
    for (const b of r.below) expect(b.t).toBeGreaterThanOrEqual(r.lead.b) // under it
    expect(new Set(r.below.map((b) => Math.round(b.t))).size).toBe(1) // one row of 4
    expect(r.lead.w).toBeGreaterThan(r.below[0].w * 2)
  })
  test('section links are visible in the header and the bottom bar is hidden', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('nav.cats')).toBeVisible()
    await expect(page.locator('nav.fixed.bottom-0')).toBeHidden()
  })
})
