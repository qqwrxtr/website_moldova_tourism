// Shared runtime for the directions board. The stitcher wraps this file in
// function (PALETTE, THREE_URL) { ... } and passes the result to every
// direction module as `rt`. Nothing here touches window globals.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SVGNS = 'http://www.w3.org/2000/svg';
const modules = [];

// ── curves ───────────────────────────────────────────────────────────────
// Any f(t) on [0,1] sampled into a CSS linear() easing string.
function curve(fn, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(+fn(i / n).toFixed(4));
  pts[0] = +fn(0).toFixed(4);
  return `linear(${pts.join(', ')})`;
}

// Damped spring from 0 to 1. m x'' + c x' + k (x - 1) = 0, x(0) = 0, x'(0) = v0.
// Returns the analytic position function, its settle time in ms and a
// linear() easing sampled from it. Use the duration it gives, not your own.
function spring({ stiffness = 170, damping = 16, mass = 1, velocity = 0 } = {}) {
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const v0 = velocity;
  let x;
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const B = (zeta * w0 - v0) / wd;
    x = (t) => 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + B * Math.sin(wd * t));
  } else if (zeta === 1) {
    x = (t) => 1 - Math.exp(-w0 * t) * (1 + (w0 - v0) * t);
  } else {
    const s = Math.sqrt(zeta * zeta - 1);
    const r1 = -w0 * (zeta - s);
    const r2 = -w0 * (zeta + s);
    const C1 = (-v0 - r2) / (r1 - r2);
    const C2 = 1 - C1;
    x = (t) => 1 - (C1 * Math.exp(r1 * t) + C2 * Math.exp(r2 * t));
  }
  const dt = 1 / 240;
  let last = 0;
  for (let t = 0; t < 6; t += dt) if (Math.abs(x(t) - 1) > 0.002) last = t;
  const T = Math.max(0.12, last + dt);
  const n = Math.min(120, Math.max(24, Math.round(T * 60)));
  const easing = curve((p) => (p >= 1 ? 1 : x(p * T)), n);
  return { easing, duration: Math.round(T * 1000), at: x, zeta, hz: w0 / (2 * Math.PI) };
}

// Damped oscillation about 0: amp * e^(-zeta w t) * sin(wd t) (or cos when
// phase is 'cos'). Returns sampled values for keyframes.
function decay({ amp = 1, hz = 3, zeta = 0.18, ms = 900, steps = 36, phase = 'sin' } = {}) {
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

const ease = {
  out: curve((t) => 1 - Math.pow(1 - t, 3)),
  inOut: curve((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)),
  in: curve((t) => t * t * t),
  sqrt: curve((t) => Math.sqrt(t)),
  linear: 'linear',
};

// ── animation ────────────────────────────────────────────────────────────
// element.animate that respects reduced motion: under it every animation
// lands on its final frame in 1 ms with no delay.
function anim(el, keyframes, opts = {}) {
  if (!el) return null;
  const o = typeof opts === 'number' ? { duration: opts } : { ...opts };
  if (reduced) { o.duration = 1; o.delay = 0; o.endDelay = 0; o.iterations = 1; }
  if (o.fill === undefined) o.fill = 'none';
  return el.animate(keyframes, o);
}

// Oscillate one transform function on an element: prop like 'rotate' with unit 'deg'.
function wobble(el, { fn = 'rotate', unit = 'deg', base = 0, ...d } = {}) {
  const vals = decay(d);
  const kf = vals.map((v) => ({ transform: `${fn}(${(base + v).toFixed(3)}${unit})` }));
  return anim(el, kf, { duration: d.ms || 900, easing: 'linear' });
}

const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

// ── input ────────────────────────────────────────────────────────────────
// One activation path per input type, so nothing fires twice:
// pointer -> down on pointerdown, up + tap on pointerup (the click that
// follows is swallowed); keyboard / assistive click -> down, then up + tap.
function press(el, { down, up, tap } = {}) {
  let isDown = false;
  let swallow = 0;
  const inside = (e) => {
    const r = el.getBoundingClientRect();
    return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    isDown = true;
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* capture is optional */ }
    down && down(e);
  });
  const finish = (e, committed) => {
    if (!isDown) return;
    isDown = false;
    swallow = performance.now();
    up && up(e, committed);
    if (committed && tap) tap(e);
  };
  el.addEventListener('pointerup', (e) => finish(e, inside(e)));
  el.addEventListener('pointercancel', (e) => finish(e, false));
  el.addEventListener('click', (e) => {
    if (performance.now() - swallow < 450) { e.preventDefault(); return; }
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    down && down(e);
    setTimeout(() => { up && up(e, true); tap && tap(e); }, reduced ? 0 : 110);
  });
  if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
  }
}

