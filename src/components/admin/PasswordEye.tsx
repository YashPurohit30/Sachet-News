'use client'
import React, { useEffect } from 'react'

/** Adds a show / hide (eye) button to every password box in the admin: login, new user, change password. */
export default function PasswordEye({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const add = () => {
      document.querySelectorAll<HTMLInputElement>('input[type="password"]:not([data-eye])').forEach((input) => {
        const box = input.parentElement
        if (!box) return
        input.dataset.eye = '1'
        box.style.position = 'relative'
        input.style.paddingRight = '46px'
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.className = 'sn-eye'
        const set = (show: boolean) => {
          input.type = show ? 'text' : 'password'
          btn.textContent = show ? '🙈' : '👁'
          btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password')
        }
        btn.addEventListener('click', () => set(input.type === 'password'))
        set(false)
        box.appendChild(btn)
      })
    }
    add()
    const watcher = new MutationObserver(add)
    watcher.observe(document.body, { childList: true, subtree: true })
    return () => watcher.disconnect()
  }, [])
  return <>{children}</>
}
