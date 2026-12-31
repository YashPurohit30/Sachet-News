import { deflateSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

/** The CMS at phone and desktop width: every screen opens cleanly, and the real newsroom flows work by tapping. */

const ADMIN = { email: process.env.TEST_ADMIN_EMAIL || 'admin@sachet.local', password: process.env.TEST_ADMIN_PASSWORD || 'Sachet#Dev2026' }
const RUN = Date.now().toString(36)
const PW = 'Test#Pass2026'

async function apiLogin(request: APIRequestContext, email: string, password: string) {
  return (await (await request.post('/api/users/login', { data: { email, password } })).json()).token as string
}
async function uiLogin(page: Page, email: string, password: string) {
  await page.goto('/admin/login')
  await page.fill('#field-email', email)
  await page.fill('#field-password', password)
  await page.click('button[type=submit]')
  await page.waitForURL(/\/admin(?!\/login)/, { timeout: 90_000 })
}
function watch(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push('page: ' + e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && !/Download the React DevTools|webpack-hmr|\[HMR\]|Failed to load resource: the server responded with a status of 404 \(Not Found\)/i.test(m.text()) && errors.push('console: ' + m.text().slice(0, 200)))
  return errors
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)

/** Opens Create, waits for the new draft's own URL. */
async function createStory(page: Page) {
  await page.goto('/admin/collections/articles/create')
  await page.waitForURL(/articles\/\d+/, { timeout: 90_000 })
  await expect(page.locator('#field-title')).toBeVisible()
}
async function pick(page: Page, fieldId: string, text?: string) {
  await page.locator(`#${fieldId} .rs__control`).click()
  const opt = text ? page.locator('.rs__option', { hasText: text }).first() : page.locator('.rs__option').first()
  await opt.click()
  await page.keyboard.press('Escape')
}
async function typeBody(page: Page, text: string) {
  const ed = page.locator('.rich-text-lexical [contenteditable=true]').first()
  await ed.click()
  await page.keyboard.type(text)
}
async function chooseExistingImage(page: Page) {
  await page.locator('#field-heroImage .upload__listToggler').click()
  const drawer = page.getByRole('dialog', { name: /list-drawer/ })
  await expect(drawer).toBeVisible()
  await drawer.getByRole('row').nth(1).getByRole('button').first().click()
  await expect(drawer).toBeHidden()
  await expect(page.locator('#field-heroImage').getByText(/\.(png|jpe?g|webp)/i).first()).toBeVisible()
}

let editorEmail = '', reporterEmail = ''
test.beforeAll(async ({ request }) => {
  const admin = await apiLogin(request, ADMIN.email, ADMIN.password)
  expect(admin, 'seed admin login').toBeTruthy()
  editorEmail = `e2e-editor-${RUN}-${test.info().project.name}@test.local`
  reporterEmail = `e2e-reporter-${RUN}-${test.info().project.name}@test.local`
  for (const [email, role] of [[editorEmail, 'editor'], [reporterEmail, 'reporter']]) {
    const r = await request.post('/api/users', { headers: { Authorization: `JWT ${admin}` }, data: { email, password: PW, name: `${role} e2e`, role } })
    expect(r.status(), await r.text()).toBe(201)
  }
})

test('login page fits the screen and rejects a wrong password', async ({ page }) => {
  await page.goto('/admin/login')
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  await page.fill('#field-email', ADMIN.email)
  await page.fill('#field-password', 'wrong-password')
  await page.click('button[type=submit]')
  await expect(page.getByText(/incorrect|invalid|गलत/i).first()).toBeVisible()
  await expect(page).toHaveURL(/\/admin\/login/)
})

const SCREENS = [
  '/admin', '/admin/collections/articles', '/admin/collections/articles?status=draft', '/admin/collections/articles?trash=true',
  '/admin/breaking-news', '/admin/news-flash', '/admin/display-order', '/admin/post-approval', '/admin/banners', '/admin/unused-media',
  '/admin/collections/categories', '/admin/collections/tags', '/admin/collections/authors', '/admin/collections/media', '/admin/collections/users',
  '/admin/collections/pages', '/admin/collections/web-stories', '/admin/collections/horoscopes', '/admin/collections/push-notifications',
  '/admin/collections/subscribers', '/admin/collections/activity-log', '/admin/collections/redirects', '/admin/globals/site-settings',
  '/admin/collections/articles/create', '/admin/collections/tags/create', '/admin/collections/authors/create',
]
test('every admin screen opens without errors and fits the screen', async ({ page }) => {
  test.setTimeout(15 * 60_000)
  await uiLogin(page, ADMIN.email, ADMIN.password)
  const problems: string[] = []
  for (const path of SCREENS) {
    const errors = watch(page)
    const res = await page.goto(path, { waitUntil: 'load', timeout: 120_000 })
    await page.waitForTimeout(1500)
    const status = res?.status() ?? 0
    const o = await overflow(page)
    if (status >= 400) problems.push(`${path}: HTTP ${status}`)
    if (o > 0) problems.push(`${path}: ${o}px wider than the screen`)
    if (await page.getByText(/something went wrong|Application error|Unhandled Runtime Error/i).count()) problems.push(`${path}: error message on screen`)
    for (const e of errors) problems.push(`${path}: ${e}`)
    page.removeAllListeners('console'); page.removeAllListeners('pageerror')
  }
  expect(problems).toEqual([])
})

test('a typed draft is saved by itself and survives opening Create again (regression 2026-12-22)', async ({ page, request }) => {
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const id = page.url().match(/articles\/(\d+)/)![1]
  await page.fill('#field-title', `ड्राफ़्ट बचना चाहिए ${RUN}`)
  await typeBody(page, 'यह ड्राफ़्ट अपने आप सेव होना चाहिए।')
  await page.waitForTimeout(6000) // autosave runs every 3 s
  await page.reload()
  await expect(page.locator('#field-title')).toHaveValue(`ड्राफ़्ट बचना चाहिए ${RUN}`)
  await expect(page.locator('.rich-text-lexical [contenteditable=true]').first()).toContainText('अपने आप सेव')
  await createStory(page)
  await createStory(page)
  const token = await apiLogin(request, editorEmail, PW)
  const r = await request.get(`/api/articles/${id}?draft=true&depth=0`, { headers: { Authorization: `JWT ${token}` } })
  expect((await r.json()).title).toBe(`ड्राफ़्ट बचना चाहिए ${RUN}`)
  await page.goto('/admin/collections/articles?status=draft')
  await expect(page.getByText(`ड्राफ़्ट बचना चाहिए ${RUN}`)).toBeVisible()
})

test('REGRESSION autosave race: a photo picked and text typed during a slow autosave are both kept', async ({ page, request }) => {
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const id = page.url().match(/articles\/(\d+)/)![1]
  let sent = 0
  // make every autosave answer arrive 4 s late, like a slow phone connection
  await page.route('**/api/articles/*?autosave=true*', async (route) => { sent++; await new Promise((r) => setTimeout(r, 4000)); await route.continue().catch(() => {}) })
  await page.fill('#field-title', `धीमा ऑटोसेव ${RUN}`)
  await expect.poll(() => sent, { timeout: 20_000 }).toBeGreaterThan(0) // an autosave is now on its way
  await chooseExistingImage(page)
  await page.locator('#field-summary').fill('ऑटोसेव के बीच लिखा गया सार')
  await page.waitForTimeout(9000)
  await expect(page.locator('#field-summary')).toHaveValue('ऑटोसेव के बीच लिखा गया सार')
  await page.unrouteAll({ behavior: 'ignoreErrors' })
  await page.waitForTimeout(6000)
  const token = await apiLogin(request, editorEmail, PW)
  const d = await (await request.get(`/api/articles/${id}?draft=true&depth=0`, { headers: { Authorization: `JWT ${token}` } })).json()
  expect(d.summary).toBe('ऑटोसेव के बीच लिखा गया सार')
  expect(d.heroImage).toBeTruthy()
})

test('an editor publishes a full story from the form and it opens on the site', async ({ page, request }) => {
  test.setTimeout(5 * 60_000)
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const title = `पूरी ख़बर फ़ॉर्म से ${RUN} ${test.info().project.name}`
  const slug = `form-story-${RUN}-${test.info().project.name}`
  await page.fill('#field-title', title)
  await page.locator('#field-slug').pressSequentially(`Form Story ${RUN} ${test.info().project.name}`)
  await expect(page.locator('#field-slug')).toHaveValue(slug.toLowerCase())
  await page.fill('#field-summary', 'फ़ॉर्म से भरी गई परीक्षण ख़बर का सार, जो पूरी जाँच के लिए काफ़ी लंबा है।')
  await typeBody(page, 'फ़ॉर्म से लिखी गई बॉडी।')
  await chooseExistingImage(page)
  await pick(page, 'field-category', 'देश')
  await pick(page, 'field-tags')
  await page.fill('#field-metaTitle', 'फ़ॉर्म मेटा टाइटल')
  await page.fill('#field-metaDescription', 'फ़ॉर्म से भरा गया मेटा विवरण जो काफ़ी लंबा है ताकि सत्तर अक्षर की सीमा पार हो।')
  await page.getByRole('button', { name: /^Publish( changes)?$/ }).first().click()
  await page.waitForURL(/\/admin\/collections\/articles\/?(\?.*)?$/, { timeout: 60_000 }) // after Publish → the Articles list (Raghav 2026-12-27)
  const token = await apiLogin(request, editorEmail, PW)
  const doc = (await (await request.get(`/api/articles?where[slug][equals]=${slug.toLowerCase()}&depth=1`, { headers: { Authorization: `JWT ${token}` } })).json()).docs[0]
  expect(doc?._status).toBe('published')
  const res = await page.goto(`/${doc.category.slug}/${doc.slug}`)
  expect(res?.status()).toBe(200)
  await expect(page.locator('h1')).toContainText(title)
})

test('a publish that the server refuses (no photo) keeps the form open, it does not jump to Home', async ({ page }) => {
  test.setTimeout(4 * 60_000)
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const url = page.url()
  await page.fill('#field-title', `बिना फ़ोटो ${RUN} ${test.info().project.name}`)
  await page.locator('#field-slug').pressSequentially(`no photo ${RUN} ${test.info().project.name}`)
  await page.fill('#field-summary', 'बिना फ़ोटो वाली परीक्षण ख़बर का सार जो काफ़ी लंबा है।')
  await typeBody(page, 'बॉडी।')
  await page.getByRole('button', { name: /^Publish( changes)?$/ }).first().click()
  await expect(page.getByText(/image is required|required/i).first()).toBeVisible({ timeout: 60_000 })
  await page.waitForTimeout(2500)
  expect(page.url()).toBe(url)
})

test('tags: after Save the editor lands on the Tags list (ready for the next tag)', async ({ page }) => {
  test.setTimeout(3 * 60_000)
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin/collections/tags/create')
  await page.fill('#field-name', `होम टैग ${RUN} ${test.info().project.name}`)
  await page.getByRole('button', { name: /^Save$/ }).first().click()
  await page.waitForURL(/\/admin\/collections\/tags\/?(\?.*)?$/, { timeout: 60_000 })
  await expect(page.getByRole('link', { name: /Create New/i }).first()).toBeVisible()
})

test('Display Order: tick several stories and add them at once; the dragged box moves with the pointer; save', async ({ page }) => {
  test.setTimeout(4 * 60_000)
  test.skip(test.info().project.name === 'mobile', 'one device is enough: both would save the same shared order')
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin/display-order')
  const list = page.locator('[data-order-list] li[data-idx]')
  // the list holds at most 13: make room for 3 first (✕ sends a story back into the newest-first list below)
  while ((await list.count()) > 10) await list.last().getByRole('button', { name: 'Hatao' }).click()
  const before = await list.count()
  const boxes = page.locator('[data-order-pool] input[type=checkbox]')
  await boxes.nth(0).check()
  await boxes.nth(1).check()
  await boxes.nth(2).check()
  await page.getByRole('button', { name: /Add selected \(3\)/ }).click()
  await expect(list).toHaveCount(before + 3)
  // drag the last story up by its ⋮⋮ handle: while held, the box follows the pointer
  const last = list.last()
  const title = (await last.locator('span').nth(1).innerText()).split('\n')[0]
  const handle = last.getByRole('button', { name: 'Drag to reorder' })
  const hb = (await handle.boundingBox())!
  const firstTop = (await list.first().boundingBox())!.y
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
  await page.mouse.down()
  await page.mouse.move(hb.x + hb.width / 2, hb.y - 40, { steps: 5 })
  const lifted = page.locator('[data-order-list] li[data-dragging]')
  await expect(lifted).toHaveCount(1)
  const midY = (await lifted.boundingBox())!.y
  expect(midY).toBeLessThan(hb.y - 10) // the box moved up with the pointer
  await page.mouse.move(hb.x + hb.width / 2, firstTop - 5, { steps: 12 })
  await page.mouse.up()
  await expect(list.first()).toContainText(title)
  await page.getByRole('button', { name: 'Save order' }).click()
  await expect(page.getByText(/Saved – \d+ top stories/)).toBeVisible({ timeout: 60_000 })
  await page.reload()
  await expect(page.locator('[data-order-list] li[data-idx]').first()).toContainText(title)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
})

test('body editor: 📷 Photo / 🎬 Video open an "Upload" box (upload with progress, or pick from the library); ▶ YouTube adds a YouTube box (2026-12-31)', async ({ page, request, browser }, info) => {
  test.setTimeout(4 * 60_000)
  // a real, tiny WebM video: recorded by the browser itself
  const rec = await browser.newContext({ viewport: { width: 160, height: 90 }, recordVideo: { dir: info.outputPath('rec'), size: { width: 160, height: 90 } } })
  const rp = await rec.newPage()
  await rp.setContent('<body style="margin:0;background:#c8102e"></body>')
  await rp.waitForTimeout(800)
  const video = rp.video()!
  await rec.close()
  const webm = readFileSync(await video.path())
  const alt = `test video ${RUN} ${info.project.name}`
  const admin = await apiLogin(request, ADMIN.email, ADMIN.password)
  const H = { Authorization: `JWT ${admin}` }
  try {
    await uiLogin(page, editorEmail, PW)
    await createStory(page)
    const body = page.locator('.rich-text-lexical').first()
    const imgs = await body.locator('[contenteditable] img').count()
    // 📷 Photo: the box offers Upload first; "already uploaded" opens the library
    await page.locator('.toolbar-popup__button-snPhoto').click()
    const box = page.getByRole('dialog', { name: 'Add photo' })
    await expect(box.getByText('⬆ Upload photo')).toBeVisible()
    expect(await overflow(page), 'box fits the screen').toBeLessThanOrEqual(0)
    await box.getByRole('button', { name: 'Choose an already uploaded photo' }).click()
    const drawer = page.getByRole('dialog', { name: /list-drawer/ })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('row').nth(1).getByRole('button').first().click()
    await expect(drawer).toBeHidden()
    await expect(body.locator('[contenteditable] img')).toHaveCount(imgs + 1)
    // 🎬 Video: upload straight from the box, it lands in the story
    const blocks = await body.locator('[data-lexical-decorator]').count()
    await page.locator('.toolbar-popup__button-snVideo').click()
    const vbox = page.getByRole('dialog', { name: 'Add video' })
    await expect(vbox.getByText('⬆ Upload video')).toBeVisible()
    await vbox.locator('input[type=file]').setInputFiles({ name: 'clip.webm', mimeType: 'video/webm', buffer: webm })
    await vbox.getByLabel('What the video shows').fill(alt)
    await vbox.getByRole('button', { name: 'Upload and add to the story' }).click()
    await expect(vbox).toBeHidden({ timeout: 60_000 })
    await expect(body.locator('[data-lexical-decorator]')).toHaveCount(blocks + 1)
    const media = (await (await request.get(`/api/media?where[alt][equals]=${encodeURIComponent(alt)}&depth=0`, { headers: H })).json()).docs[0]
    expect(media?.mimeType).toBe('video/webm')
    expect(media?.credit, 'credit filled in by default').toBe('Sachet Today')
    // a wrong file is refused in the box, before any upload
    await page.locator('.toolbar-popup__button-snVideo').click()
    await vbox.locator('input[type=file]').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: solidPng(10, 10) })
    await expect(vbox.getByRole('alert')).toContainText('MP4 or WebM')
    await vbox.getByRole('button', { name: 'Close' }).click()
    await expect(vbox).toBeHidden()
    await page.locator('.toolbar-popup__button-snYouTube').click()
    await expect(body.getByText(/YouTube/i).first()).toBeVisible()
    expect(await overflow(page)).toBeLessThanOrEqual(0)
  } finally {
    const left = (await (await request.get(`/api/media?where[alt][equals]=${encodeURIComponent(alt)}&depth=0`, { headers: H })).json()).docs as { id: number }[]
    for (const m of left) await request.delete(`/api/media/${m.id}`, { headers: H })
  }
})

