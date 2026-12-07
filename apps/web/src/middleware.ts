import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ADMIN_PATHS = ['/admin/requests', '/admin/login'];
const PUBLIC_PATHS = ['/admin/login'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if this is an admin route
  const isAdminRoute = ADMIN_PATHS.some((path) => pathname.startsWith(path));
  if (!isAdminRoute) {
    return NextResponse.next();
  }

  // Check if it's a public admin path (login)
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname === path);

  // Get access token from cookie (set by login API response)
  // Note: The access token is stored in memory on the client, but we can also
  // check for the refresh token cookie to see if user has a session
  const refreshToken = request.cookies.get('refreshToken')?.value;
  const accessToken = request.cookies.get('accessToken')?.value;

  // For server-side rendering, we check if there's a refresh token cookie
  // If not, redirect to login (unless already on login page)
  if (!refreshToken && !accessToken && !isPublicPath) {
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If on login page but has token, redirect to requests
  if (isPublicPath && (refreshToken || accessToken)) {
    return NextResponse.redirect(new URL('/admin/requests', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};