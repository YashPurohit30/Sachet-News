// Dev-only SAMPLE data via the REST API (dev server must be running: npm run dev).
// Usage: npm run seed      (never publish this content as real news)
const BASE = process.env.SEED_URL || 'http://localhost:3000'
const EMAIL = 'admin@sachet.local'
const PASSWORD = process.env.SEED_PASSWORD || 'Sachet#Dev2026' // local dev DB only

const lex = (paras) => ({
  root: {
    type: 'root', format: '', indent: 0, version: 1, direction: 'ltr',
    children: paras.map((t) => ({
      type: 'paragraph', format: '', indent: 0, version: 1, direction: 'ltr', textFormat: 0, textStyle: '',
      children: [{ type: 'text', text: t, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }],
    })),
  },
})

const CATS = [
  ['india', 'देश', 'national'], ['world', 'अंतरराष्ट्रीय', 'national'], ['utility', 'यूटिलिटी', 'other'],
  ['uttar-pradesh', 'उत्तर प्रदेश', 'state'], ['madhya-pradesh', 'मध्य प्रदेश', 'state'], ['delhi-ncr', 'दिल्ली-एनसीआर', 'state'],
  ['uttarakhand', 'उत्तराखंड', 'state'], ['bihar', 'बिहार', 'state'],
  ['politics', 'राजनीति', 'other'], ['sports', 'खेल', 'other'], ['entertainment', 'मनोरंजन', 'other'], ['business', 'बिजनेस', 'other'], ['crime', 'क्राइम', 'other'],
]
const PAGES = [
  ['about-us', 'हमारे बारे में'], ['contact-us', 'संपर्क करें'], ['editorial-policy', 'संपादकीय नीति'], ['privacy-policy', 'प्राइवेसी पॉलिसी'],
  ['terms-and-conditions', 'नियम एवं शर्तें'], ['disclaimer', 'अस्वीकरण'], ['grievance-redressal', 'शिकायत निवारण'], ['correction-policy', 'सुधार नीति'],
]

let token = ''
const api = async (path, method = 'GET', body) => {
  const r = await fetch(BASE + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `JWT ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status} ${JSON.stringify(j).slice(0, 300)}`)
  return j
}
const find = async (col, slug) => (await api(`/${col}?where[slug][equals]=${slug}&limit=1&depth=0&draft=true`)).docs[0]

// 1. admin user (first-register works only while there are no users)
const has = (await api('/users/init')).initialized
if (!has) await api('/users/first-register', 'POST', { email: EMAIL, password: PASSWORD, name: 'Dev Admin', role: 'admin' })
token = (await api('/users/login', 'POST', { email: EMAIL, password: PASSWORD })).token
console.log('logged in')

// 2. categories
const cat = {}
for (const [i, [slug, name, group]] of CATS.entries())
  cat[slug] = (await find('categories', slug)) ?? (await api('/categories', 'POST', { slug, name, group, order: i + 1, intro: `${name} से जुड़ी ताज़ा हिंदी ख़बरें।` })).doc
console.log('categories', Object.keys(cat).length)

// 3. desk author
const desk = (await find('authors', 'news-desk')) ?? (await api('/authors', 'POST', { name: 'न्यूज़ डेस्क', slug: 'news-desk', isDesk: true, role: 'सचेत न्यूज़ टीम', bio: 'सचेत न्यूज़ की न्यूज़ डेस्क – डेमो प्रोफ़ाइल, असली जानकारी लॉन्च से पहले भरें।' })).doc

// 4. info pages
for (const [slug, title] of PAGES)
  if (!(await find('pages', slug))) await api('/pages', 'POST', { slug, title, content: lex([`${title} – डेमो ड्राफ़्ट। असली जानकारी लॉन्च से पहले भरें।`]), _status: 'published' })

// 4b. one SAMPLE cover image (the site's own branded share image) – a published story needs a main image
let cover = (await api('/media?where[alt][equals]=' + encodeURIComponent('नमूना कवर इमेज') + '&limit=1&depth=0')).docs[0]
if (!cover) {
  const png = await (await fetch(BASE + '/og-default.png')).blob()
  const fd = new FormData()
  fd.append('file', png, 'sample-cover.png')
  fd.append('_payload', JSON.stringify({ alt: 'नमूना कवर इमेज', credit: 'सचेत न्यूज़ (नमूना)' }))
  const r = await fetch(BASE + '/api/media', { method: 'POST', headers: { Authorization: `JWT ${token}` }, body: fd })
  if (!r.ok) throw new Error('cover upload failed ' + r.status)
  cover = (await r.json()).doc
}