test('body editor: tapping a line shows Text/H2/H3/H4 and one tap makes it a heading', async ({ page }) => {
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  await typeBody(page, 'यह लाइन हेडिंग बनेगी')
  await expect(page.locator('.sn-btp')).toBeVisible()
  await page.locator('.sn-btp__b--h2').click()
  await expect(page.locator('.rich-text-lexical [contenteditable=true] h2').first()).toContainText('यह लाइन हेडिंग बनेगी')
  expect(await overflow(page)).toBeLessThanOrEqual(0)
})

test('Meta Keywords: a pasted comma list becomes separate chips', async ({ page }) => {
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const input = page.locator('.field-type.text.has-many').filter({ has: page.locator('label[for=field-newsKeywords]') }).locator('input').first()
  await input.fill('Aadhaar Card, Update, आधार अपडेट')
  await input.press('Enter')
  const chips = page.locator('.field-type.text.has-many').filter({ has: page.locator('label[for=field-newsKeywords]') }).getByRole('button', { name: / Remove$/ })
  await expect(chips).toHaveCount(3)
  expect(await chips.evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/(\s*Remove)+$/, '').trim()))).toEqual(['Aadhaar Card', 'Update', 'आधार अपडेट'])
})

test('Meta Keywords typed WITHOUT Enter are kept when leaving the box, saved, and still there after reload (regression 2026-12-24)', async ({ page }) => {
  test.setTimeout(3 * 60_000)
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  await page.fill('#field-title', `कीवर्ड जाँच ${RUN} ${test.info().project.name}`)
  const box = page.locator('.field-type.text.has-many').filter({ has: page.locator('label[for=field-newsKeywords]') })
  await box.locator('input').first().pressSequentially('UIDAI News, आधार अपडेट')
  await page.locator('#field-title').click() // leave the box without Enter
  const chips = box.getByRole('button', { name: / Remove$/ })
  await expect(chips).toHaveCount(2)
  await page.waitForTimeout(4500) // autosave (every 3 s)
  await page.reload()
  await expect(page.locator('.field-type.text.has-many').filter({ has: page.locator('label[for=field-newsKeywords]') }).getByRole('button', { name: / Remove$/ })).toHaveCount(2)
})

