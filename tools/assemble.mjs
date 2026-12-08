#!/usr/bin/env node
// Stamps the shared partials into every page, between markers:
//   <!-- @head --> … <!-- /@head -->     inside <head>
//   <!-- @header --> … <!-- /@header --> first thing in <body>
//   <!-- @footer --> … <!-- /@footer --> last thing in <body>
// and sets <html data-root="…"> to the page's way back to the site root.
// Idempotent: run it again after editing a partial.  node tools/assemble.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const SITE = path.resolve(here, '..');
const SKIP = new Set(['design', 'tools', 'node_modules', 'assets', '.git']);
const partial = (n) => fs.readFileSync(path.join(here, 'partials', `${n}.html`), 'utf8').trim();
const PARTS = { head: partial('head'), header: partial('header'), footer: partial('footer') };

export function pages(dir = SITE, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP.has(e.name) && !e.name.startsWith('.')) pages(path.join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(path.join(dir, e.name));
  }
  return out;
}
// The way back to the site root. 404.html is served at any URL depth, so it gets
// root-absolute paths.
export const rootOf = (file) => {
  if (path.relative(SITE, file) === '404.html') return '/';
  const depth = path.relative(SITE, path.dirname(file)).split(path.sep).filter(Boolean).length;
  return '../'.repeat(depth);
};

if (process.argv[1] && path.resolve(process.argv[1]) === url.fileURLToPath(import.meta.url)) {
  let n = 0;
  for (const file of pages()) {
    let html = fs.readFileSync(file, 'utf8');
    const root = rootOf(file);
    const before = html;
    for (const [key, body] of Object.entries(PARTS)) {
      const re = new RegExp(`<!-- @${key} -->[\\s\\S]*?<!-- /@${key} -->`);
      if (!re.test(html)) { console.log(`${path.relative(SITE, file)}: no @${key} markers`); continue; }
      // a link to the root itself must not come out empty on the home page
      const filled = body.replaceAll('href="{ROOT}"', `href="${root || './'}"`).replaceAll('{ROOT}', root);
      html = html.replace(re, () => `<!-- @${key} -->\n${filled}\n<!-- /@${key} -->`);
    }
    html = html.replace(/<html\b[^>]*>/, () => `<html lang="ro" data-root="${root}">`);
    if (html !== before) { fs.writeFileSync(file, html); n += 1; }
  }
  console.log(`assembled ${n} page(s)`);
}
