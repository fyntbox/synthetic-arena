import { NextResponse } from 'next/server';
import type { NextRequest, NextProxy } from 'next/server';

export const proxy: NextProxy = (request) => {
  const path = request.nextUrl.pathname;

  const isPublicPath = path === '/' || path === '/auth/signin' || path === '/auth/signup';
  
  const token = request.cookies.get('session')?.value || '';

  // If trying to access a protected route without login, redirect to root
  if (!isPublicPath && !token) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // If already logged in and visiting public pages (login/signup), redirect to dashboard
  if (isPublicPath && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ]
};
