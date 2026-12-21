import type { Viewport } from 'next'
import React from 'react'

/**
 * Admin only. On Android Chrome the keyboard used to slide the page instead of shrinking it, so the sticky bars
 * (Save / Publish and the editor toolbar with "Normal / Heading 2") went off screen while typing.
 * resizes-content makes the keyboard shrink the page, so those bars stay visible above it.
 */
export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' }

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children
}