// 5. sample stories
if (!(await find('articles', 'delhi-varanasi-high-speed-rail-corridor-approved')))
  await api('/articles', 'POST', {
    title: 'दिल्ली–वाराणसी हाई-स्पीड रेल कॉरिडोर को मंज़ूरी (नमूना)', slug: 'delhi-varanasi-high-speed-rail-corridor-approved', type: 'article',
    summary: 'नमूना ख़बर: निर्माण तीन चरणों में शुरू होगा, पहला हिस्सा 2030 तक खुलेगा।', category: cat.india.id, author: desk.id, contentLabel: 'staff', featured: true, breaking: true, heroImage: cover.id,
    body: lex(['यह एक नमूना ख़बर है, असली ख़बर नहीं।', 'निर्माण तीन चरणों में होगा और रास्ते के बड़े शहरों में स्टेशन बनेंगे।']), _status: 'published',
  })
if (!(await find('articles', 'ioa-election-live-updates-sample')))
  await api('/articles', 'POST', {
    title: 'IOA चुनाव: अध्यक्ष और उपाध्यक्ष पदों के नतीजे, पल-पल की अपडेट (नमूना)', slug: 'ioa-election-live-updates-sample', type: 'live',
    summary: 'नमूना लाइव पेज: मतगणना जारी है; हर नतीजे की जानकारी इसी पेज पर आती रहेगी।', category: cat.sports.id, author: desk.id, contentLabel: 'staff', breaking: true, heroImage: cover.id,
    liveIntro: lex(['नमूना लाइव कवरेज – असली घटना नहीं।']),
    liveUpdates: [
      { postedAt: new Date(Date.now() - 8 * 60e3).toISOString(), text: 'उपाध्यक्ष पद के नतीजे घोषित, विजेता उम्मीदवार को समर्थकों ने घेरा।' },
      { postedAt: new Date(Date.now() - 22 * 60e3).toISOString(), text: 'अध्यक्ष पद पर मतगणना का दूसरा राउंड शुरू।' },
      { postedAt: new Date(Date.now() - 65 * 60e3).toISOString(), text: 'मतदान पूरा, मतपेटियाँ गिनती के लिए खोली गईं।' },
    ],
    _status: 'published',
  })
console.log('seed done')

// 6. more sample stories so the home layout can be reviewed (3 per category; SAMPLE only)
const tag = (await api('/tags?where[name][equals]=' + encodeURIComponent('नमूना') + '&limit=1&depth=0')).docs[0] ?? (await api('/tags', 'POST', { name: 'नमूना' })).doc // Tags + SEO are required to publish
const TOPICS = ['नई योजना का ऐलान', 'बड़ी बैठक में अहम फ़ैसले', 'ताज़ा आँकड़े जारी', 'अधिकारियों ने दी जानकारी']
let n = 0
for (const [slug, name] of CATS) {
  for (let k = 1; k <= 3; k++) {
    const s = `sample-${slug}-${k}`
    if (await find('articles', s)) continue
    n++
    await api('/articles', 'POST', {
      title: `${name}: ${TOPICS[(k + n) % TOPICS.length]} (नमूना)`, slug: s, type: 'article',
      summary: `नमूना ख़बर – ${name} सेक्शन के लिए लेआउट जाँचने हेतु।`, category: cat[slug].id, author: desk.id, contentLabel: 'staff', heroImage: cover.id,
      tags: [tag.id], metaTitle: `${name} (नमूना)`, metaDescription: `नमूना ख़बर – ${name} सेक्शन।`,
      trending: k === 1 && n % 3 === 0, publishedAt: new Date(Date.now() - (n * 17 + k * 5) * 60e3).toISOString(),
      body: lex(['यह एक नमूना ख़बर है, असली ख़बर नहीं। इसका उपयोग सिर्फ़ डिज़ाइन जाँचने के लिए है।', 'दूसरा पैराग्राफ़ – विज्ञापन की जगह इसके बाद दिखेगी।', 'तीसरा पैराग्राफ़ – बाक़ी ख़बर यहाँ से शुरू होती है।']),
      _status: 'published',
    })
  }
}
console.log('extra stories created:', n)

// 7. older sample stories created before the main image became required → give them the sample cover
const missing = (await api('/articles?where[heroImage][exists]=false&where[_status][equals]=published&limit=200&depth=0')).docs
for (const a of missing) await api(`/articles/${a.id}`, 'PATCH', { heroImage: cover.id })
console.log('sample cover added to', missing.length, 'stories')
