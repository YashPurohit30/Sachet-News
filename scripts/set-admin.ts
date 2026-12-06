/**
 * Set the admin's login email + password (typed hidden in the terminal, never logged).
 * Usage (production DB, NODE_ENV=production is required so Payload does not dev-push the schema):
 *   $env:NODE_ENV='production'; node <loader> .env.production.local npx payload run scripts/set-admin.ts
 * Or with .env (local DB): npx payload run scripts/set-admin.ts
 */
import readline from 'node:readline'

if (process.env.NODE_ENV !== 'production' && process.env.DATABASE_URL?.includes('neon.tech')) {
  console.error('Refusing: set NODE_ENV=production when pointing at the production (Neon) database.')
  process.exit(1)
}
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')

function ask(q: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    rl.question(q, (a) => {
      rl.close()
      resolve(a.trim())
    })
  })
}

/** Reads a secret key by key in raw mode: nothing typed is ever echoed (one '*' per character). */
function askHidden(q: string): Promise<string> {
  return new Promise((resolve) => {
    const stdin = process.stdin
    process.stdout.write(q)
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    let value = ''
    const onData = (chunk: string) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          process.stdout.write('\n')
          return resolve(value)
        }
        if (ch === '\u0003') process.exit(130) // Ctrl-C
        if (ch === '\u007f' || ch === '\b') {
          if (value) { value = value.slice(0, -1); process.stdout.write('\b \b') }
          continue
        }
        if (ch >= ' ') { value += ch; process.stdout.write('*') }
      }
    }
    stdin.on('data', onData)
  })
}

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'users', where: { role: { equals: 'admin' } }, limit: 10, depth: 0 })
if (!docs.length) throw new Error('No admin user found')
console.log('Admin accounts:', docs.map((u) => u.email).join(', '))
const current = docs[0]

const email = (await ask(`New login email (Enter = keep ${current.email}): `)) || current.email
const name = (await ask(`Your name (Enter = keep "${current.name ?? ''}"): `)) || current.name
let password = ''
for (;;) {
  password = await askHidden('New password (min 12 characters, hidden): ')
  const again = await askHidden('Type it again: ')
  if (password.length < 12) console.log('Too short – use at least 12 characters.')
  else if (password !== again) console.log('The two passwords do not match – try again.')
  else break
}
await payload.update({ collection: 'users', id: current.id, data: { email, name, password }, overrideAccess: true })
console.log(`Done. Log in at /admin with ${email} and your new password.`)
process.exit(0)
