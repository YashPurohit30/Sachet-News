/**
 * Set the admin's login email + password (typed hidden in the terminal, never logged).
 * Usage (production DB, NODE_ENV=production is required so Payload does not dev-push the schema):
 *   $env:NODE_ENV='production'; node <loader> .env.production.local npx payload run scripts/set-admin.ts
 * Or with .env (local DB): npx payload run scripts/set-admin.ts
 */
import { ask, askNewPassword, guardProductionDb, verifyLogin } from './prompt'

guardProductionDb()
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'users', where: { role: { equals: 'admin' } }, limit: 10, depth: 0 })
if (!docs.length) throw new Error('No admin user found')
console.log('Admin accounts:', docs.map((u) => u.email).join(', '))
const current = docs[0]

const email = (await ask(`New login email (Enter = keep ${current.email}): `)) || current.email
const name = (await ask(`Your name (Enter = keep "${current.name ?? ''}"): `)) || current.name
const password = await askNewPassword('New password')
await payload.update({ collection: 'users', id: current.id, data: { email, name, password }, overrideAccess: true })
await verifyLogin(payload, email, password)
console.log(`Done. Log in at /admin with ${email} and your new password.`)
process.exit(0)
