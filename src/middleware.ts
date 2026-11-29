import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware((context, next) => {
  const url = new URL(context.request.url);

  // In development mode, auto-redirect URLs without trailing slash so Astro doesn't show dev prompt
  if (
    !url.pathname.endsWith('/') &&
    !url.pathname.includes('.') &&
    !url.pathname.startsWith('/_') &&
    !url.pathname.startsWith('/@')
  ) {
    return context.redirect(url.pathname + '/' + (url.search || ''), 302);
  }

  return next();
});