// Press and hold. progress(p) runs every frame with p in [0,1]; done() when
// it completes; cancel(p) when let go early. Keyboard: hold Space or Enter.
function hold(el, { ms = 1400, start, progress, done, cancel } = {}) {
  let raf = 0; let t0 = 0; let active = false; let p = 0;
  const step = (now) => {
    p = Math.min(1, (now - t0) / (reduced ? Math.min(ms, 400) : ms));
    progress && progress(p);
    if (p >= 1) { active = false; done && done(); return; }
    raf = requestAnimationFrame(step);
  };
  const begin = () => {
    if (active || el.disabled) return;
    active = true; p = 0; t0 = performance.now();
    start && start();
    raf = requestAnimationFrame(step);
  };
  const end = () => {
    if (!active) return;
    active = false; cancelAnimationFrame(raf);
    cancel && cancel(p);
  };
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    try { el.setPointerCapture(e.pointerId); } catch (_) { /* optional */ }
    begin();
  });
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('lostpointercapture', end);
  el.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); begin(); }
  });
  el.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') end(); });
  el.addEventListener('click', (e) => e.preventDefault());
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Two-state control. el is a button (aria-pressed) or role=switch (aria-checked).
function toggle(el, onChange, initial = false) {
  const attr = el.getAttribute('role') === 'switch' ? 'aria-checked' : 'aria-pressed';
  let on = initial;
  el.setAttribute(attr, String(on));
  press(el, {
    tap: () => { on = !on; el.setAttribute(attr, String(on)); onChange && onChange(on, el); },
  });
  return {
    get on() { return on; },
    set(v) { on = !!v; el.setAttribute(attr, String(on)); },
  };
}

// One-of-many (tab bars, segmented controls). items: NodeList or array of
// buttons. onSelect(index, previous, el). Arrow keys move, roving tabindex.
function radio(items, onSelect, initial = 0, { role = 'tab' } = {}) {
  const list = Array.from(items);
  let cur = initial;
  const sel = role === 'tab' ? 'aria-selected' : 'aria-checked';
  const paint = () => list.forEach((b, i) => {
    b.setAttribute('role', role);
    b.setAttribute(sel, String(i === cur));
    b.tabIndex = i === cur ? 0 : -1;
  });
  const go = (i, focus) => {
    if (i === cur) return;
    const prev = cur; cur = i; paint();
    if (focus) list[i].focus();
    onSelect && onSelect(i, prev, list[i]);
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
// fn runs the first time el is 35% on screen, and again on every Replay of
// its direction. It is not run under reduced motion (the page is already
// complete at rest), except on an explicit Replay where it may run plain.
function onEnter(el, fn) {
  const section = el.closest('.dir');
  let seen = false;
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      if (en.isIntersecting && !seen) { seen = true; io.disconnect(); if (!reduced) fn({ replay: false }); }
    });
  }, { threshold: 0.35 });
  io.observe(el);
  if (section) section.addEventListener('ws:replay', () => fn({ replay: true }));
}

