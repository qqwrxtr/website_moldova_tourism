#!/usr/bin/env node
// Static checks for the site. Reads files only; renders nothing.
//   node tools/check.mjs                 every page, script and the stylesheet
//   node tools/check.mjs tururi/index.html assets/js/pages/tours.js
// Errors stop with exit code 1; warnings do not.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import url from 'node:url';
import { execFileSync } from 'node:child_process';
import { pages as allPages, siteVersion } from './assemble.mjs';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const SITE = path.resolve(here, '..');
const rel = (f) => path.relative(SITE, f);
const read = (f) => fs.readFileSync(f, 'utf8');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TW_PALETTE = /(?<![\w-])(?:bg|text|border|fill|stroke|from|via|to|ring|outline|decoration|shadow|divide|placeholder|caret|accent)-(?:white|black|gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)(?:-\d{2,3})?(?![\w-])/;
const BANNED = /\b(lorem|ipsum|placeholder|dummy|demo|mock|fake|fictional|simulated|sample|TODO|TBD)\b/i;
const BARE_RO = /\b(Chisinau|Destinatii|Traditii|manastir(?:e|ea|i)|Milestii|Capriana|Tipova|Hincu|calatori(?:e|i)|si|sambata|tara|tarii|fortareata|cetatii)\b/;
const sprite = read(path.join(SITE, 'assets/icons/sprite.svg'));
const spriteIds = new Set([...sprite.matchAll(/<symbol[^>]*\bid="([^"]+)"/g)].map((m) => m[1]));
const idCache = new Map();
const VERSION = siteVersion();   // the ?v= stamp assemble.mjs puts on scripts, stylesheets and imports

function idsOf(file) {
  if (!idCache.has(file)) idCache.set(file, new Set([...read(file).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])));
  return idCache.get(file);
}
function resolveLink(fromFile, href) {
  const [p, frag] = href.split('#');
  const clean = p ? p.split('?')[0] : '';
  let target = !p ? fromFile : clean.startsWith('/') ? path.join(SITE, clean) : path.resolve(path.dirname(fromFile), clean || '.');
  if (p && (clean.endsWith('/') || (fs.existsSync(target) && fs.statSync(target).isDirectory()))) target = path.join(target, 'index.html');
  return { target, frag };
}

