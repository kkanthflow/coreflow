/**
 * Runs after `vite build` and the SSR build of src/prerender.tsx (see "build" in package.json).
 *
 * 1. Each public marketing page (ROUTES in src/prerender.tsx) is written as static HTML with its
 *    real content and its own <head>: title, description, canonical, robots, social tags and
 *    structured data. "/" becomes dist/index.html; "/pricing" becomes dist/pricing/index.html, and
 *    vercel.json routes the clean URL to it. Crawlers that don't run JavaScript read the page itself.
 * 2. dist/app.html is the plain app shell for every other route (vercel.json rewrites to it). It
 *    carries no page-specific text, canonical or structured data.
 *
 * If rendering fails the build fails, rather than shipping a broken page.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(web, 'dist');
const ssrDir = join(web, 'dist-ssr');
const ORIGIN = 'https://www.auvryn.in';

// supabase-js checks for a WebSocket constructor when its client is created at import time
// (Node 20 has none). Nothing connects during a render, so an empty stand-in is enough.
globalThis.WebSocket ??= class {};

const { render, ROUTES } = await import(pathToFileURL(join(ssrDir, 'prerender.js')).href);
const shell = readFileSync(join(dist, 'index.html'), 'utf8');

const ROOT = /<div id="root">[\s\S]*?<\/div>\s*(?=<\/body>)/;
if (!ROOT.test(shell)) throw new Error('prerender: <div id="root"> not found in dist/index.html');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Replaces the content of one existing tag, failing loudly if the shell no longer has it. */
function setTag(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`prerender: ${pattern} not found in the shell`);
  return html.replace(pattern, replacement);
}

function headFor(html, url, meta) {
  const title = meta.title;
  const desc = meta.description;
  const canonical = ORIGIN + (meta.path ?? url);
  html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`);
  html = setTag(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`);
  html = setTag(html, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${esc(title)}" />`);
  if (desc) {
    html = setTag(html, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(desc)}" />`);
    html = setTag(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(desc)}" />`);
    html = setTag(html, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${esc(desc)}" />`);
  }
  html = setTag(html, /<meta name="robots"[^>]*>/, `<meta name="robots" content="${meta.index === false ? 'noindex, nofollow' : 'index, follow'}" />`);
  html = setTag(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${canonical}" />`);
  html = setTag(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${canonical}" />`);

  if (url !== '/') {
    // The homepage's organisation, site and plan data stay on the homepage; inner pages get a breadcrumb.
    const name = title.split(' · ')[0];
    const crumbs = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Auvryn', item: `${ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name, item: canonical },
      ],
    };
    // The page itself, tied by @id to the organisation and product described on the homepage.
    const page = {
      '@type': url === '/contact' ? 'ContactPage' : 'WebPage',
      '@id': `${canonical}#page`,
      url: canonical,
      name: title,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${ORIGIN}/#website` },
      about: { '@id': url === '/pricing' ? `${ORIGIN}/#app` : `${ORIGIN}/#org` },
    };
    const ld = { '@context': 'https://schema.org', '@graph': [page, crumbs] };
    html = html
      .replace(/\s*<!-- Plans and prices mirror[^>]*-->/, '')
      .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => `<script type="application/ld+json">${JSON.stringify(ld)}</script>`)
      // The hero fox only appears on the homepage.
      .replace(/\s*<!-- The brand intro and hero use this fox[^>]*-->\s*<link rel="preload" as="image"[^>]*>/, '');
  }
  return html;
}

// 1. The app shell, built from the untouched shell before any page overwrites dist/index.html.
const spinner = shell.match(/<div id="root">\s*(?:<!--[\s\S]*?-->\s*)?(<div style="display:flex[\s\S]*?<\/div>\s*<\/div>)/);
if (!spinner) throw new Error('prerender: loading spinner not found in dist/index.html');
const app = shell
  .replace(ROOT, `<div id="root">\n      ${spinner[1]}\n    </div>\n  `)
  .replace(/\s*<link rel="canonical"[^>]*>/, '')
  .replace(/\s*<meta property="og:url"[^>]*>/, '')
  .replace(/\s*<!-- Plans and prices mirror[^>]*-->/, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  // Each route sets its own title and description when it mounts; until then stay generic.
  .replace(/<title>[^<]*<\/title>/, '<title>Auvryn</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Auvryn: a workspace for client work, from agreed scope to the final invoice." />')
  // Each route states its own robots rule (usePageMeta); the shell shouldn't pre-empt it.
  .replace(/\s*<meta name="robots" content="index, follow" \/>/, '');
writeFileSync(join(dist, 'app.html'), app);

// 2. The marketing pages.
for (const url of Object.keys(ROUTES)) {
  const { html: body, meta } = render(url);
  if (!meta) throw new Error(`prerender: ${url} did not call usePageMeta`);
  if (body.length < 3_000 || !body.includes('<h1')) throw new Error(`prerender: ${url} render looks wrong (${body.length} chars)`);
  const page = headFor(shell, url, meta).replace(ROOT, `<div id="root">${body}</div>\n  `);
  const out = url === '/' ? join(dist, 'index.html') : join(dist, url.slice(1), 'index.html');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page);
  const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  console.log(`prerender: ${url.padEnd(9)} ${words} words  "${meta.title}"`);
}

rmSync(ssrDir, { recursive: true, force: true });
console.log('prerender: dist/app.html is the app shell for every other route.');
