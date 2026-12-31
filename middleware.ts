import { NextResponse, type NextRequest } from 'next/server';
import { defaultLocale, isLocale, type Locale } from './lib/i18n';

function preferred(req: NextRequest): Locale {
  const cookie = req.cookies.get('mt-lang')?.value;
  if (isLocale(cookie)) return cookie;
  const header = req.headers.get('accept-language') || '';
  for (const part of header.split(',')) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return defaultLocale;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split('/')[1];
  if (isLocale(first)) return NextResponse.next();
  // the bare address opens the green front page; /en, /ar and /ur stay the homepage
  const url = req.nextUrl.clone();
  url.pathname = `/${preferred(req)}${pathname === '/' ? '/welcome' : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!api|_next|media|favicon|icon|apple-icon|robots.txt|sitemap.xml|.*\\..*).*)'],
};
