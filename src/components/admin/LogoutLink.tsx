import Link from 'next/link'
import React from 'react'
import ThemeToggle from './ThemeToggle'

/** Bottom of the sidebar (all roles): light/dark switch and a clear "Log out" button. */
export default function LogoutLink() {
  return (
    <>
      <ThemeToggle />
      <Link href="/admin/logout" className="sn-logout" prefetch={false}>
        Log out
      </Link>
    </>
  )
}
