/**
 * Runs after `vite build` and the SSR build of src/prerender.tsx (see "build" in package.json).
 *
 * 1. dist/index.html becomes the homepage with its real content rendered in, so crawlers that
 *    don't run JavaScript read the page itself, not a spinner. Vercel serves this file for "/".
 * 2. dist/app.html is the plain app shell for every other route (vercel.json rewrites to it).
 *    It has no homepage text, canonical, og:url or structured data, so /pricing, /contact and
 *    the rest no longer present themselves as copies of the homepage before JavaScript runs.
 *
 * If rendering fails the build fails, rather than shipping a broken homepage.
 */
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(web, 'dist');
const ssrDir = join(web, 'dist-ssr');

// supabase-js checks for a WebSocket constructor when its client is created at import time
// (Node 20 has none). Nothing connects during a render, so an empty stand-in is enough.
globalThis.WebSocket ??= class {};

const { render } = await import(pathToFileURL(join(ssrDir, 'prerender.js')).href);
const shell = readFileSync(join(dist, 'index.html'), 'utf8');

const ROOT = /<div id="root">[\s\S]*?<\/div>\s*(?=<\/body>)/;
if (!ROOT.test(shell)) throw new Error('prerender: <div id="root"> not found in dist/index.html');

// The app shell keeps the loading spinner and drops the homepage-only parts.
const spinner = shell.match(/<div id="root">\s*(?:<!--[\s\S]*?-->\s*)?(<div style="display:flex[\s\S]*?<\/div>\s*<\/div>)/);
if (!spinner) throw new Error('prerender: loading spinner not found in dist/index.html');
let app = shell
  .replace(ROOT, `<div id="root">\n      ${spinner[1]}\n    </div>\n  `)
  .replace(/\s*<link rel="canonical"[^>]*>/, '')
  .replace(/\s*<meta property="og:url"[^>]*>/, '')
  .replace(/\s*<!-- Plans and prices mirror[^>]*-->/, '')
  .replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
  // Each route sets its own title and description when it mounts; until then stay generic.
  .replace(/<title>[^<]*<\/title>/, '<title>Auvryn</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="Auvryn: a workspace for client work, from agreed scope to the final invoice." />')
  // Each route states its own robots rule (usePageMeta); the shell shouldn't pre-empt it.
  .replace(/<meta name="robots" content="index, follow" \/>/, '');
writeFileSync(join(dist, 'app.html'), app);

const body = render('/');
if (body.length < 10_000 || !body.includes('<h1')) throw new Error(`prerender: homepage render looks wrong (${body.length} chars)`);
writeFileSync(join(dist, 'index.html'), shell.replace(ROOT, `<div id="root">${body}</div>\n  `));

rmSync(ssrDir, { recursive: true, force: true });
const words = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
console.log(`prerender: dist/index.html now carries the homepage (${words} words); dist/app.html is the app shell.`);
