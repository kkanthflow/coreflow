/**
 * Build-time render of the public marketing pages, so crawlers that don't run JavaScript (AI answer
 * engines, link previews, Bing's first pass) get each page's real content and <head>, not an empty
 * shell. Used only by scripts/prerender.mjs after `vite build`; the browser app never imports it.
 * The client still mounts with createRoot, which replaces this markup with the live page.
 */
import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ssrMeta, type PageMeta } from './lib/usePageMeta';
import Landing from './pages/Landing';
import Pricing from './pages/Pricing';
import Contact from './pages/Contact';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

/** Every route listed here is written to dist/ as a static page. Keep in step with the sitemap. */
export const ROUTES: Record<string, ComponentType> = {
  '/': Landing,
  '/pricing': Pricing,
  '/contact': Contact,
  '/privacy': Privacy,
  '/terms': Terms,
};

export function render(url: string): { html: string; meta: PageMeta | null } {
  const Page = ROUTES[url];
  if (!Page) throw new Error(`prerender: no page for ${url}`);
  ssrMeta.current = null;
  const html = renderToString(
    <ThemeProvider>
      <StaticRouter location={url}>
        <Page />
      </StaticRouter>
    </ThemeProvider>
  );
  return { html, meta: ssrMeta.current };
}
