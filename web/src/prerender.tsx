/**
 * Build-time render of the public homepage, so crawlers that don't run JavaScript (AI answer
 * engines, link previews, Bing's first pass) get the real page instead of an empty shell.
 * Used only by scripts/prerender.mjs after `vite build`; the browser app never imports it.
 * The client still mounts with createRoot, which replaces this markup with the live page.
 */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Landing from './pages/Landing';

export function render(url: string): string {
  return renderToString(
    <ThemeProvider>
      <StaticRouter location={url}>
        <Landing />
      </StaticRouter>
    </ThemeProvider>
  );
}
