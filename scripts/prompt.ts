// Terminal prompts for the account scripts (set-admin, add-user). Passwords are never echoed or logged.
import readline from 'node:readline'
import type { Payload } from 'payload'

/** Refuse to touch the production (Neon) DB in dev mode – Payload would dev-push the schema. */
export function guardProductionDb() {
  if (process.env.NODE_ENV !== 'production' && process.env.DATABASE_URL?.includes('neon.tech')) {
    console.error('Refusing: set NODE_ENV=production when pointing at the production (Neon) database.')
    process.exit(1)
  }
}

export function ask(q: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true })
    rl.question(q, (a) => {
      rl.close()
      resolve(a.trim())
    })
  })
}

/** Reads a secret key by key in raw mode: nothing typed is ever echoed (one '*' per character). */
export function askHidden(q: string): Promise<string> {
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

/** Ask for a new password twice (hidden), at least 12 characters. */
export async function askNewPassword(label = 'Password'): Promise<string> {
  for (;;) {
    const password = await askHidden(`${label} (min 12 characters, hidden): `)
    const again = await askHidden('Type it again: ')
    if (password.length < 12) console.log('Too short – use at least 12 characters.')
    else if (password !== again) console.log('The two passwords do not match – try again.')
    else return password
  }
}

/** Prove the saved password works: does a real login with it (nothing is printed except OK / FAILED). */
export async function verifyLogin(payload: Payload, email: string, password: string) {
  try {
    await payload.login({ collection: 'users', data: { email, password } })
    console.log('Login check: OK – this email + password works.')
  } catch (e) {
    console.log('Login check: FAILED –', (e as Error).message)
    process.exit(1)
  }
}