test('word and character counter under the story body updates while typing', async ({ page }) => {
  await uiLogin(page, editorEmail, PW)
  await createStory(page)
  const count = page.locator('.sn-bodycount')
  await expect(count).toContainText('Words: 0')
  await typeBody(page, 'आधार कार्ड अपडेट करें')
  await expect(count).toContainText('Words: 4')
  await expect(count).toContainText(`Characters: ${Array.from('आधार कार्ड अपडेट करें').length}`)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
})

test('Breaking News: Add new opens the short form, it publishes and the story runs in the red bar', async ({ page }) => {
  test.setTimeout(5 * 60_000)
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin/breaking-news')
  await page.getByRole('link', { name: /Add new/i }).click()
  await page.waitForURL(/articles\/\d+/, { timeout: 90_000 })
  const title = `ब्रेकिंग परीक्षण ${RUN} ${test.info().project.name}`
  await page.fill('#field-title', title)
  await page.locator('#field-slug').pressSequentially(`breaking test ${RUN} ${test.info().project.name}`)
  await typeBody(page, 'ब्रेकिंग ख़बर की बॉडी।')
  await pick(page, 'field-category', 'देश')
  await expect(page.locator('#field-metaTitle')).toHaveCount(0) // short form: no SEO box
  await page.getByRole('button', { name: /^Publish( changes)?$/ }).first().click()
  await page.waitForURL(/\/admin\/breaking-news\/?$/, { timeout: 60_000 }) // after Publish → the Breaking News list (Raghav 2026-12-27)
  await page.goto('/admin/breaking-news')
  await expect(page.getByText('Add a published story')).toHaveCount(0) // removed at Raghav's request (2026-12-26)
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  await page.goto('/')
  await expect(page.locator('[aria-label="News Flash"]')).toContainText(title.slice(0, 20))
})

