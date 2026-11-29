const DEFAULT_PRODUCTION_SITE_URL = 'https://www.auvryn.in';

/**
 * Resolves the canonical origin for authentication redirects and public metadata.
 * - Preserves `localhost` / `127.0.0.1` for local development.
 * - Uses `VITE_SITE_URL` when configured (production custom domain `https://www.auvryn.in`).
 * - Everything else returns to the custom domain, www.auvryn.in (the old auvrynplatform.vercel.app
 *   domain has been removed, so auth links must never point at it).
 */
export function getSiteOrigin(): string {
  const envSiteUrl = (import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');

  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return origin;
    }
    if (envSiteUrl) {
      return envSiteUrl;
    }
    return DEFAULT_PRODUCTION_SITE_URL;
  }

  return envSiteUrl || DEFAULT_PRODUCTION_SITE_URL;
}

export function getAuthRedirectUrl(path = '/'): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getSiteOrigin()}${normalizedPath}`;
}
