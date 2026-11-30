import { useEffect } from 'react';
import { getSiteOrigin } from './authRedirect';

const ORIGIN = getSiteOrigin();

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

export interface PageMeta { title: string; description?: string; path?: string; index?: boolean }

/**
 * Effects don't run during the build-time pre-render (src/prerender.tsx), so there the page's
 * meta is recorded here and scripts/prerender.mjs writes it into the page's <head>.
 * import.meta.env.SSR is false in the browser build, so this branch is removed from it.
 */
export const ssrMeta: { current: PageMeta | null } = { current: null };

/**
 * Title, description, canonical URL and social tags for a public page. Pass `index: false` for
 * screens that shouldn't appear in search results.
 */
export function usePageMeta({ title, description, path, index = true }: PageMeta) {
  if (import.meta.env.SSR) ssrMeta.current = { title, description, path, index };
  useEffect(() => {
    document.title = title;
    setMeta('name', 'robots', index ? 'index, follow' : 'noindex, nofollow');
    if (description) {
      setMeta('name', 'description', description);
      setMeta('property', 'og:description', description);
      setMeta('name', 'twitter:description', description);
    }
    setMeta('property', 'og:title', title);
    setMeta('name', 'twitter:title', title);
    if (path !== undefined) {
      setCanonical(ORIGIN + path);
      setMeta('property', 'og:url', ORIGIN + path);
    }
  }, [title, description, path, index]);
}
