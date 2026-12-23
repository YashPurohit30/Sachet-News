// Runs Vitest from the project folder spelled with a capital drive letter.
// On Windows a terminal opened at "c:\..." makes Vitest load itself twice ("No test suite found" / "failed to find the runner").
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..').replace(/^[a-z]:/, (d) => d.toUpperCase())
const bin = path.join(root, 'node_modules', 'vitest', 'vitest.mjs')
const r = spawnSync(process.execPath, [bin, 'run', ...process.argv.slice(2)], { cwd: root, stdio: 'inherit', env: process.env })
process.exit(r.status ?? 1)
