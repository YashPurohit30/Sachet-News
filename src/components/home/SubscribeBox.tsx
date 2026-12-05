'use client'
import { useState } from 'react'

/** Email-only newsletter box. Not wired to a mailing provider yet (Brevo/MailerLite) – says so honestly. */
export function SubscribeBox() {
  const [done, setDone] = useState(false)
  return (
    <section className="mt-[22px] rounded-[14px] bg-navy p-3.5 text-white" aria-label="न्यूज़लेटर">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setDone(true) }}>
        <input type="email" required aria-label="ईमेल" placeholder="aapka@email.com" autoComplete="email" className="flex-1 rounded-[10px] border-0 bg-card px-3.5 py-3 text-base text-ink" />
        <button className="min-h-[46px] rounded-[10px] bg-red px-4 font-bold text-white">सब्सक्राइब</button>
      </form>
      {done && <p role="status" className="mt-2 text-sm text-white/80">धन्यवाद! न्यूज़लेटर जल्द शुरू होगा।</p>}
    </section>
  )
}
