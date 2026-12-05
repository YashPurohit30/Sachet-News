// Database backup: node scripts/backup-db.mjs  (needs pg_dump installed; uses DATABASE_URL from env or .env)
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync } from 'node:fs'

let url = process.env.DATABASE_URL
if (!url && existsSync('.env')) url = readFileSync('.env', 'utf8').match(/^DATABASE_URL=(.+)$/m)?.[1]?.trim()
if (!url) { console.error('DATABASE_URL not set'); process.exit(1) }
mkdirSync('backups', { recursive: true })
const file = `backups/sachet-${new Date().toISOString().replace(/[:.]/g, '-')}.dump`
execFileSync('pg_dump', ['--format=custom', '--no-owner', '--file', file, url], { stdio: 'inherit' })
console.log('Backup saved:', file, '\nRestore: pg_restore --clean --no-owner -d <DATABASE_URL> ' + file)
