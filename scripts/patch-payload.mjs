/**
 * Runs after `npm install` (package.json "postinstall"). Patches one known Payload admin bug in node_modules.
 *
 * Bug (Payload issues #19368, #17676, #19797; fix PRs #19369, #19371 not in 3.94.2):
 * every edit clears the "modified" flag of all OTHER fields. When a slow autosave answer comes back, Payload then
 * writes its old values into those fields, so an edit made a moment earlier is lost (seen here: pick a photo while
 * an autosave is running, then type the Summary → the Summary goes blank and the blank is saved).
 * Fix: keep the flag on every field the person edited. Autosave answers then never overwrite local edits;
 * Save / Publish still take the server's values as before.
 *
 * Safe to run many times. If Payload changes this code (e.g. after an upgrade that fixes it), it only warns.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MARK = '/*sn-keep-isModified*/'
const targets = [
  {
    file: 'node_modules/@payloadcms/ui/dist/exports/client/index.js', // the bundle the admin really runs
    from: 'if("value"in e){for(let[n,s]of Object.entries(r))if(n!==e.path&&"isModified"in s){let{isModified:i,...l}=s;r[n]=l}}return r}',
    to: `${MARK}return r}`,
  },
  {
    file: 'node_modules/@payloadcms/ui/dist/forms/Form/fieldReducer.js', // unbundled copy, kept consistent
    from: "if ('value' in action) {\n          for (const [path, field] of Object.entries(newState)) {\n            if (path !== action.path && 'isModified' in field) {\n              const {\n                isModified: _,\n                ...fieldWithoutIsModified\n              } = field;\n              newState[path] = fieldWithoutIsModified;\n            }\n          }\n        }\n        return newState;",
    to: `${MARK} return newState;`,
  },
]

let warned = false
for (const t of targets) {
  const file = path.join(root, t.file)
  if (!existsSync(file)) { console.warn(`[patch-payload] skipped, not found: ${t.file}`); warned = true; continue }
  const src = readFileSync(file, 'utf8')
  if (src.includes(MARK)) { console.log(`[patch-payload] already patched: ${t.file}`); continue }
  const n = src.split(t.from).length - 1
  if (n !== 1) { console.warn(`[patch-payload] WARNING: code not found (${n}x) in ${t.file}. Payload changed: check whether the autosave bug is fixed upstream, then update or remove this patch.`); warned = true; continue }
  writeFileSync(file, src.replace(t.from, t.to))
  console.log(`[patch-payload] patched: ${t.file}`)
}
if (warned) console.warn('[patch-payload] finished with warnings (the build continues).')
