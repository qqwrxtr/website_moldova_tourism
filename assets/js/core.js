// Lina's Tour · core: motion, input and palette primitives shared by every page.
// Ported from the design board runtime. No globals; import what you use.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const SVGNS = 'http://www.w3.org/2000/svg';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ROOT = document.documentElement.dataset.root || '';

// ── curves ───────────────────────────────────────────────────────────────
export function curve(fn, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(+fn(i / n).toFixed(4));
  return `linear(${pts.join(', ')})`;
}

// Damped spring from 0 to 1, sampled into linear(). Use the duration it gives.
export function spring({ stiffness = 170, damping = 16, mass = 1, velocity = 0 } = {}) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  let x;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const B = (zeta * w0 - velocity) / wd;
    x = (t) => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + B * Math.sin(wd * t));
  } else if (zeta === 1) {
    x = (t) => 1 - Math.exp(-w0 * t) * (1 + (w0 - velocity) * t);
  } else {
    const s = Math.sqrt(zeta * zeta - 1);
    const r1 = -w0 * (zeta - s); const r2 = -w0 * (zeta + s);
    const C1 = (-velocity - r2) / (r1 - r2); const C2 = 1 - C1;
    x = (t) => 1 - (C1 * Math.exp(r1 * t) + C2 * Math.exp(r2 * t));
  }
  const dt = 1 / 240;
  let last = 0;
  for (let t = 0; t < 6; t += dt) if (Math.abs(x(t) - 1) > 0.002) last = t;
  const T = Math.max(0.12, last + dt);
  const n = Math.min(120, Math.max(24, Math.round(T * 60)));
  return { easing: curve((p) => (p >= 1 ? 1 : x(p * T)), n), duration: Math.round(T * 1000), at: x, zeta, hz: w0 / (2 * Math.PI) };
}

export function decay({ amp = 1, hz = 3, zeta = 0.18, ms = 900, steps = 36, phase = 'sin' } = {}) {
  const w = 2 * Math.PI * hz;
  const wd = w * Math.sqrt(Math.max(0, 1 - zeta * zeta));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (ms / 1000);
    const env = amp * Math.exp(-zeta * w * t);
    out.push(env * (phase === 'cos' ? Math.cos(wd * t) : Math.sin(wd * t)));
  }
  out[out.length - 1] = 0;
  return out;
}

export const ease = {
  out: curve((t) => 1 - Math.pow(1 - t, 3)),
  inOut: curve((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)),
  in: curve((t) => t * t * t),
  sqrt: curve((t) => Math.sqrt(t)),
  linear: 'linear',
};

// Soil give: the parcel sinks 2 px and its hedge closes in 70 ms; release is this spring.
export const SOIL = spring({ stiffness: 420, damping: 26 });
document.documentElement.style.setProperty('--rel', SOIL.easing);
document.documentElement.style.setProperty('--rel-ms', `${SOIL.duration}ms`);

// ── animation ────────────────────────────────────────────────────────────
// element.animate that lands on its last frame in 1 ms under reduced motion.
export function anim(el, keyframes, opts = {}) {
  if (!el) return null;
  const o = typeof opts === 'number' ? { duration: opts } : { ...opts };
  if (reduced) { o.duration = 1; o.delay = 0; o.endDelay = 0; o.iterations = 1; }
  if (o.fill === undefined) o.fill = 'none';
  return el.animate(keyframes, o);
}
export function wobble(el, { fn = 'rotate', unit = 'deg', base = 0, ...d } = {}) {
  const kf = decay(d).map((v) => ({ transform: `${fn}(${(base + v).toFixed(3)}${unit})` }));
  return anim(el, kf, { duration: d.ms || 900, easing: 'linear' });
}
export const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

// A value driven over ms by requestAnimationFrame; lands at once under reduced motion.
export function tween(ms, fn, done) {
  if (reduced) { fn(1); if (done) done(); return; }
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / ms);
    fn(p);
    if (p < 1) requestAnimationFrame(step); else if (done) done();
  };
  requestAnimationFrame(step);
}