test('News Flash (own menu item): a headline publishes, shows in the red bar, can be edited and removed', async ({ page }) => {
  test.setTimeout(4 * 60_000)
  page.on('dialog', (d) => d.accept())
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin')
  await expect(page.locator('.sn-shortcuts a[href="/admin/news-flash"]')).toHaveCount(1) // own menu item, below Breaking News
  await page.goto('/admin/news-flash')
  const headline = `फ़्लैश ${RUN} ${test.info().project.name}`
  await page.getByLabel('News Flash headline').fill(headline)
  await page.getByRole('button', { name: 'Publish flash' }).click()
  const list = page.locator('[data-flash-list]')
  await expect(list.getByText(headline)).toBeVisible()
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  await page.goto('/')
  const bar = page.locator('[aria-label="News Flash"]')
  await expect(bar).toContainText(headline)
  await bar.getByRole('link').click() // the bar opens the full list
  await page.waitForURL(/\/news-flash$/)
  const item = page.locator('[data-flash-page] li', { hasText: headline })
  await expect(item).toBeVisible()
  await expect(item.locator('a')).toHaveCount(0) // a flash is plain text, not a link
  await expect(item.locator('time')).toBeVisible()
  await page.goto('/admin/news-flash')
  const row = list.locator('li', { hasText: headline })
  await row.getByRole('button', { name: 'Edit' }).click()
  await row.getByLabel('Edit headline').fill(`${headline} नया`)
  await row.getByRole('button', { name: 'Save' }).click()
  await expect(list.getByText(`${headline} नया`)).toBeVisible()
  await page.reload()
  await list.locator('li', { hasText: headline }).getByRole('button', { name: 'Remove' }).click()
  await expect(list.getByText(headline)).toHaveCount(0)
  await page.goto('/')
  await expect(page.locator('[aria-label="News Flash"]', { hasText: headline })).toHaveCount(0)
})