function checkPage(file) {
  const E = []; const W = [];
  const raw = read(file);
  const html = raw.replace(/<!--[\s\S]*?-->/g, (m) => (m.startsWith('<!-- @') || m.startsWith('<!-- /@') ? m : ''));
  const noScript = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  if (/\{ROOT\}/.test(html)) E.push('{ROOT} left in the page: run node tools/assemble.mjs');
  for (const m of html.matchAll(/(?:src|href)="([^"]*assets\/(?:js|css)\/[^"]+)"/g)) {
    if (!m[1].endsWith(`?v=${VERSION}`)) { E.push(`${m[1]} lacks the current version stamp ?v=${VERSION}: run node tools/assemble.mjs`); break; }
  }
  for (const k of ['head', 'header', 'footer']) {
    const m = html.match(new RegExp(`<!-- @${k} -->([\\s\\S]*?)<!-- /@${k} -->`));
    if (!m) E.push(`no <!-- @${k} --> markers`);
    else if (!m[1].trim()) W.push(`@${k} is empty until node tools/assemble.mjs runs`);
  }
  if (!/<title>[^<]{3,}<\/title>/.test(html)) E.push('no <title>');
  if (!/<meta name="description" content="[^"]{40,}"/.test(html)) E.push('no meta description of 40+ characters');
  if (!/<body[^>]*\bdata-page="[a-z0-9-]+"/.test(html)) E.push('<body> has no data-page');
  if (!/<main\b[^>]*\bid="main"/.test(html)) E.push('no <main id="main">');
  // ids
  const seen = new Map();
  for (const m of noScript.replace(/<template[\s\S]*?<\/template>/g, '').matchAll(/\bid="([^"]+)"/g)) { seen.set(m[1], (seen.get(m[1]) || 0) + 1); }
  for (const [id, n] of seen) if (n > 1) E.push(`id "${id}" appears ${n} times`);
  // links and sources
  for (const m of noScript.matchAll(/\b(href|src|xlink:href)="([^"]*)"/g)) {
    const v = m[2];
    if (!v) { E.push(`empty ${m[1]}`); continue; }
    if (v === '#') { E.push('dead href="#"'); continue; }
    if (/^(https?:|mailto:|tel:|data:|blob:)/.test(v)) continue;
    if (/^javascript:/i.test(v)) { E.push(`javascript: link ${v}`); continue; }
    if (v.includes('{ROOT}')) continue;
    const { target, frag } = resolveLink(file, v);
    if (target.includes(`${path.sep}assets${path.sep}icons${path.sep}sprite.svg`)) { if (frag && !spriteIds.has(frag)) E.push(`sprite has no symbol #${frag}`); continue; }
    if (!fs.existsSync(target)) { E.push(`${m[1]}="${v}" points at nothing (${rel(target)})`); continue; }
    if (frag && target.endsWith('.html') && !idsOf(target).has(frag)) E.push(`${m[1]}="${v}": no id "${frag}" in ${rel(target)}`);
  }
  for (const m of noScript.matchAll(/\baria-(?:labelledby|controls|describedby)="([^"]+)"/g)) for (const id of m[1].split(/\s+/)) if (!seen.has(id)) E.push(`aria reference "${id}" has no element`);
  for (const m of noScript.matchAll(/<label[^>]*\bfor="([^"]+)"/g)) if (!seen.has(m[1])) E.push(`label for="${m[1]}" has no element`);
  // colour and type discipline
  const hexes = noScript.replace(/<meta name="theme-color"[^>]*>/, '').match(/(?<![\w&#])#[0-9a-fA-F]{6}\b/g);
  if (hexes) E.push(`raw hex colour ${hexes[0]} (use the palette classes or var(--c-*))`);
  const tw = noScript.match(TW_PALETTE);
  if (tw) E.push(`Tailwind default colour "${tw[0]}" is not in this palette`);
  const small = noScript.match(/(?<![\w-])text-(?:xs|\[(?:[0-9]|1[0-2])(?:\.\d+)?px\]|\[0?\.\d+rem\])(?![\w-])/);
  if (small) E.push(`text under 13px: "${small[0]}"`);
  for (const m of noScript.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)) if (+m[1] < 13) E.push(`inline font-size ${m[1]}px is under 13px`);
  // images
  for (const m of noScript.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0];
    if (!/\balt="/.test(tag)) E.push(`<img> without alt: ${tag.slice(0, 80)}`);
    if (!/\bwidth="\d+"/.test(tag) || !/\bheight="\d+"/.test(tag)) E.push(`<img> without width and height: ${tag.slice(0, 80)}`);
  }
  // copy
  const text = noScript.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const banned = text.match(BANNED);
  if (banned) E.push(`copy: "${banned[1]}" must not appear on the page`);
  const bare = text.match(BARE_RO);
  if (bare) W.push(`copy: "${bare[1]}" looks like Romanian without its diacritics`);
  // tag balance
  const stack = []; const re = /<(\/?)([a-zA-Z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g; let m;
  const body = noScript.replace(/<!DOCTYPE[^>]*>/i, '');
  while ((m = re.exec(body))) {
    const [, close, tag0, self] = m; const tag = tag0.toLowerCase();
    if (close) { const top = stack.pop(); if (!top || top !== tag) { E.push(`markup: </${tag}> closes ${top ? `<${top}>` : 'nothing'}`); break; } }
    else if (!self && !VOID.has(tag)) stack.push(tag);
  }
  if (stack.length && !E.some((e) => e.startsWith('markup'))) E.push(`markup: <${stack[stack.length - 1]}> is never closed`);
  return { E, W };
}

function checkScript(file) {
  const E = []; const W = [];
  const js = read(file);
  const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const tmp = path.join(os.tmpdir(), `lt-check-${process.pid}-${path.basename(file).replace(/\.\w+$/, '')}.mjs`);
  fs.writeFileSync(tmp, js);
  try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
  catch (e) { E.push(`syntax: ${String(e.stderr || e.message).split('\n').filter((l) => /Error/.test(l))[0] || 'does not parse'}`); }
  finally { fs.rmSync(tmp, { force: true }); }
  const hexes = code.match(/(['"`])#[0-9a-fA-F]{6}\1/);
  if (hexes) E.push(`raw hex colour ${hexes[0]} (use hex('token'), rgba() or mix() from core.js)`);
  const num = code.match(/\b0x(?!000000\b)[0-9a-fA-F]{6}\b/);
  if (num) E.push(`raw colour number ${num[0]} (use ctx.color('token'))`);
  const browser = file.includes(`${path.sep}assets${path.sep}js${path.sep}`);
  for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\1/g)) {
    const [spec, query = ''] = m[2].split('?');
    const t = path.resolve(path.dirname(file), spec);
    if (!fs.existsSync(t)) E.push(`imports ${spec}, which does not exist`);
    // one URL per module: an unstamped or stale import would load a second, older copy
    else if (browser && !spec.includes('/vendor/') && query !== `v=${VERSION}`) E.push(`imports ${m[2]} without the current version stamp: run node tools/assemble.mjs`);
  }
  if (browser && /\bwindow\.\w+\s*=|\bglobalThis\b/.test(code)) E.push('no globals (window.x = …, globalThis)');
  if (browser && /\balert\(|\bconfirm\(|\bprompt\(/.test(code)) E.push('no alert, confirm or prompt');
  if (browser && /\bfrom\s*['"]three['"]|import\(\s*['"]three['"]/.test(code)) E.push("import three.js with loadThree() from stage3d.js, not the bare 'three' specifier");
  for (const m of code.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.){12,})\1/g)) { const b = m[2].match(BANNED); if (b && !/placeholder/i.test(b[1])) { E.push(`copy in script: "${b[1]}"`); break; } }
  return { E, W };
}

function checkCss(file) {
  const E = []; const W = [];
  const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/font(?:-size)?\s*:\s*(?:[\w\s/-]*?\s)?(\d+(?:\.\d+)?)px/g)) if (+m[1] < 13) E.push(`font size ${m[1]}px is under 13px`);
  const outside = css.replace(/:root\s*\{[\s\S]*?\}/, '');
  const hexes = outside.match(/#[0-9a-fA-F]{3,8}\b/);
  if (hexes) E.push(`raw hex ${hexes[0]} outside :root`);
  let depth = 0; for (const ch of css) { if (ch === '{') depth++; if (ch === '}') depth--; if (depth < 0) break; }
  if (depth !== 0) E.push('unbalanced braces');
  return { E, W };
}

// Selectors a page's own modules use must match something: an id or class in
// the page, in the partials, or created by script. A miss is the commonest way
// never-run code throws (null.addEventListener). Reported per page.
const PARTIALS = ['head', 'header', 'footer'].map((n) => read(path.join(here, 'partials', `${n}.html`))).join('\n');
function moduleClosure(entry, seen = new Set()) {
  if (seen.has(entry) || !fs.existsSync(entry)) return seen;
  seen.add(entry);
  const js = read(entry);
  for (const m of js.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+)\1/g)) {
    const t = path.resolve(path.dirname(entry), m[2].split('?')[0]);
    if (t.includes(`${path.sep}pages${path.sep}`) || t.includes(`${path.sep}3d${path.sep}`) || t.includes(`${path.sep}data${path.sep}`)) moduleClosure(t, seen);
  }
  return seen;
}
function checkSelectors(page) {
  const W = [];
  const html = read(page);
  const mods = [...html.matchAll(/<script type="module" src="([^"]*assets\/js\/(?:pages|3d)\/[^"]+)"/g)].map((m) => path.resolve(path.dirname(page), m[1].split('?')[0]));
  if (!mods.length) return W;
  const files = new Set(); mods.forEach((m) => moduleClosure(m, files));
  const js = [...files].map(read).join('\n');
  const haveIds = new Set([...(html + PARTIALS).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of js.matchAll(/(?:\bid\s*[:=]\s*|id=\\?["'`]|setAttribute\(\s*['"]id['"]\s*,\s*)['"`]?([\w-]+)/g)) haveIds.add(m[1]);
  const haveClasses = new Set();
  for (const m of (html + PARTIALS).matchAll(/\bclass="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => haveClasses.add(c));
  for (const m of js.matchAll(/class(?:Name)?\s*[:=]\s*(['"`])([^'"`]*)\1|class=\\?["']([^"'\\]*)|classList\.(?:add|toggle)\(([^)]*)\)/g)) {
    const raw = m[2] || m[3] || m[4] || '';
    raw.replace(/['"`]/g, ' ').split(/[\s,]+/).forEach((c) => c && haveClasses.add(c));
  }
  const css = read(path.join(SITE, 'assets/css/site.css'));
  for (const m of css.matchAll(/\.([_a-zA-Z][\w-]*)/g)) haveClasses.add(m[1]);
  const seenMiss = new Set();
  for (const m of js.matchAll(/(?:\$\$?|querySelector(?:All)?|closest|matches)\(\s*(['"`])((?:(?!\1)[^\\]|\\.)*?)\1/g)) {
    const sel = m[2].replace(/\$\{[^}]*\}/g, '');
    for (const id of sel.matchAll(/#([\w-]+)/g)) if (!haveIds.has(id[1]) && !seenMiss.has('#' + id[1])) { seenMiss.add('#' + id[1]); W.push(`script selects #${id[1]}, which is not in the page, the partials or created by script`); }
    for (const c of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!haveClasses.has(c[1]) && !seenMiss.has('.' + c[1])) { seenMiss.add('.' + c[1]); W.push(`script selects .${c[1]}, which is in no markup, style or script`); }
  }
  for (const m of js.matchAll(/getElementById\(\s*['"]([\w-]+)['"]/g)) if (!haveIds.has(m[1])) W.push(`script gets #${m[1]}, which is not in the page`);
  return W;
}

function walk(dir, ext, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'vendor') walk(p, ext, out); } else if (ext.some((x) => e.name.endsWith(x))) out.push(p);
  }
  return out;
}

const args = process.argv.slice(2).map((a) => path.resolve(SITE, a));
const targets = args.length ? args : [...allPages(), ...walk(path.join(SITE, 'assets/js'), ['.js']), ...walk(here, ['.mjs']), ...walk(path.join(SITE, 'assets/css'), ['.css']), path.join(SITE, 'server.cjs')];
let errors = 0; let warnings = 0;
for (const f of targets) {
  if (!fs.existsSync(f)) { console.log(`${rel(f)}: ERROR file not found`); errors += 1; continue; }
  const res = f.endsWith('.html') ? checkPage(f) : f.endsWith('.css') ? checkCss(f) : checkScript(f);
  if (f.endsWith('.html')) res.W.push(...checkSelectors(f));
  res.W.forEach((w) => console.log(`${rel(f)}: warning: ${w}`));
  res.E.forEach((e) => console.log(`${rel(f)}: ERROR ${e}`));
  errors += res.E.length; warnings += res.W.length;
}
console.log(`${targets.length} file(s): ${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
