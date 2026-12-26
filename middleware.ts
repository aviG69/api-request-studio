import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

export default async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const { pathname } = req.nextUrl

  // Protect dashboard routes - require authentication
  if (pathname.startsWith('/w/') || pathname.startsWith('/settings')) {
    if (!token) {
      const signInUrl = new URL('/auth/signin', req.nextUrl.origin)
      signInUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(signInUrl)
    }
  }

  // Redirect authenticated users away from auth pages
  if (pathname.startsWith('/auth/') && token) {
    return NextResponse.redirect(new URL('/w', req.nextUrl.origin))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/w/:path*', '/settings/:path*', '/auth/:path*'],
}
