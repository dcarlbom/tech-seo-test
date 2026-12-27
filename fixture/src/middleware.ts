import { NextResponse, type NextRequest } from 'next/server';
import { isProductionDeploy } from './lib/env';
import {
  DEFAULT_LOCALE,
  detectLocaleFromAcceptLanguage,
  isValidLocale,
} from './lib/i18n';

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname === '/') {
    const preferred =
      request.cookies.get('fc_locale')?.value ||
      detectLocaleFromAcceptLanguage(request.headers.get('accept-language'));
    const targetLocale = isValidLocale(preferred) ? preferred : DEFAULT_LOCALE;
    return NextResponse.redirect(new URL(`/${targetLocale}`, request.url), 307);
  }

  if (pathname.startsWith('/gear/')) {
    const destination = new URL(`/${DEFAULT_LOCALE}${pathname}${search}`, request.url);
    return NextResponse.redirect(destination, 302);
  }

  const segments = pathname.split('/').filter(Boolean);
  const firstSegment = segments[0];

  if (firstSegment && isValidLocale(firstSegment)) {
    const localeCookie = request.cookies.get('fc_locale')?.value;
    if (!localeCookie) {
      const preferred = detectLocaleFromAcceptLanguage(
        request.headers.get('accept-language')
      );
      if (preferred !== firstSegment) {
        const rest = segments.slice(1).join('/');
        const targetPath = rest ? `/${preferred}/${rest}` : `/${preferred}`;
        return NextResponse.redirect(
          new URL(`${targetPath}${search}`, request.url),
          307
        );
      }
    }
  }

  const response = NextResponse.next();

  if (/^\/[a-z]{2}-[a-z]{2}\/preview(\/|$)/.test(pathname)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  if (/^\/[a-z]{2}-[a-z]{2}\/guides(\/|$)/.test(pathname) && !isProductionDeploy()) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|api/|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
