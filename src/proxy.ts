import { NextResponse, type NextRequest } from 'next/server'

/**
 * URL hygiene for SEO: /India/Some-Story → 301 to /india/some-story (one URL per page, no duplicate content).
 * Admin, API and Next internals are left alone.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (pathname !== pathname.toLowerCase()) {
    const url = req.nextUrl.clone()
    url.pathname = pathname.toLowerCase()
    url.search = search
    return NextResponse.redirect(url, 301)
  }
  return NextResponse.next()
}

export const config = {
  // Only public pages; skip admin, api, _next assets and files with an extension (images, xml, txt).
  matcher: ['/((?!admin|api|_next|.*\\.[a-zA-Z0-9]+$).*)'],
}
