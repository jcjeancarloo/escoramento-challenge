import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_PATHS = ['/admin/requests', '/admin/overview'];
const PUBLIC_PATHS = ['/admin-login'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if this is an admin route
  const isAdminRoute = ADMIN_PATHS.some((path) => pathname.startsWith(path));
  if (!isAdminRoute) {
    return NextResponse.next();
  }

  // Check if it's a public admin path (login)
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname === path);

  // Check for refresh token cookie (set by API on login, httpOnly)
  // The access token is stored in memory on the client and sent via Authorization header
  // The refresh token cookie presence indicates an active session
  const refreshToken = request.cookies.get('refreshToken')?.value;

  // If no refresh token and not on login page → redirect to login
  if (!refreshToken && !isPublicPath) {
    const loginUrl = new URL('/admin-login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If on login page but has refresh token → redirect to requests
  if (isPublicPath && refreshToken) {
    return NextResponse.redirect(new URL('/admin/requests', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/admin-login'],
};