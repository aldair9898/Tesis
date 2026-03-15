import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const sessionToken = request.cookies.get('sessionToken')?.value;
  const pathname = request.nextUrl.pathname;

  // Rutas públicas (no requieren autenticación)
  // Note: route groups (auth) and (protected) don't appear in URLs
  const publicRoutes = ['/login', '/'];

  // Si no hay token y está en ruta pública, permitir
  if (!sessionToken && publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // Si no hay token y está en ruta protegida, redirigir a login
  if (!sessionToken && !publicRoutes.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Si hay token y está en login, redirigir a dashboard
  if (sessionToken && pathname === '/login') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
