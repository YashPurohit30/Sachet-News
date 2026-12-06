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

function ask(q: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    if (hidden) {
      const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream }
      out._writeToOutput = (s: string) => out.output.write(s.includes(q) ? s : '*')
    }
    rl.question(q, (a) => {
      rl.close()
      if (hidden) process.stdout.write('\n')
      resolve(a.trim())
    })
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
  password = await ask('New password (min 12 characters, hidden): ', true)
  const again = await ask('Type it again: ', true)
  if (password.length < 12) console.log('Too short – use at least 12 characters.')
  else if (password !== again) console.log('The two passwords do not match – try again.')
  else break
}
await payload.update({ collection: 'users', id: current.id, data: { email, name, password }, overrideAccess: true })
console.log(`Done. Log in at /admin with ${email} and your new password.`)
process.exit(0)
