/**
 * Add a CMS user (editor, reporter = writer/intern, or admin). Email, name and role are asked in the terminal;
 * the password is typed hidden and never logged.
 * Usage (production DB, NODE_ENV=production is required so Payload does not dev-push the schema):
 *   $env:NODE_ENV='production'; node <loader> .env.production.local npx payload run scripts/add-user.ts
 * Or with .env (local DB): npx payload run scripts/add-user.ts
 */
import { ask, askNewPassword, guardProductionDb, verifyLogin } from './prompt'

guardProductionDb()
const { getPayload } = await import('payload')
const { default: config } = await import('@payload-config')

const ROLES = ['editor', 'reporter', 'admin'] as const
type Role = (typeof ROLES)[number]

const payload = await getPayload({ config })

let email = ''
while (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) email = (await ask('Email of the new user: ')).toLowerCase()
const { totalDocs } = await payload.count({ collection: 'users', where: { email: { equals: email } }, overrideAccess: true })
if (totalDocs) {
  console.log(`A user with ${email} already exists – nothing changed.`)
  process.exit(1)
}
const name = await ask('Name (e.g. Raghav Purohit): ')
let role = '' as Role
while (!ROLES.includes(role)) role = ((await ask('Role – editor / reporter (writer, cannot publish) / admin (Enter = editor): ')) || 'editor').toLowerCase() as Role
const password = await askNewPassword('Password for this user')

await payload.create({ collection: 'users', data: { email, name, role, password }, overrideAccess: true })
await verifyLogin(payload, email, password)
console.log(`Done. ${name || email} can log in at /admin as ${role} with ${email}.`)
process.exit(0)
