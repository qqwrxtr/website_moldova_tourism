#!/usr/bin/env node
// Directions board stitcher and lint.
//   node build.mjs        lint every fragment in src/ and write index.html
//   node build.mjs d2     lint src/d2.html only and write out/d2.html
// A fragment (src/dN.html) is the inner HTML of <section class="dN dir">:
// one or more <style> blocks, markup, one or more <script> blocks. Its script
// is the body of function (root, rt) { ... }: root is the section, rt the
// shared runtime (src/runtime.js). Errors stop the build; warnings do not.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import url from 'node:url';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const project = path.resolve(here, '../..');
const SRC = path.join(here, 'src');
const ALL = ['d1', 'd2', 'd3'];
const NAMES = { d1: 'Urzeală', d2: 'Ogor', d3: 'Cianotipie' };
const FONTS = {
  d1: ['Yeseva One', 'Epilogue'],
  d2: ['Anybody', 'Wix Madefor Text'],
  d3: ['Newsreader', 'IBM Plex Sans', 'Playwrite RO'],
};
const SHELL_FONTS = ['Geist', 'Geist Mono'];
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Geist:wght@400..700&family=Geist+Mono:wght@400..600&family=Yeseva+One&family=Epilogue:wght@400..800&family=Anybody:wdth,wght@50..150,100..900&family=Wix+Madefor+Text:wght@400..800&family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&family=IBM+Plex+Sans:wght@400;500;600;700&family=Playwrite+RO:wght@100..400&display=swap';
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js';
const GENERIC = new Set(['sans-serif', 'serif', 'monospace', 'cursive', 'system-ui', 'ui-monospace', 'ui-sans-serif', 'Georgia', 'Arial Black', 'inherit', 'initial', 'unset']);
const COLOR_NAMES = 'white|black|red|blue|green|yellow|orange|gray|grey|silver|gold|navy|teal|pink|purple|brown|beige|ivory|cyan|magenta|lime|maroon|olive|aqua|fuchsia|tan|crimson|coral|salmon|khaki|violet|indigo|lightgray|darkgray';
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const REQUIRED = ['dir-head', 'dir-num', 'dir-name', 'dir-thesis', 'dir-facts', 'dir-pal', 'dir-tokens', 'dir-stage', 'site', 'site-screen', 's3', 's3-fallback', 'dir-row', 'dir-phone-col', 'phone', 'phone-screen', 'phone-status', 'replay', 'dir-specimen', 'dir-groups'];
const GROUPS = ['buttons', 'cards', 'navigation', 'form', 'itinerary', 'motion'];

const read = (p) => fs.readFileSync(p, 'utf8');