test('dashboard: Drafts opens the Drafts list (not the article form), Pending Approval shows once, Scheduled has its own tab', async ({ page, request }) => {
  test.setTimeout(3 * 60_000)
  const admin = await apiLogin(request, ADMIN.email, ADMIN.password)
  const title = `डैशबोर्ड ड्राफ्ट ${RUN} ${test.info().project.name}`
  const r = await request.post('/api/articles?draft=true', { headers: { Authorization: `JWT ${admin}` }, data: { title } })
  expect(r.status()).toBe(201)
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin')
  await expect(page.locator('.sn-qa__stat', { hasText: 'Pending Approval' })).toHaveCount(1)
  await page.locator('a.sn-qa__stat', { hasText: 'Drafts' }).click()
  await page.waitForURL(/status=draft/)
  await expect(page.locator('#field-title')).toHaveCount(0)
  await expect(page.getByText(title)).toBeVisible()
  await page.getByRole('link', { name: 'Scheduled', exact: true }).click()
  await page.waitForURL(/status=scheduled/)
  await expect(page.getByText(title)).toHaveCount(0) // a plain draft is not scheduled
  expect(await overflow(page)).toBeLessThanOrEqual(0)
})

test('a reporter sends a story for approval and the editor approves it', async ({ page, request }) => {
  test.setTimeout(6 * 60_000)
  await uiLogin(page, reporterEmail, PW)
  await createStory(page)
  const title = `रिपोर्टर की ख़बर ${RUN} ${test.info().project.name}`
  await page.fill('#field-title', title)
  await page.locator('#field-slug').pressSequentially(`reporter story ${RUN} ${test.info().project.name}`)
  await page.fill('#field-summary', 'रिपोर्टर की परीक्षण ख़बर का सार जो काफ़ी लंबा है।')
  await typeBody(page, 'रिपोर्टर की बॉडी।')
  await chooseExistingImage(page)
  await pick(page, 'field-category', 'देश')
  await expect(page.getByRole('button', { name: /^Publish$/ })).toHaveCount(0)
  await page.getByRole('button', { name: /approval/i }).first().click()
  await page.waitForURL(/\/admin\/collections\/articles\/?(\?.*)?$/, { timeout: 60_000 }) // after Send for Approval → the Articles list
  await page.context().clearCookies()
  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin/post-approval')
  const row = page.locator('li').filter({ hasText: title }).first()
  await expect(row).toBeVisible()
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  await row.getByRole('checkbox').check()
  await page.getByRole('button', { name: /^Approve/ }).click()
  await expect(page.getByText('Done.')).toBeVisible({ timeout: 60_000 })
  const token = await apiLogin(request, editorEmail, PW)
  await expect.poll(async () => (await (await request.get(`/api/articles?where[title][equals]=${encodeURIComponent(title)}&depth=0`, { headers: { Authorization: `JWT ${token}` } })).json()).docs[0]?._status, { timeout: 60_000 }).toBe('published')
})

