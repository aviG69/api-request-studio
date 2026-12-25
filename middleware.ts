import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { auth } from '@/lib/auth'

export default auth((req) => {
  const session = req.auth
  const { pathname } = req.nextUrl

  // Protect dashboard routes - require authentication
  if (pathname.startsWith('/w/') || pathname.startsWith('/settings')) {
    if (!session?.user) {
      const signInUrl = new URL('/auth/signin', req.nextUrl.origin)
      signInUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(signInUrl)
    }
  }

  // Redirect authenticated users away from auth pages
  if (pathname.startsWith('/auth/') && session?.user) {
    return NextResponse.redirect(new URL('/w', req.nextUrl.origin))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/w/:path*', '/settings/:path*', '/auth/:path*'],
}