// ── input ────────────────────────────────────────────────────────────────
// One activation path per input type, so nothing fires twice: pointer -> down on
// pointerdown, up + tap on pointerup (the click that follows is swallowed);
// keyboard or assistive click -> down, then up + tap.
export function press(el, { down, up, tap } = {}) {
  if (!el) return;
  let isDown = false; let swallow = 0;
  const inside = (e) => {
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    isDown = true;
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* optional */ }
    if (down) down(e);
  });
  const finish = (e, committed) => {
    if (!isDown) return;
    isDown = false; swallow = performance.now();
    if (up) up(e, committed);
    if (committed && tap) tap(e);
  };
  el.addEventListener('pointerup', (e) => finish(e, inside(e)));
  el.addEventListener('pointercancel', (e) => finish(e, false));
  el.addEventListener('click', (e) => {
    if (performance.now() - swallow < 450) { e.preventDefault(); return; }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (el.tagName === 'A' && tap) e.preventDefault();
    if (down) down(e);
    setTimeout(() => { if (up) up(e, true); if (tap) tap(e); }, reduced ? 0 : 110);
  });
  if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
  }
}

// Press and hold: progress(p) every frame, done() at 1, cancel(p) when let go early.
export function hold(el, { ms = 1400, start, progress, done, cancel } = {}) {
  if (!el) return;
  let raf = 0; let t0 = 0; let active = false; let p = 0;
  const step = (now) => {
    p = Math.min(1, (now - t0) / (reduced ? Math.min(ms, 400) : ms));
    if (progress) progress(p);
    if (p >= 1) { active = false; if (done) done(); return; }
    raf = requestAnimationFrame(step);
  };
  const begin = () => { if (active || el.disabled) return; active = true; p = 0; t0 = performance.now(); if (start) start(); raf = requestAnimationFrame(step); };
  const end = () => { if (!active) return; active = false; cancelAnimationFrame(raf); if (cancel) cancel(p); };
  el.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; try { el.setPointerCapture(e.pointerId); } catch (_) { /* optional */ } begin(); });
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
  el.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); } });
  el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') end(); });
  el.addEventListener('click', (e) => e.preventDefault());
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Two-state control: a <button> (aria-pressed) or role="switch" (aria-checked).
export function toggle(el, onChange, initial = false) {
  if (!el) return null;
  const attr = el.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed';
  let on = initial;
  el.setAttribute(attr, String(on));
  press(el, { tap: () => { on = !on; el.setAttribute(attr, String(on)); if (onChange) onChange(on, el); } });
  return { get on() { return on; }, set(v) { on = !!v; el.setAttribute(attr, String(on)); } };
}

// One of many: nav plots, filters, seasons, radio groups. Arrow keys and roving tabindex.
export function radio(items, onSelect, initial = 0, { role = 'tab' } = {}) {
  const list = Array.from(items);
  let cur = initial;
  const sel = role === 'tab' ? 'aria-selected' : 'aria-checked';
  const paint = () => list.forEach((b, i) => { b.setAttribute('role', role); b.setAttribute(sel, String(i === cur)); b.tabIndex = i === cur ? 0 : -1; });
  const go = (i, focus) => {
    if (i === cur) return;
    const prev = cur; cur = i; paint();
    if (focus) list[i].focus();
    if (onSelect) onSelect(i, prev, list[i]);
  };
  list.forEach((b, i) => {
    press(b, { tap: () => go(i, false) });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go((cur + 1) % list.length, true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go((cur - 1 + list.length) % list.length, true); }
    });
  });
  paint();
  return { get index() { return cur; }, select: (i) => go(i, false) };
}

// ── lifecycle ────────────────────────────────────────────────────────────
// fn runs the first time el is 35% on screen (not under reduced motion).
export function onEnter(el, fn, { threshold = 0.35 } = {}) {
  if (!el) return;
  let seen = false;
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting && !seen) { seen = true; io.disconnect(); if (!reduced) fn(); }
  }), { threshold });
  io.observe(el);
}

