/**
 * Reset any CMS user's password (typed hidden, never logged) and prove it works with a real login.
 * Usage (production DB, NODE_ENV=production is required so Payload does not dev-push the schema):
 *   $env:NODE_ENV='production'; node <loader> .env.production.local npx payload run scripts/set-password.ts
 */
import { ask, askNewPassword, guardProductionDb, verifyLogin } from './prompt'

guardProductionDb()
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'users', limit: 50, depth: 0, overrideAccess: true })
console.log('Users:', docs.map((u) => `${u.email} (${u.role})`).join(', '))

const email = (await ask('Email of the user whose password to reset: ')).toLowerCase()
const user = docs.find((u) => u.email === email)
if (!user) {
  console.log(`No user with ${email} – nothing changed.`)
  process.exit(1)
}
const password = await askNewPassword('New password')
await payload.update({ collection: 'users', id: user.id, data: { password, loginAttempts: 0, lockUntil: null } as never, overrideAccess: true })
await verifyLogin(payload, email, password)
console.log(`Done. ${email} can log in at /admin with the new password.`)
process.exit(0)