test('Publish all drafts: editor ticks drafts, confirms twice; complete one goes live, incomplete one stays with a reason; reporter has no button', async ({ page, request }) => {
  test.setTimeout(4 * 60_000)
  const token = await apiLogin(request, editorEmail, PW)
  const H = { Authorization: `JWT ${token}` }
  const first = async (path: string) => (await (await request.get(path, { headers: H })).json()).docs[0]
  const [cat, author, tag, media] = await Promise.all([first('/api/categories?limit=1&depth=0'), first('/api/authors?limit=1&depth=0'), first('/api/tags?limit=1&depth=0'), first('/api/media?limit=1&depth=0')])
  const tag2 = `${RUN}-${test.info().project.name}`
  const lex = { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, textFormat: 0, children: [{ type: 'text', version: 1, text: 'पूरी ख़बर की बॉडी।', format: 0, detail: 0, mode: 'normal', style: '' }] }] } }
  const complete = `सब पब्लिश: पूरी ख़बर ${tag2}`
  const incomplete = `सब पब्लिश: अधूरी ख़बर ${tag2}`
  const c = await request.post('/api/articles?draft=true', { headers: H, data: { _status: 'draft', title: complete, slug: `publish-all-full-${tag2}`, summary: 'यह पूरी ख़बर का सार है जो सत्तर अक्षरों से ज़्यादा लंबा है ताकि सारी जाँच पास हो जाए।', body: lex, category: cat.id, author: author.id, tags: [tag.id], heroImage: media.id, metaTitle: 'पूरी ख़बर', metaDescription: 'पूरी ख़बर का मेटा विवरण जो काफ़ी लंबा है ताकि सत्तर अक्षर की सीमा पार हो जाए और जाँच पास हो।', type: 'article' } })
  expect(c.status(), await c.text()).toBe(201)
  expect((await request.post('/api/articles?draft=true', { headers: H, data: { _status: 'draft', title: incomplete } })).status()).toBe(201)

  await uiLogin(page, editorEmail, PW)
  await page.goto('/admin/collections/articles?status=draft')
  await page.getByRole('button', { name: 'Publish all drafts' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('Publish all drafts?')).toBeVisible()
  await expect(dialog.getByText(complete)).toBeVisible()
  await expect(dialog.getByText(incomplete)).toBeVisible()
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  // Only our two (other tests' drafts stay as they are): untick All, tick ours.
  await dialog.getByRole('checkbox', { name: /^All/ }).uncheck()
  await dialog.getByRole('checkbox', { name: complete }).check()
  await dialog.getByRole('checkbox', { name: incomplete }).check()
  await dialog.getByRole('button', { name: 'Next (2)' }).click()
  await expect(dialog.getByText('Are you sure?')).toBeVisible()
  await dialog.getByRole('button', { name: 'Yes, publish 2' }).click()
  await expect(dialog.getByText('Done.')).toBeVisible({ timeout: 90_000 })
  await expect(dialog).toContainText('1 published')
  await expect(dialog).toContainText(incomplete)
  await expect(dialog).toContainText('Main image')
  await dialog.getByRole('button', { name: 'OK' }).click()
  await expect(dialog).toHaveCount(0)
  expect((await first(`/api/articles?where[title][equals]=${encodeURIComponent(complete)}&depth=0`))._status).toBe('published')
  expect((await first(`/api/articles?draft=true&where[title][equals]=${encodeURIComponent(incomplete)}&depth=0`))._status).toBe('draft')

  await page.context().clearCookies()
  await uiLogin(page, reporterEmail, PW)
  await page.goto('/admin/collections/articles?status=draft')
  await expect(page.getByRole('link', { name: 'Drafts' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Publish all drafts' })).toHaveCount(0)
})

test.describe('desktop only', () => {
  test.skip(({ isMobile }) => !!isMobile, 'runs once')
  test('Schedule: a draft set for a time publishes itself when the time comes', async ({ page, request }) => {
    test.setTimeout(12 * 60_000)
    await uiLogin(page, editorEmail, PW)
    await createStory(page)
    const title = `शेड्यूल ख़बर ${RUN}`
    await page.fill('#field-title', title)
    await page.locator('#field-slug').pressSequentially(`schedule story ${RUN}`)
    await page.fill('#field-summary', 'शेड्यूल की गई परीक्षण ख़बर का सार, जो काफ़ी लंबा है।')
    await typeBody(page, 'शेड्यूल ख़बर की बॉडी।')
    await chooseExistingImage(page)
    await pick(page, 'field-category', 'देश')
    await pick(page, 'field-tags')
    await page.fill('#field-metaTitle', 'शेड्यूल मेटा')
    await page.fill('#field-metaDescription', 'शेड्यूल की गई ख़बर का मेटा विवरण जो सत्तर अक्षरों से ज़्यादा लंबा होना चाहिए।')
    // Raghav 2026-12-27: Schedule → date and time → Save → the window closes and the Scheduled list opens (no event list,
    // no Publish/Unpublish choice). Payload's old Publish ▾ menu is hidden.
    await expect(page.locator('#action-save-popup')).toBeHidden()
    await page.locator('#sn-schedule').click()
    const dialog = page.getByRole('dialog', { name: 'Schedule this story' })
    await expect(dialog).toBeVisible()
    const inThreeMin = new Date(Date.now() + 3 * 60_000 + 330 * 60_000).toISOString().slice(0, 16) // India time
    await dialog.locator('#sn-schedule-at').fill(inThreeMin)
    await dialog.getByRole('button', { name: 'Save', exact: true }).click()
    await page.waitForURL(/\/admin\/collections\/articles\?status=scheduled/, { timeout: 30_000 })
    await expect(page.getByRole('dialog', { name: 'Schedule this story' })).toHaveCount(0)
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 20_000 })
    const token = await apiLogin(request, editorEmail, PW)
    await expect.poll(async () => {
      await request.get('/api/payload-jobs/run?allQueues=true', { headers: { Authorization: `JWT ${token}` } })
      return (await (await request.get(`/api/articles?where[title][equals]=${encodeURIComponent(title)}&depth=0`)).json()).docs[0]?._status
    }, { timeout: 7 * 60_000, intervals: [20_000] }).toBe('published')
  })
})