// rAF loop that only runs while el is on screen and the tab is visible.
// fn(dt seconds, t seconds since start). Returns stop().
function loop(el, fn) {
  let raf = 0; let last = 0; let t = 0; let onScreen = false; let stopped = false;
  const tick = (now) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; t += dt;
    fn(dt, t);
    raf = requestAnimationFrame(tick);
  };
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
function rand(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function icon(name, cls = '') {
  return `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function el(tag, attrs = {}, html = '') {
  const n = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  if (html) n.innerHTML = html;
  return n;
}

function svg(tag, attrs = {}) {
  const n = document.createElementNS(SVGNS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  return n;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Time text for the phone status bar, iOS style (9:41, no AM/PM).
function clockText(d = new Date()) {
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ── palette ──────────────────────────────────────────────────────────────
// Tokens for canvas 2D and WebGL, where CSS variables cannot reach. PALETTE
// is injected by the stitcher as { name: '#RRGGBB' }.
function hex(name) {
  const v = PALETTE[name];
  if (!v) throw new Error(`unknown colour token "${name}"`);
  return v;
}
function rgba(name, a = 1) {
  const h = hex(name);
  return `rgba(${parseInt(h.slice(1, 3), 16)}, ${parseInt(h.slice(3, 5), 16)}, ${parseInt(h.slice(5, 7), 16)}, ${a})`;
}
// Two tokens mixed in sRGB: t = 0 gives a, t = 1 gives b. Returns '#rrggbb'.
function mix(a, b, t) {
  const A = hex(a); const B = hex(b);
  let out = '#';
  for (let i = 1; i < 7; i += 2) {
    const v = Math.round(lerp(parseInt(A.slice(i, i + 2), 16), parseInt(B.slice(i, i + 2), 16), clamp(t, 0, 1)));
    out += v.toString(16).padStart(2, '0');
  }
  return out;
}

// ── Chișinău, now ────────────────────────────────────────────────────────
const KIV = { lat: 47.0105, lon: 28.8638, zone: 'Europe/Chisinau' };
const SEASONS = [['iarnă', 'winter'], ['primăvară', 'spring'], ['vară', 'summer'], ['toamnă', 'autumn']];
const hm = (min) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
// Sunrise and sunset in minutes after local midnight, by the NOAA solar
// calculator (Meeus): good to about a minute. offset = zone offset in minutes.
function sunTimes(Y, M, D, offset, lat, lon) {
  const rad = Math.PI / 180;
  const jd = Date.UTC(Y, M - 1, D, 12) / 86400000 + 2440587.5 - offset / 1440;
  const T = (jd - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const Ma = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(Ma * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Ma * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * Ma * rad) * 0.000289;
  const omega = 125.04 - 1934.136 * T;
  const app = L0 + C - 0.00569 - 0.00478 * Math.sin(omega * rad);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * rad);
  const decl = Math.asin(Math.sin(eps * rad) * Math.sin(app * rad));
  const y = Math.tan((eps / 2) * rad) ** 2;
  const eqTime = 4 / rad * (y * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(Ma * rad) + 4 * e * y * Math.sin(Ma * rad) * Math.cos(2 * L0 * rad) - 0.5 * y * y * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * Ma * rad));
  const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  const ha = Math.acos(clamp(cosH, -1, 1)) / rad;
  const noon = 720 - 4 * lon - eqTime + offset;
  return { rise: noon - 4 * ha, set: noon + 4 * ha };
}

// Wall clock, sunrise and sunset in Chișinău for the given instant.
function chisinau(now = new Date()) {
  let p;
  try {
    p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: KIV.zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
    }).formatToParts(now).map((x) => [x.type, x.value]));
  } catch (_) {
    p = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate(), hour: now.getHours(), minute: now.getMinutes() };
  }
  const Y = +p.year; const M = +p.month; const D = +p.day; const h = (+p.hour) % 24; const m = +p.minute;
  // zone offset in minutes: the wall clock read as UTC, minus the real instant
  const offset = Math.round((Date.UTC(Y, M - 1, D, h, m) - Math.floor(now.getTime() / 60000) * 60000) / 60000);
  const { rise, set } = sunTimes(Y, M, D, offset, KIV.lat, KIV.lon);
  const nowMin = h * 60 + m;
  const isDay = nowMin >= rise && nowMin < set;
  const s = SEASONS[Math.floor((M % 12) / 3)];
  return {
    time: hm(nowMin), hour: h, minute: m, day: D, month: M, year: Y,
    sunrise: hm(rise), sunset: hm(set), isDay,
    dayFrac: clamp((nowMin - rise) / (set - rise), 0, 1),
    sunLine: nowMin < rise ? `răsare la ${hm(rise)}` : isDay ? `apune la ${hm(set)}` : `a apus la ${hm(set)}`,
    season: s[0], seasonKey: s[1],
  };
}
// fn(info) now, and again whenever the Chișinău minute changes.
function clock(fn) {
  let last = '';
  const run = () => { const c = chisinau(); if (c.time !== last) { last = c.time; fn(c); } };
  run();
  setInterval(() => { if (!document.hidden) run(); }, 5000);
}

// ── three.js ─────────────────────────────────────────────────────────────
let threeLoad = null;
function three() {
  if (!threeLoad) threeLoad = import(THREE_URL);
  return threeLoad;
}

// One WebGL stage. host is a positioned box that already shows a still
// (.s3-fallback); the canvas is laid over it and faded in after the first
// good frame, so a failed load or a lost context leaves the still in place.
// setup(ctx) builds the scene and returns frame(dt, t), or { frame, resize }.
// frame(0, 0) must already draw a complete picture: under reduced motion it
// is the only frame.
function stage3d(host, setup, { fov = 35, near = 0.1, far = 200, dprMax = 2 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 's3-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const pointer = { x: 0, y: 0, inside: false, down: false, dx: 0, dy: 0 };
  let renderer = null; let scene = null; let camera = null;
  let frame = null; let onResize = null;
  let raf = 0; let last = 0; let t = 0; let w = 0; let h = 0;
  let onScreen = false; let begun = false; let dead = false; let live = false;

  const fail = (err) => {
    dead = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    host.setAttribute('data-3d', 'off');
    console.warn('[3d]', err);
  };
  const size = () => {
    const r = host.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width)); const nh = Math.max(1, Math.round(r.height));
    if (nw === w && nh === h) return false;
    w = nw; h = nh;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMax));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (onResize) onResize(w, h);
    return true;
  };
  const draw = (dt) => {
    try { if (frame) frame(dt, t); renderer.render(scene, camera); } catch (err) { fail(err); }
    pointer.dx = 0; pointer.dy = 0;
  };
  const running = () => live && onScreen && !document.hidden && !dead && !reduced && !!frame;
  const tick = (now) => {
    raf = 0;
    if (!running()) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; t += dt;
    draw(dt);
    if (running()) raf = requestAnimationFrame(tick);
  };
  const sync = () => {
    if (running()) { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } } else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const begin = async () => {
    if (begun) return;
    begun = true;
    try {
      const THREE = await three();
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(fov, 1, near, far);
      const ctx = {
        THREE, scene, camera, renderer, host, canvas, pointer, reduced, hex, rgba, mix,
        color: (name) => new THREE.Color(hex(name)),
        // a 2D canvas as a colour texture
        texture(cv, { repeat = false, nearest = false } = {}) {
          const tx = new THREE.CanvasTexture(cv);
          tx.colorSpace = THREE.SRGBColorSpace;
          if (repeat) { tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping; }
          if (nearest) { tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; } else tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          return tx;
        },
      };
      const out = await setup(ctx);
      if (dead) return;
      frame = typeof out === 'function' ? out : (out && out.frame) || null;
      onResize = (out && out.resize) || null;
      size();
      draw(0);
      if (dead) return;
      live = true;
      host.setAttribute('data-3d', 'on');
      new ResizeObserver(() => { if (!dead && size()) draw(0); }).observe(host);
      sync();
    } catch (err) { fail(err); }
  };

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail('context lost'); });
  const at = (e) => {
    const r = host.getBoundingClientRect();
    pointer.x = clamp(((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1, -1, 1);
    pointer.y = clamp(-(((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1), -1, 1);
  };
  host.addEventListener('pointerenter', (e) => { pointer.inside = true; at(e); });
  host.addEventListener('pointermove', (e) => { at(e); if (pointer.down) { pointer.dx += e.movementX || 0; pointer.dy += e.movementY || 0; } });
  host.addEventListener('pointerleave', () => { pointer.inside = false; pointer.down = false; });
  host.addEventListener('pointerdown', () => { pointer.down = true; });
  host.addEventListener('pointerup', () => { pointer.down = false; });
  host.addEventListener('pointercancel', () => { pointer.down = false; });
  new IntersectionObserver((ents) => {
    onScreen = ents[0].isIntersecting;
    if (onScreen) begin();
    sync();
  }, { rootMargin: '240px' }).observe(host);
  document.addEventListener('visibilitychange', sync);
  // redraw(): one frame now, for a still whose inputs changed
  return { redraw() { if (live && !dead && !raf) draw(0); } };
}

function module(name, fn) { modules.push({ name, fn }); }

function start() {
  modules.forEach(({ name, fn }) => {
    const root = document.querySelector(`.dir.${name}`);
    if (!root) return;
    try { fn(root, api); } catch (err) { console.error(`[${name}]`, err); }
  });
}

const api = {
  reduced, SVGNS, curve, spring, decay, ease, anim, wobble, wait,
  press, hold, toggle, radio, onEnter, loop,
  rand, icon, el, svg, clamp, lerp, clockText,
  hex, rgba, mix, chisinau, clock, three, stage3d, module, start,
};
return api;