// ── palette from src/palette.json ────────────────────────────────────────
// One flat list, each colour tagged with its owner: 'shell', 'd1', 'd2', 'd3'.
// A direction may use its own colours and nothing else. The declared
// lettering pairs are checked against their minimum contrast.
function palette() {
  const board = JSON.parse(read(path.join(SRC, 'palette.json')));
  const out = [];
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  for (const owner of ['shell', ...ALL]) {
    const set = board[owner];
    const byName = Object.fromEntries(set.colors.map((c) => [c.name, c.hex]));
    for (const c of set.colors) {
      if (!/^#[0-9A-F]{6}$/.test(c.hex)) throw new Error(`palette: ${owner}.${c.name} is not #RRGGBB upper case`);
      if (out.some((o) => o.name === c.name)) throw new Error(`palette: "${c.name}" is declared twice`);
      out.push({ ...c, owner });
    }
    for (const [fg, bg, min] of set.pairs || []) {
      const a = lum(byName[fg]); const b = lum(byName[bg]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (ratio < min) throw new Error(`palette: ${owner} ${fg} on ${bg} is ${ratio.toFixed(2)}:1, under ${min}:1`);
    }
  }
  return { board, list: out };
}

// ── helpers ──────────────────────────────────────────────────────────────
function lineOf(src, idx) { return src.slice(0, idx).split('\n').length; }
function splitTop(s, sep = ',') {
  const parts = []; let depth = 0; let cur = '';
  for (const ch of s) {
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === sep && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}
function stringsOf(js) {
  const out = [];
  const re = /(['"`])((?:\\[\s\S]|(?!\1)[^\\])*)\1/g;
  let m;
  while ((m = re.exec(js))) out.push(m[2]);
  return out;
}
function stripJsComments(js) {
  // keep strings intact; drop // and /* */ comments outside strings
  let out = ''; let i = 0; let q = null;
  while (i < js.length) {
    const c = js[i]; const n = js[i + 1];
    if (q) { out += c; if (c === '\\') { out += n || ''; i += 2; continue; } if (c === q) q = null; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < js.length && js[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < js.length && !(js[i] === '*' && js[i + 1] === '/')) i++; i += 2; continue; }
    out += c; i++;
  }
  return out;
}

function splitFragment(src) {
  const errs = [];
  if (/<style\s+[^>]/.test(src)) errs.push('<style> must have no attributes');
  if (/<script\s+[^>]/.test(src)) errs.push('<script> must have no attributes');
  const css = []; const js = [];
  let html = src.replace(/<style>([\s\S]*?)<\/style>/g, (_, s) => { css.push(s); return ''; });
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (_, s) => { js.push(s); return ''; });
  return { css: css.join('\n'), js: js.join('\n'), html: html.trim(), errs };
}

// ── lint ─────────────────────────────────────────────────────────────────
function lint(d, frag, ctx) {
  const E = [...frag.errs]; const W = [];
  const css = frag.css.replace(/\/\*[\s\S]*?\*\//g, '');
  const js = stripJsComments(frag.js);
  const html = frag.html.replace(/<!--[\s\S]*?-->/g, '');
  const jsStrings = stringsOf(js);
  const all = css + '\n' + html + '\n' + js;

  if (!css.trim()) E.push('no <style> block');
  if (!js.trim()) E.push('no <script> block');

  // css structure and scoping
  const scopeRe = new RegExp('^\\.' + d + '(?![\\w-])');
  const walk = (block) => {
    let i = 0;
    while (i < block.length) {
      const open = block.indexOf('{', i);
      if (open < 0) { const rest = block.slice(i).trim(); if (rest) E.push(`css: stray text "${rest.slice(0, 60)}"`); return; }
      const prelude = block.slice(i, open).trim();
      let depth = 1; let j = open + 1;
      while (j < block.length && depth) { if (block[j] === '{') depth++; else if (block[j] === '}') depth--; j++; }
      if (depth) { E.push(`css: unbalanced braces after "${prelude.slice(0, 60)}"`); return; }
      const body = block.slice(open + 1, j - 1);
      if (prelude.includes(';')) E.push(`css: declaration outside a rule near "${prelude.slice(0, 60)}"`);
      if (/^@(media|supports|container|layer)\b/.test(prelude)) walk(body);
      else if (prelude.startsWith('@keyframes')) { const nm = prelude.split(/\s+/)[1] || ''; if (!nm.startsWith(d + '-')) E.push(`@keyframes ${nm}: name must start with ${d}-`); }
      else if (prelude.startsWith('@property')) { const nm = prelude.split(/\s+/)[1] || ''; if (!nm.startsWith('--' + d + '-')) E.push(`@property ${nm}: name must start with --${d}-`); }
      else if (prelude.startsWith('@')) E.push(`css: ${prelude.split(/\s/)[0]} is not allowed`);
      else for (const sel of splitTop(prelude)) if (!scopeRe.test(sel)) E.push(`css: selector not scoped to .${d}: "${sel}"`);
      i = j;
    }
  };
  walk(css);

  // raw colours
  const hexRe = /(^|[^\w&#-])#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![\w-])/g;
  for (const [label, text] of [['css', css], ['markup', html], ['script', js]]) {
    let m;
    while ((m = hexRe.exec(text))) E.push(`${label}: raw hex #${m[2]} (use var(--c-*))`);
    const fn = text.match(/(?<![\w.-])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/);
    if (fn) E.push(`${label}: raw colour function ${fn[1]}() (use var(--c-*) and color-mix; in script call rt.rgba / ctx.color as methods)`);
  }
  const rawNum = js.match(/\b0x[0-9a-fA-F]{3,8}\b/);
  if (rawNum) E.push(`script: raw colour number ${rawNum[0]} (use ctx.color('token'))`);
  const colorProps = /(?:^|[;{\s"'`])(background(?:-color)?|color|fill|stroke|border(?:-[a-z-]+)?|outline(?:-color)?|box-shadow|text-shadow|stop-color|flood-color|caret-color|text-decoration(?:-color)?|accent-color)\s*:\s*([^;}"'`]+)/g;
  const named = new RegExp(`\\b(${COLOR_NAMES})\\b`, 'i');
  for (const text of [css, html, js]) {
    let m;
    while ((m = colorProps.exec(text))) { const v = m[2].replace(/var\([^)]*\)/g, ''); const n = v.match(named); if (n) E.push(`named colour "${n[1]}" in ${m[1]}`); }
  }
  for (const m of html.matchAll(/\b(fill|stroke|stop-color|flood-color|color)\s*=\s*["']([^"']+)["']/g)) {
    if (named.test(m[2]) || /^#/.test(m[2])) E.push(`markup: ${m[1]}="${m[2]}" (use currentColor or var(--c-*))`);
  }
  for (const s of jsStrings) if (new RegExp(`^(${COLOR_NAMES})$`, 'i').test(s.trim())) E.push(`script: named colour string "${s}"`);

  // sizes under 13px
  const checkSize = (v, where) => {
    v = v.trim();
    let m;
    if ((m = v.match(/^(\d*\.?\d+)px/)) && +m[1] < 13) E.push(`${where}: font-size ${v} is under 13px`);
    if ((m = v.match(/^(\d*\.?\d+)r?em\b/)) && +m[1] < 0.8125) E.push(`${where}: font-size ${v} is under 13px`);
    if ((m = v.match(/^(\d*\.?\d+)cqw/)) && +m[1] * 2.72 < 13) E.push(`${where}: font-size ${v} is under 13px on a 272px screen`);
    if ((m = v.match(/^(?:clamp|min)\(\s*([^,)]+)/))) {
      const a = m[1].trim(); let k;
      if ((k = a.match(/^(\d*\.?\d+)px$/)) && +k[1] < 13) E.push(`${where}: font-size ${v} can go under 13px`);
      if ((k = a.match(/^(\d*\.?\d+)cqw$/)) && +k[1] * 2.72 < 13) E.push(`${where}: font-size ${v} can go under 13px`);
    }
  };
  for (const m of all.matchAll(/font-size\s*:\s*([^;}"'`]+)/g)) checkSize(m[1], 'font-size');
  for (const m of all.matchAll(/(?<![\w-])font\s*:\s*([^;}"'`]+)/g)) {
    const t = m[1].match(/(?:^|\s)((?:\d*\.?\d+)(?:px|rem|em|cqw)|(?:clamp|min|max)\([^)]*\))/);
    if (t) checkSize(t[1], 'font shorthand');
  }
  for (const m of all.matchAll(/font-size\s*=\s*["'](\d*\.?\d+)/g)) if (+m[1] < 13) E.push(`svg font-size="${m[1]}" is under 13`);
  for (const m of js.matchAll(/fontSize\s*=\s*['"`](\d*\.?\d+)px/g)) if (+m[1] < 13) E.push(`script: fontSize ${m[1]}px is under 13px`);

  // fonts
  const okFonts = new Set([...FONTS[d], ...GENERIC]);
  const checkFamilies = (list, where) => {
    for (const f of splitTop(list)) {
      const name = f.replace(/^['"]|['"]$/g, '').trim();
      if (!name || name.startsWith('var(')) continue;
      if (!okFonts.has(name)) E.push(`${where}: font "${name}" is not one of ${FONTS[d].join(', ')}`);
    }
  };
  for (const m of all.matchAll(/font-family\s*:\s*([^;}`]+)/g)) checkFamilies(m[1].replace(/["']\s*$/, ''), 'font-family');
  for (const m of all.matchAll(/(?<![\w-])font\s*:\s*([^;}`]+)/g)) {
    const t = m[1].match(/(?:\d*\.?\d+(?:px|rem|em|cqw|%)|(?:clamp|min|max|var)\([^)]*\))(?:\s*\/\s*\S+)?\s+(.+)$/);
    if (t && !/^var\(/.test(t[1].trim())) checkFamilies(t[1], 'font shorthand');
  }
  for (const m of html.matchAll(/font-family\s*=\s*["']([^"']+)["']/g)) checkFamilies(m[1], 'svg font-family');

  // custom properties
  const own = new Set(ctx.palette.filter((p) => p.owner === d).map((p) => p.name));
  const foreign = new Map(ctx.palette.filter((p) => p.owner !== d).map((p) => [p.name, p.owner]));
  const defined = new Set([...[...own].map((n) => `--c-${n}`), ...ctx.shellVars]);
  for (const m of all.matchAll(/(--[\w-]+)\s*:/g)) { if (m[1].startsWith('--c-')) E.push(`${m[1]} may not be redefined: --c-* are the palette`); else defined.add(m[1]); }
  for (const m of css.matchAll(/@property\s+(--[\w-]+)/g)) defined.add(m[1]);
  for (const m of js.matchAll(/setProperty\(\s*['"`](--[\w-]+)/g)) defined.add(m[1]);
  for (const m of all.matchAll(/var\(\s*(--[\w-]+)/g)) {
    if (defined.has(m[1])) continue;
    const f = m[1].startsWith('--c-') ? foreign.get(m[1].slice(4)) : null;
    E.push(f ? `var(${m[1]}) belongs to ${f}: use only this direction's colours` : `var(${m[1]}) is never defined`);
  }
  // colour tokens named in script (rt.hex, rt.rgba, rt.mix, ctx.color)
  for (const m of js.matchAll(/\b(?:hex|rgba|mix|color)\(\s*((?:['"][\w-]+['"]\s*,?\s*)+)/g)) {
    for (const s of stringsOf(m[1])) if (!own.has(s)) E.push(`script: colour token "${s}" is not one of this direction's colours`);
  }

  // ids and references
  const ids = new Set();
  for (const m of (html + '\n' + js).matchAll(/\bid\s*=\s*\\?["']([^"'$\\{}]+)\\?["']/g)) {
    const id = m[1];
    if (!id.startsWith(d + '-')) E.push(`id "${id}" must start with ${d}-`);
    if (ids.has(id) && !/<template/.test(html)) W.push(`id "${id}" appears twice in the source`);
    ids.add(id);
  }
  const known = (id) => ids.has(id) || ctx.icons.has(id) || ctx.shellIds.has(id);
  for (const m of (html + '\n' + js).matchAll(/(?:href|xlink:href)\s*=\s*\\?["']#([\w-]+)\\?["']/g)) if (!known(m[1])) E.push(`reference #${m[1]} does not exist`);
  for (const m of all.matchAll(/url\(\s*['"]?#([\w-]+)/g)) if (!known(m[1])) E.push(`url(#${m[1]}) does not exist`);
  for (const m of html.matchAll(/\baria-(?:labelledby|controls|describedby)\s*=\s*["']([^"']+)["']/g)) for (const id of m[1].split(/\s+/)) if (!known(id) && !id.includes('$')) E.push(`aria reference "${id}" does not exist`);
  for (const m of js.matchAll(/\bicon\(\s*['"]([\w-]+)['"]/g)) if (!ctx.icons.has('i-' + m[1])) E.push(`rt.icon("${m[1]}") is not in the sprite`);

  // tag balance
  {
    const stack = []; const re = /<(\/?)([a-zA-Z][\w:-]*)\b(?:[^>"']|"[^"]*"|'[^']*')*?(\/?)>/g; let m;
    while ((m = re.exec(html))) {
      const [, close, tag0, self] = m; const tag = tag0.toLowerCase();
      if (close) {
        const top = stack.pop();
        if (!top || top.tag !== tag) { E.push(`markup: </${tag}> on line ${lineOf(html, m.index)} closes ${top ? '<' + top.tag + '> from line ' + top.line : 'nothing'}`); break; }
      } else if (!self && !VOID.has(tag)) stack.push({ tag, line: lineOf(html, m.index) });
    }
    if (stack.length) E.push(`markup: <${stack[stack.length - 1].tag}> from line ${stack[stack.length - 1].line} is never closed`);
  }

  // required scaffolding
  const classes = new Set();
  for (const m of html.matchAll(/\bclass\s*=\s*["']([^"']+)["']/g)) m[1].split(/\s+/).forEach((c) => c && !c.includes('$') && classes.add(c));
  for (const r of REQUIRED) if (!classes.has(r)) E.push(`scaffolding: no element with class "${r}"`);
  for (const g of GROUPS) if (!new RegExp(`data-grp=["']${g}["']`).test(html)) E.push(`scaffolding: no group data-grp="${g}"`);
  // a skeleton passes everything above, so check that every group carries real parts:
  // at least one .cell, and six rows in the motion table
  {
    const starts = [...html.matchAll(/data-grp=["']([a-z]+)["']/g)];
    starts.forEach((m, k) => {
      const body = html.slice(m.index, k + 1 < starts.length ? starts[k + 1].index : html.length);
      if (m[1] === 'motion') {
        const rows = Math.max(0, (body.match(/<tr\b/g) || []).length - 1);
        if (rows < 6) E.push(`group motion: ${rows} rows in the table, at least 6`);
      } else if (!/class=["'](?:[^"']*\s)?cell(?:\s[^"']*)?["']/.test(body)) E.push(`group ${m[1]}: no .cell in it (unfinished?)`);
    });
  }

  // class cross-reference: classes the script selects must exist somewhere
  const known2 = new Set([...classes, ...ctx.shellClasses]);
  for (const m of css.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) known2.add(m[1]);
  for (const s of jsStrings) {
    for (const m of s.matchAll(/\bclass\s*=\s*\\?["']([^"'\\]+)/g)) m[1].split(/\s+/).forEach((c) => known2.add(c));
  }
  for (const m of js.matchAll(/classList\.(?:add|remove|toggle|replace|contains)\(([^)]*)\)/g)) for (const s of stringsOf(m[1])) known2.add(s);
  for (const m of js.matchAll(/className\s*=\s*(['"`])([^'"`]*)\1/g)) m[2].split(/\s+/).forEach((c) => known2.add(c));
  for (const m of js.matchAll(/\bclass\s*:\s*(['"`])([^'"`]*)\1/g)) m[2].split(/\s+/).forEach((c) => known2.add(c));
  const dataAttrs = new Set();
  for (const m of all.matchAll(/data-([\w-]+)/g)) dataAttrs.add(m[1]);
  for (const m of js.matchAll(/dataset\.(\w+)/g)) dataAttrs.add(m[1].replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
  for (const m of js.matchAll(/(?:querySelector(?:All)?|closest|matches)\(\s*(['"`])((?:(?!\1).)*)\1/g)) {
    const sel = m[2].replace(/\$\{[^}]*\}/g, '');
    for (const c of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!known2.has(c[1])) E.push(`script selects .${c[1]} which is in no markup, style or script`);
    for (const a of sel.matchAll(/\[data-([\w-]+)/g)) if (!dataAttrs.has(a[1])) E.push(`script selects [data-${a[1]}] which is never set`);
  }
  for (const c of classes) if (!known2.has(c) || (!new RegExp(`\\.${c.replace(/[-]/g, '\\-')}(?![\\w-])`).test(css) && !ctx.shellClasses.has(c) && !js.includes(c))) W.push(`class "${c}" is unstyled and unused by the script`);

  // script syntax and habits
  try { new vm.Script(`(function (root, rt) {\n${frag.js}\n})`, { filename: `${d}.js` }); }
  catch (e) { E.push(`script syntax: ${e.message}${e.stack && e.stack.match(/:(\d+)/) ? ' (line ' + (+e.stack.match(/:(\d+)/)[1] - 1) + ')' : ''}`); }
  if (/\bwindow\.\w+\s*=|\bglobalThis\b/.test(js)) E.push('script: no globals (window.x = ..., globalThis)');
  if (/\bsetInterval\(/.test(js)) W.push('script: setInterval keeps running offscreen; prefer rt.loop or self-scheduling timeouts');
  if (/position\s*:\s*fixed/.test(all)) E.push('position: fixed is not allowed on the board');
  if (/<(img|iframe|link|object|embed)\b/i.test(html)) E.push('markup: no img, iframe, link, object or embed (no images on a directions page)');
  if (/https?:\/\//.test((html + js + css).replace(/http:\/\/www\.w3\.org\/[\w/.#-]*/g, ''))) E.push('fragment: no external URLs');
  if ((js.match(/\bstage3d\(/g) || []).length > 1) E.push('script: one rt.stage3d per direction (one WebGL context each)');
  if (!/\bstage3d\(/.test(js)) E.push('script: no rt.stage3d call: the hero needs its 3D stage');
  if (/\bimport\s*\(|\bfetch\s*\(|XMLHttpRequest|\beval\s*\(|new\s+Function\b/.test(js)) E.push('script: no import(), fetch, XHR, eval or new Function: three.js comes from rt.stage3d');
  if (/href\s*=\s*["']#["']/.test(html)) E.push('markup: dead href="#"');
  if (/!important/.test(css)) W.push('css: !important');
  for (const m of css.matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)) if (/\b(all|width|height|top|left|right|bottom|margin|padding)\b/.test(m[1])) W.push(`css: transition on a layout property: "${m[1].trim()}"`);
  const visible = html.replace(/<[^>]+>/g, ' ') + ' ' + jsStrings.join(' ');
  const banned = visible.match(/\b(lorem|ipsum|TODO|TBD|placeholder|dummy|demo|mock|fake|fictional|simulated|sample)\b/i);
  if (banned) E.push(`copy: "${banned[1]}" must not appear in visible text`);
  // Romanian copy written without its diacritics is the commonest slip
  const bare = visible.match(/\b(Chisinau|Destinatii|manastir\w*|Milestii|Capriana|Tipova|rezerva un|calatori\w*|traditii|sambata|si)\b/);
  if (bare) W.push(`copy: "${bare[1]}" looks like Romanian without diacritics`);

  return { E: [...new Set(E)], W: [...new Set(W)], ids };
}

// ── build ────────────────────────────────────────────────────────────────
//   node build.mjs with:d1,d3   the whole board with only those fragments in it,
//                               the others shown as on their way -> out/board.html
const arg = process.argv[2] || '';
const withList = arg.startsWith('with:') ? arg.slice(5).split(',').filter(Boolean) : null;
const only = withList ? null : arg || null;
if (only && !ALL.includes(only)) { console.error(`unknown direction "${only}" (d1, d2 or d3)`); process.exit(2); }
if (withList && withList.some((d) => !ALL.includes(d))) { console.error(`unknown direction in "${arg}"`); process.exit(2); }
const targets = only ? [only] : ALL;

const pal = palette();
const shell = read(path.join(SRC, 'shell.html'));
const runtime = read(path.join(SRC, 'runtime.js'));
const shellJs = read(path.join(SRC, 'shell.js'));
const icons = read(path.join(SRC, 'icons.svg'));
const shellCss = shell.slice(shell.indexOf('<style>'), shell.indexOf('</style>'));
const sourcesFile = path.join(SRC, 'sources.html');
const sources = fs.existsSync(sourcesFile) ? read(sourcesFile).trim() : '';
const ctx = {
  palette: pal.list,
  icons: new Set([...icons.matchAll(/id="(i-[\w-]+)"/g)].map((m) => m[1])),
  shellVars: new Set([...shellCss.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1])),
  shellClasses: new Set([...shellCss.matchAll(/\.([_a-zA-Z][\w-]*)/g)].map((m) => m[1]).concat(['dir', 'ps-time', 'ps-icons', 'phone-island', 'ic'])),
  shellIds: new Set(['d1', 'd2', 'd3', 'plan']),
};

let failed = false;
const parts = {};
const seenIds = new Map();
for (const d of targets) {
  const file = path.join(SRC, `${d}.html`);
  if ((withList && !withList.includes(d)) || !fs.existsSync(file)) { if (only) { console.error(`${d}: src/${d}.html not found`); process.exit(1); } console.log(`${d}: shown as on its way`); continue; }
  const frag = splitFragment(read(file));
  const { E, W, ids } = lint(d, frag, ctx);
  for (const id of ids) { if (seenIds.has(id) && seenIds.get(id) !== d) E.push(`id "${id}" is also used by ${seenIds.get(id)}`); seenIds.set(id, d); }
  W.forEach((w) => console.log(`${d} warning: ${w}`));
  E.forEach((e) => console.log(`${d} ERROR: ${e}`));
  console.log(`${d}: ${E.length} errors, ${W.length} warnings, ${frag.html.split('\n').length + frag.css.split('\n').length + frag.js.split('\n').length} lines`);
  if (E.length) failed = true;
  parts[d] = frag;
}
if (failed) { console.log('build stopped: fix the errors above'); process.exit(1); }

const sections = targets.map((d, i) => {
  if (!parts[d]) return `<section class="${d} dir" id="${d}" aria-label="${NAMES[d]}"><p class="dir-wait">0${i + 1} ${NAMES[d]} is on its way.</p></section>`;
  return `<section class="${d} dir" id="${d}" aria-label="${NAMES[d]}">\n${parts[d].html}\n</section>`;
}).join('\n');
const modules = targets.filter((d) => parts[d]).map((d) => `rt.module('${d}', function (root, rt) {\n${parts[d].js}\n});`).join('\n');
const flat = Object.fromEntries(pal.list.map((p) => [p.name, p.hex]));
const script = `(function () {\n'use strict';\nconst BOARD = ${JSON.stringify(pal.board)};\nconst rt = (function (PALETTE, THREE_URL) {\n${runtime}\n})(${JSON.stringify(flat)}, ${JSON.stringify(THREE_URL)});\n${shellJs}\n${modules}\nrt.start();\n})();`;
if (/<\/script/i.test(script)) { console.error('stitched script contains a closing script tag'); process.exit(1); }
try { new vm.Script(script, { filename: 'board.js' }); } catch (e) { console.error('stitched script does not parse: ' + e.message); process.exit(1); }

// Replacer functions, never replacement strings: a string replacement reads
// `$$` as `$`, `$&` as the match, and so on, which corrupts any script that
// uses `$` or `$$` as a name.
const fill = (tpl, key, value) => {
  if (tpl.split(key).length !== 2) throw new Error(`shell: ${key} must appear exactly once`);
  return tpl.replace(key, () => value);
};
let page = shell;
page = fill(page, '{{FONT_URL}}', FONT_URL);
page = fill(page, '{{PALETTE_CSS}}', pal.list.map((p) => `  --c-${p.name}: ${p.hex};`).join('\n'));
page = fill(page, '{{DIRECTION_CSS}}', targets.filter((d) => parts[d]).map((d) => `/* ${d} ${NAMES[d]} */\n${parts[d].css}`).join('\n'));
page = fill(page, '{{ICONS}}', icons);
page = fill(page, '{{SOURCES}}', sources);
page = fill(page, '{{DIRECTIONS}}', sections);
page = fill(page, '{{SCRIPT}}', script);

// Check the page as written, not the parts: the inline script must be byte for
// byte the script that was compiled above, and must still compile.
{
  const blocks = [...page.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]);
  if (blocks.length !== 1) { console.error(`page has ${blocks.length} inline scripts, expected 1`); process.exit(1); }
  if (blocks[0] !== script) { console.error('page script differs from the stitched script'); process.exit(1); }
  try { new vm.Script(blocks[0], { filename: 'page.js' }); } catch (e) { console.error('page script does not parse: ' + e.message); process.exit(1); }
  if (/\{\{[A-Z_]+\}\}/.test(page)) { console.error('page still has an unfilled {{SLOT}}'); process.exit(1); }
}
const outFile = only ? path.join(here, 'out', `${only}.html`) : withList ? path.join(here, 'out', 'board.html') : path.join(here, 'index.html');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, page);
console.log(`wrote ${path.relative(project, outFile)} (${(page.length / 1024).toFixed(0)} KB)`);
void SHELL_FONTS;