test('the story form does not offer a category that is hidden from the menu (crime, politics), but offers the others', async ({ page, request }) => {
  const admin = await apiLogin(request, 'admin@sachet.local', 'Sachet#Dev2026')
  const H = { Authorization: `JWT ${admin}` }
  const hidden = `छिपी श्रेणी ${RUN}`
  const made = await request.post('/api/categories', { headers: H, data: { name: hidden, slug: `hidden-ui-${RUN}`, showInMenu: false, showOnHome: false } })
  expect(made.status()).toBe(201)
  const id = (await made.json()).doc.id
  try {
    await uiLogin(page, editorEmail, PW)
    await createStory(page)
    await page.locator('#field-category').click()
    const options = page.locator('.rs__option')
    await expect(options.first()).toBeVisible()
    await expect(options.filter({ hasText: 'देश' }).first()).toBeVisible()
    await expect(options.filter({ hasText: hidden })).toHaveCount(0)
  } finally {
    await request.delete(`/api/categories/${id}`, { headers: H })
  }
})

/** A plain red PNG of exactly w×h px (the Banners screen refuses any other size). */
function solidPng(w: number, h: number) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
    const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td))
    return Buffer.concat([len, td, c])
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: w }, () => [200, 16, 46]).flat())])
  const raw = Buffer.concat(Array.from({ length: h }, () => row))
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