// rAF loop that runs only while el is on screen and the tab visible. Returns stop().
export function loop(el, fn) {
  let raf = 0; let last = 0; let t = 0; let onScreen = false; let stopped = false;
  const tick = (now) => { const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; t += dt; fn(dt, t); raf = requestAnimationFrame(tick); };
  const sync = () => {
    const run = onScreen && !document.hidden && !stopped && !reduced;
    if (run && !raf) { last = 0; raf = requestAnimationFrame(tick); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const io = new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; sync(); });
  io.observe(el);
  document.addEventListener('visibilitychange', sync);
  return () => { stopped = true; sync(); io.disconnect(); };
}

// ── small helpers ────────────────────────────────────────────────────────
export function rand(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function el(tag, attrs = {}, html = '') {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (html) n.innerHTML = html;
  return n;
}
export function svg(tag, attrs = {}) {
  const n = document.createElementNS(SVGNS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  return n;
}
export const icon = (name, cls = '') => `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="${ROOT}assets/icons/sprite.svg#i-${name}"/></svg>`;
export const $ = (s, p = document) => p.querySelector(s);
export const $$ = (s, p = document) => Array.from(p.querySelectorAll(s));

// ── palette: CSS tokens for canvas and WebGL ─────────────────────────────
const tokenCache = new Map();
export function hex(name) {
  if (tokenCache.has(name)) return tokenCache.get(name);
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--c-${name}`).trim();
  if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`unknown colour token "${name}"`);
  tokenCache.set(name, v);
  return v;
}
export function rgba(name, a = 1) {
  const h = hex(name);
  return `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}, ${a})`;
}
export function mix(a, b, t) {
  const A = hex(a); const B = hex(b);
  let out = '#';
  for (let i = 1; i < 7; i += 2) out += Math.round(lerp(parseInt(A.slice(i, i + 2), 16), parseInt(B.slice(i, i + 2), 16), clamp(t, 0, 1))).toString(16).padStart(2, '0');
  return out;
}

// ── Ogor motion: passes, crops, counts ───────────────────────────────────
export const PASS = 260;   // a machine pass across a button, ms (constant speed)
export const BAND = 90;    // one band of a boustrophedon reveal, ms
// Boustrophedon: odd passes left to right, even passes right to left (registered --cl / --cr).
export const passIn = (i) => (i % 2 ? [{ '--cl': '100%' }, { '--cl': '0%' }] : [{ '--cr': '100%' }, { '--cr': '0%' }]);
export const passOut = (i) => (i % 2 ? [{ '--cl': '0%' }, { '--cl': '100%' }] : [{ '--cr': '0%' }, { '--cr': '100%' }]);

// In crop / harvested. On: a pass sows the parcel and it grows sprout → vine.
// Off: one pass cuts the vine to stubble, the return pass clears the stubble.
export function cropPass(host, on, ms) {
  const cr = host && host.querySelector(':scope > .crop, :scope > .face > .crop');
  if (!cr) return;
  const d = ms || PASS;
  if (on) {
    anim(cr, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: d, easing: 'linear', pseudoElement: '::after' });
    anim(cr, [{ backgroundColor: hex('sprout') }, { backgroundColor: hex('vine') }], { duration: 600, easing: ease.out, pseudoElement: '::after' });
  } else {
    anim(cr, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], { duration: d, easing: 'linear', pseudoElement: '::after' });
    anim(cr, [{ clipPath: 'inset(0 0 0 0)', offset: 0 }, { clipPath: 'inset(0 0 0 0)', offset: 0.5 }, { clipPath: 'inset(0 100% 0 0)', offset: 1 }], { duration: d * 2, easing: 'linear', pseudoElement: '::before' });
  }
}
// A row of selectable parcels: harvest the old one, sow the new one.
export function cropRadio(items, initial, role, onPick) {
  const list = Array.from(items);
  return radio(list, (i, prev) => { cropPass(list[prev], false); cropPass(list[i], true); if (onPick) onPick(i, prev, list[i]); }, initial, { role });
}
// Seed-drill count: one step every 30 ms, never eased, at most 26 steps.
const drillRuns = new WeakMap();
export function drill(node, from, to, fmt = (v) => String(v)) {
  if (!node) return;
  const run = (drillRuns.get(node) || 0) + 1;
  drillRuns.set(node, run);
  if (reduced || from === to) { node.textContent = fmt(to); return; }
  const steps = Math.min(Math.abs(to - from), 26);
  let i = 0;
  const tick = () => {
    if (drillRuns.get(node) !== run) return;
    i += 1;
    node.textContent = fmt(Math.round(from + ((to - from) * i) / steps));
    if (i < steps) setTimeout(tick, 30);
  };
  node.textContent = fmt(from);
  setTimeout(tick, 30);
}
// A block arrives in one machine pass (direction by index).
export function passReveal(node, i = 0, delay = 0, ms = 420) {
  return anim(node, passIn(i), { duration: ms, delay, easing: 'linear', fill: 'backwards' });
}

// ── Chișinău, now ────────────────────────────────────────────────────────
const KIV = { lat: 47.0105, lon: 28.8638, zone: 'Europe/Chisinau' };
const SEASONS = [['iarnă', 'winter'], ['primăvară', 'spring'], ['vară', 'summer'], ['toamnă', 'autumn']];
const hm = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
// Sunrise and sunset in minutes after local midnight, NOAA solar calculator (Meeus).
function sunTimes(Y, M, D, offset, lat, lon) {
  const rad = Math.PI / 180;
  const jd = Date.UTC(Y, M - 1, D, 12) / 86400000 + 2440587.5 - offset / 1440;
  const T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const Ma = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(Ma * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Ma * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * Ma * rad) * 0.000289;
  const om = 125.04 - 1934.136 * T;
  const app = L0 + C - 0.00569 - 0.00478 * Math.sin(om * rad);
  const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * rad);
  const decl = Math.asin(Math.sin(eps * rad) * Math.sin(app * rad));
  const y = Math.tan((eps / 2) * rad) ** 2;
  const eqT = (4 / rad) * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(Ma * rad) + 4 * e * y * Math.sin(Ma * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * Ma * rad));
  const ha = Math.acos(clamp(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl), -1, 1)) / rad;
  const noon = 720 - 4 * lon - eqT + offset;
  return { rise: noon - 4 * ha, set: noon + 4 * ha };
}
export function chisinau(now = new Date()) {
  let p;
  try {
    p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: KIV.zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map((x) => [x.type, x.value]));
  } catch (_) {
    p = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(), hour: now.getHours(), minute: now.getMinutes() };
  }
  const Y = +p.year; const M = +p.month; const D = +p.day; const h = (+p.hour) % 24; const m = +p.minute;
  const offset = Math.round((Date.UTC(Y, M - 1, D, h, m) - Math.floor(now.getTime() / 60000) * 60000) / 60000);
  const { rise, set } = sunTimes(Y, M, D, offset, KIV.lat, KIV.lon);
  const nowMin = h * 60 + m;
  const isDay = nowMin >= rise && nowMin < set;
  const s = SEASONS[Math.floor((M % 12) / 3)];
  return {
    time: hm(nowMin), hour: h, minute: m, day: D, month: M, year: Y,
    sunrise: hm(rise), sunset: hm(set), isDay, dayFrac: clamp((nowMin - rise) / (set - rise), 0, 1),
    sunLine: nowMin < rise ? `răsare la ${hm(rise)}` : isDay ? `apune la ${hm(set)}` : `a apus la ${hm(set)}`,
    season: s[0], seasonKey: s[1],
  };
}
// fn(info) now, and again whenever the minute in Chișinău changes.
export function clock(fn) {
  let last = '';
  const run = () => { const c = chisinau(); if (c.time !== last) { last = c.time; fn(c); } };
  run();
  setInterval(() => { if (!document.hidden) run(); }, 5000);
}
