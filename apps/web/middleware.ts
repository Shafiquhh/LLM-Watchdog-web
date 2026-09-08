export { default } from 'next-auth/middleware';

export const config = {
  // Protect all /dashboard routes — unauthenticated visitors get redirected to /login
  matcher: ['/dashboard/:path*'],
};
