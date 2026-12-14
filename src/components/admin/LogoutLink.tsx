import Link from 'next/link'
import React from 'react'

/** Clear "Log out" button at the bottom of the sidebar (all roles). */
export default function LogoutLink() {
  return (
    <Link href="/admin/logout" className="sn-logout" prefetch={false}>
      Log out
    </Link>
  )
}
