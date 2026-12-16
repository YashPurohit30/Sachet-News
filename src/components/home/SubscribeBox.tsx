'use client'
import { useState } from 'react'

/** Email-only newsletter box. Emails are saved in the CMS (Subscribers); sending newsletters via Brevo/MailerLite comes later. */
export function SubscribeBox() {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = e.currentTarget
    const fd = new FormData(f)
    setState('busy')
    try {
      const r = await fetch('/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: fd.get('email'), website: fd.get('website') }) })
      if (!r.ok) throw new Error()
      f.reset()
      setState('done')
    } catch { setState('error') }
  }
  return (
    <section id="subscribe" className="mt-[22px] scroll-mt-24 rounded-[14px] bg-navy p-3.5 text-white" aria-label="Subscribe">
      <form className="flex gap-2" onSubmit={send}>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <input name="email" type="email" required aria-label="ईमेल" placeholder="aapka@email.com" autoComplete="email" className="flex-1 rounded-[10px] border-0 bg-card px-3.5 py-3 text-base text-ink" />
        <button disabled={state === 'busy'} className="min-h-[46px] rounded-[10px] bg-red px-4 font-bold text-white" lang="en">Subscribe</button>
      </form>
      {state === 'done' && <p role="status" className="mt-2 text-sm text-white/80">धन्यवाद! आपका ईमेल जुड़ गया है।</p>}
      {state === 'error' && <p role="alert" className="mt-2 text-sm text-[#ffb3bf]">कुछ गड़बड़ हुई, कृपया सही ईमेल के साथ दोबारा कोशिश करें।</p>}
    </section>
  )
}