test('Banners → Any size: a picture of any size, one upload for Desktop + Mobile, shows inside the story (2026-12-30)', async ({ page, request }, info) => {
  const mobile = info.project.name === 'mobile'
  const link = `https://example.com/any-ad-${RUN}-${info.project.name}`
  const admin = await apiLogin(request, ADMIN.email, ADMIN.password)
  const H = { Authorization: `JWT ${admin}` }
  const story = (await (await request.get('/api/articles?limit=1&depth=1&where[_status][equals]=published&where[type][not_equals]=live', { headers: H })).json()).docs[0]
  const path = `/${story.category.slug}/${story.slug}`
  let id: number | undefined
  try {
    const errors = watch(page)
    await uiLogin(page, editorEmail, PW)
    await page.goto('/admin/banners')
    await page.getByRole('tab', { name: 'Any size' }).click()
    const spot = page.getByRole('region', { name: 'Inside the story' })
    await spot.getByRole('button', { name: '+ Add an ad here' }).click()
    const card = spot.locator('.sn-fx__card').last()
    // an odd size that no fixed slot takes
    await card.locator('input[type=file]').setInputFiles({ name: 'ad-any.png', mimeType: 'image/png', buffer: solidPng(1000, 520) })
    await expect(card.getByAltText(/Ad picture\. Tap to change/)).toBeVisible()
    await expect(card.getByRole('radio', { name: 'Desktop + Mobile' }), 'one upload for both screens by default').toBeChecked()
    if (!mobile) await card.getByRole('radio', { name: 'Desktop only' }).check()
    await card.getByPlaceholder('Enter URL').fill(link)
    expect(await overflow(page), 'no sideways scroll').toBeLessThanOrEqual(1)
    // an expiry that is already over is refused (2026-12-31: "23-01-2017" typed for 2027 hid the ad)
    await card.getByLabel('Set Expiry date (Optional)').fill('2017-01-23')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(card.getByRole('alert')).toContainText('23-01-2017 has already passed')
    await card.getByLabel('Set Expiry date (Optional)').fill('')
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('.sn-bn__msg')).toContainText('Saved', { timeout: 30_000 })
    const saved = (await (await request.get(`/api/banners?where[url][equals]=${encodeURIComponent(link)}&depth=0`, { headers: H })).json()).docs[0]
    expect(saved?.placement).toBe('any_story_middle')
    expect(saved?.device).toBe(mobile ? 'both' : 'desktop')
    id = saved.id
    await expect(card.getByRole('checkbox', { name: 'Active' }), 'a saved ad can be paused').toBeChecked()
    expect(errors).toEqual([])
    // the website: inside the story, full width at its own shape, sent through the image optimizer
    await expect.poll(async () => (await (await request.get(path)).text()).includes(link), { timeout: 30_000 }).toBe(true)
    await page.goto(path)
    const img = page.locator(`a[href="${link}"] img`)
    await expect(img).toBeVisible()
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
    expect(await img.getAttribute('src')).toContain('/_next/image')
    const box = (await img.boundingBox())!
    expect(Math.abs(box.width / box.height - 1000 / 520), 'own shape: not squashed').toBeLessThan(0.02)
    expect(await overflow(page), 'story page: no sideways scroll').toBeLessThanOrEqual(1)
    // Remove: off the website, but kept in History with who removed it
    await page.goto('/admin/banners')
    await page.getByRole('tab', { name: 'Any size' }).click()
    page.once('dialog', (d) => d.accept())
    await page.locator('.sn-fx__card').filter({ has: page.locator(`input[value="${link}"]`) }).getByRole('button', { name: 'Remove' }).click()
    await expect(page.locator(`.sn-fx input[value="${link}"]`)).toHaveCount(0)
    const gone = (await (await request.get(`/api/banners/${id}?depth=0`, { headers: H })).json())
    expect(gone.removedAt, 'kept, with the time it was removed').toBeTruthy()
    expect(gone.active).toBe(false)
    expect(gone.removedBy, 'who removed it').toBeTruthy()
    expect(gone.createdBy, 'who added it').toBe(gone.removedBy)
    await page.getByRole('tab', { name: 'History' }).click()
    const row = page.locator('.sn-hi__row').filter({ hasText: link.replace('https://', '') })
    await expect(row).toContainText('Any size · Inside the story')
    await expect(row.locator('.sn-hi__chip')).toHaveText('Removed')
    await expect(row).toContainText('Removed:')
    await expect(row.locator('img')).toBeVisible()
    expect(await overflow(page), 'History: no sideways scroll').toBeLessThanOrEqual(1)
    await expect.poll(async () => (await (await request.get(path)).text()).includes(link), { timeout: 30_000 }).toBe(false)
  } finally {
    if (id) await request.delete(`/api/banners/${id}`, { headers: H })
  }
})

test('Banners: a banner saved under "Only <category>" shows only on that category, the "All pages" set stays empty (2026-12-30)', async ({ page, request }, info) => {
  // each screen size uses its own category, so the two runs never edit the same banner
  const [slug, name] = info.project.name === 'mobile' ? ['uttarakhand', 'उत्तराखंड'] : ['bihar', 'बिहार']
  const link = `https://example.com/cat-banner-${RUN}-${info.project.name}`
  const admin = await apiLogin(request, ADMIN.email, ADMIN.password)
  const H = { Authorization: `JWT ${admin}` }
  const cat = (await (await request.get(`/api/categories?where[slug][equals]=${slug}&depth=0`, { headers: H })).json()).docs[0]
  expect(cat, `seed category ${slug}`).toBeTruthy()
  let id: number | undefined
  try {
    const errors = watch(page)
    await uiLogin(page, editorEmail, PW)
    await page.goto('/admin/banners')
    await page.getByLabel('Show on').selectOption(String(cat.id)) // option text gets a ✓ once the category has a banner
    await expect(page.getByText(`show only on the ${name} category page`)).toBeVisible()
    await page.getByRole('tab', { name: 'Mobile' }).click()
    const center = page.getByRole('region', { name: 'Center' })
    await center.locator('input[type=file]').setInputFiles({ name: 'ad-300x50.png', mimeType: 'image/png', buffer: solidPng(300, 50) })
    await expect(center.getByAltText(/Banner\. Tap to change/)).toBeVisible()
    await expect(center.getByText(`Top of the ${name} category page`)).toBeVisible()
    await center.getByPlaceholder('Enter URL').fill(link)
    await page.getByRole('button', { name: 'Save' }).click()
    await expect(page.locator('.sn-bn__msg')).toContainText('Saved', { timeout: 30_000 })
    const saved = (await (await request.get(`/api/banners?where[url][equals]=${encodeURIComponent(link)}&depth=0`, { headers: H })).json()).docs[0]
    expect(saved?.placement).toBe('mobile_center_300x50')
    expect(saved?.categories).toEqual([cat.id])
    id = saved.id
    // the "All pages" set has no banner in that slot
    await page.getByLabel('Show on').selectOption('all')
    await expect(center.getByText('Add Banner Image')).toBeVisible()
    expect(await overflow(page), 'no sideways scroll').toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
    // the website: on that category, not elsewhere
    await expect.poll(async () => (await (await request.get(`/${slug}`)).text()).includes(link), { timeout: 30_000 }).toBe(true)
    expect((await (await request.get('/latest')).text()).includes(link)).toBe(false)
  } finally {
    if (id) await request.delete(`/api/banners/${id}`, { headers: H })
  }
})
