#!/usr/bin/env node
// Stamps the shared partials into every page, between markers:
//   <!-- @head --> … <!-- /@head -->     inside <head>
//   <!-- @header --> … <!-- /@header --> first thing in <body>
//   <!-- @footer --> … <!-- /@footer --> last thing in <body>
// and sets <html data-root="…"> to the page's way back to the site root.
// Then it stamps a version, ?v=<hash of all site JS and CSS>, on every local
// script and stylesheet in the pages and on every relative import in assets/js,
// so a browser holding an older copy of any module fetches the new one after a
// deploy (three.js in assets/vendor never changes and is left alone).
// Idempotent: run it again after editing a partial, a script or a stylesheet.
//   node tools/assemble.mjs
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const SITE = path.resolve(here, '..');
const SKIP = new Set(['design', 'tools', 'node_modules', 'assets', '.git']);
const partial = (n) => fs.readFileSync(path.join(here, 'partials', `${n}.html`), 'utf8').trim();
const PARTS = { head: partial('head'), header: partial('header'), footer: partial('footer') };
const STAMP = /\?v=[0-9a-f]{8}/g;
// a relative module specifier, in `from '…'`, `import '…'` or `import('…')`, with any old stamp
const IMPORT = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"?]+\.js)(?:\?v=[0-9a-f]{8})?\2/g;
// a page's own script or stylesheet
const ASSET = /((?:src|href)=")([^"?]*assets\/(?:js|css)\/[^"?]+\.(?:js|css))(?:\?v=[0-9a-f]{8})?"/g;

function filesUnder(dir, ext, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'vendor') filesUnder(p, ext, out); }
    else if (e.name.endsWith(ext)) out.push(p);
  }
  return out;
}
const scripts = () => filesUnder(path.join(SITE, 'assets/js'), '.js');

// one version for the whole site: changes whenever any script or stylesheet does
export function siteVersion() {
  const files = [...scripts(), ...filesUnder(path.join(SITE, 'assets/css'), '.css')].sort();
  const hash = crypto.createHash('sha1');
  for (const f of files) hash.update(path.relative(SITE, f)).update('\0').update(fs.readFileSync(f, 'utf8').replace(STAMP, '')).update('\0');
  return hash.digest('hex').slice(0, 8);
}
const stampHtml = (html, v) => html.replace(ASSET, (m, attr, href) => `${attr}${href}?v=${v}"`);
const stampJs = (code, v) => code.replace(IMPORT, (m, lead, q, spec) => (spec.includes('/vendor/') ? m : `${lead}${q}${spec}?v=${v}${q}`));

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
  const v = siteVersion();
  let js = 0;
  for (const file of scripts()) {
    const code = fs.readFileSync(file, 'utf8');
    const out = stampJs(code, v);
    if (out !== code) { fs.writeFileSync(file, out); js += 1; }
  }
  console.log(`version ${v}: stamped ${js} script(s)`);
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
    html = stampHtml(html, v);
    if (html !== before) { fs.writeFileSync(file, html); n += 1; }
  }
  console.log(`assembled ${n} page(s)`);
}
