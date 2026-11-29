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

/**
 * Title, description, canonical URL and social tags for a public page. Pass `index: false` for
 * screens that shouldn't appear in search results.
 */
export function usePageMeta({ title, description, path, index = true }: { title: string; description?: string; path?: string; index?: boolean }) {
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
