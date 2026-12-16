// One-off data changes for the web-UI request of 2026-12-16 (safe to run twice).
// Run AFTER `npm run migrate` (adds categories.show_in_menu) and BEFORE/with the deploy:
//   PowerShell:  $env:DATABASE_URL = (Get-Content .env.neon.local | Where-Object { $_ -like 'DATABASE_URL=*' }).Substring(13)
//                node scripts/menu-changes-2026-12-16.mjs
//
// What it does (all in one transaction):
//   1. Crime (क्राइम) and Politics (राजनीति): hidden from the header, menu and home blocks. Pages and stories stay online.
//   2. World: renamed अंतरराष्ट्रीय -> दुनिया (slug "world" unchanged), so Desh and Duniya are two separate categories.
//   3. Adds Haryana (हरियाणा) under State.
//   4. Site tagline -> "आपका जागरुकता, देश की ताकत".
import pg from 'pg'

const url = process.env.DATABASE_URL
if (!url) throw new Error('Set DATABASE_URL first (see the header of this file).')
const c = new pg.Client({ connectionString: url })
await c.connect()
try {
  await c.query('BEGIN')
  const hide = await c.query(`UPDATE categories SET show_in_menu = false, show_on_home = false, updated_at = now() WHERE slug IN ('crime','politics')`)
  const ren = await c.query(`UPDATE categories SET name = 'दुनिया', updated_at = now() WHERE slug = 'world'`)
  const add = await c.query(
    `INSERT INTO categories (name, slug, "group", "order", intro, show_on_home, show_in_menu, updated_at, created_at)
     SELECT 'हरियाणा', 'haryana', 'state', 9, 'हरियाणा से जुड़ी ताज़ा हिंदी ख़बरें।', true, true, now(), now()
     WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = 'haryana')`,
  )
  const tag = await c.query(`UPDATE site_settings SET tagline = 'आपका जागरुकता, देश की ताकत', updated_at = now()`)
  await c.query('COMMIT')
  console.log({ hidden: hide.rowCount, renamed: ren.rowCount, haryanaAdded: add.rowCount, taglineRows: tag.rowCount })
} catch (e) {
  await c.query('ROLLBACK')
  throw e
} finally {
  await c.end()
}
