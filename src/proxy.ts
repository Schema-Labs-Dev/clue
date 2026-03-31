import type {NextRequest} from 'next/server';
import {NextResponse} from 'next/server';

const DEFAULT_AUTH_REDIRECT = '/console';

const AUTH_PAGES = new Set(['/login']);

function sanitizeNextPath(pathname: string | null): string {
  if (!pathname || !pathname.startsWith('/') || pathname.startsWith('//')) {
    return DEFAULT_AUTH_REDIRECT;
  }

  return pathname;
}

function isConsoleRoute(pathname: string): boolean {
  return pathname === '/console' || pathname.startsWith('/console/');
}

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const queryString = request.nextUrl.search;
  const currentPath = sanitizeNextPath(`${pathname}${queryString}`);
  const requestedNext = sanitizeNextPath(
    request.nextUrl.searchParams.get('next')
  );

  const hasAccessToken = Boolean(request.cookies.get('privy-token')?.value);
  const hasSessionCookie = Boolean(request.cookies.get('privy-session')?.value);

  if (isConsoleRoute(pathname)) {
    if (hasAccessToken) {
      return NextResponse.next();
    }

    if (hasSessionCookie) {
      return NextResponse.redirect(
        new URL(`/refresh?next=${encodeURIComponent(currentPath)}`, request.url)
      );
    }

    return NextResponse.redirect(
      new URL(`/login?next=${encodeURIComponent(currentPath)}`, request.url)
    );
  }

  if (AUTH_PAGES.has(pathname)) {
    if (hasAccessToken) {
      return NextResponse.redirect(new URL(requestedNext, request.url));
    }

    if (hasSessionCookie) {
      return NextResponse.redirect(
        new URL(`/refresh?next=${encodeURIComponent(requestedNext)}`, request.url)
      );
    }
  }

  if (pathname === '/refresh' && hasAccessToken) {
    return NextResponse.redirect(new URL(requestedNext, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/console/:path*', '/login', '/refresh'],
};
