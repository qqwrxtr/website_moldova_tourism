// Prints: a landmark's survey model drawn as lines on a parcel-shaped sheet.
// The model's edges (and the silhouettes of its round parts) are projected with
// a fixed orthographic view, hidden lines removed against a small depth buffer,
// and written as two paths: the plinth top with its rows (.ground) and the
// building. When a print scrolls in, the lines are drawn by a pass at constant
// speed (about 900 px of line a second), rows first, then the building.
//
//   initPrints(root)   // every .print[data-print] under root, once

import { loadThree } from './stage3d.js?v=cede9893';
import { onEnter, anim, svg, reduced } from './core.js?v=cede9893';
import { MODELS, buildModel } from './3d/models.js?v=cede9893';

const VW = 400; const VH = 300;
const PADX = VW * 0.06; const PADY = VH * 0.06;
const EL = (24 * Math.PI) / 180;
const HALF = 1.3;          // the plinth top, 2.6 × 2.6 at y = 0
const SLAB = 0.2;          // the edge of the plinth drawn under it
const ROWS = 16;           // divisions across the plinth top
const RES = 2;             // depth-buffer pixels per viewBox unit
const EPS = 0.03;          // depth tolerance, world units
const SPEED = 900;         // px of line a second, on screen
const MAX_MS = 6500;       // the longest a print takes to draw
// height and top radius of each model, to frame the ground before three.js is in
const HINT = { soroca: [1.25, 1], orhei: [1.69, 0.4], cricova: [0.97, 0.85], capriana: [1.59, 0.5], mimi: [1.17, 0.9], lumanarea: [2.84, 0.2] };

// ── the view: orthographic, 24° up, azimuth per model; fitted into 400 × 300 ──
function layout(key, model) {
  const a = (MODELS[key].az * Math.PI) / 180;
  const sE = Math.sin(EL); const cE = Math.cos(EL); const sA = Math.sin(a); const cA = Math.cos(a);
  const eye = [cE * sA, sE, cE * cA];
  const right = [cA, 0, -sA];
  const up = [-sE * sA, cE, -sE * cA];
  const raw = (x, y, z) => [x * right[0] + z * right[2], -(x * up[0] + y * up[1] + z * up[2]), -(x * eye[0] + y * eye[1] + z * eye[2])];
  let x0 = Infinity; let x1 = -Infinity; let y0 = Infinity; let y1 = -Infinity;
  const fit = (x, y, z) => {
    const p = raw(x, y, z);
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
  };
  [-HALF, HALF].forEach((x) => [-HALF, HALF].forEach((z) => { fit(x, 0, z); fit(x, -SLAB, z); }));
  if (model) {
    for (const list of [model.tris, model.edges]) for (let i = 0; i < list.length; i += 3) fit(list[i], list[i + 1], list[i + 2]);
  } else {
    const [h, r] = HINT[key] || [1.5, 0.5];
    [-r, r].forEach((x) => [-r, r].forEach((z) => fit(x, h, z)));
  }
  const k = Math.min((VW - 2 * PADX) / Math.max(1e-6, x1 - x0), (VH - 2 * PADY) / Math.max(1e-6, y1 - y0));
  const ox = VW / 2 - ((x0 + x1) / 2) * k; const oy = VH / 2 - ((y0 + y1) / 2) * k;
  const P = (x, y, z) => { const p = raw(x, y, z); return [p[0] * k + ox, p[1] * k + oy, p[2]]; };
  return { P, eye };
}

// ── hidden lines: a depth buffer of the model's triangles ────────────────────
function raster(tris, P) {
  const W = VW * RES; const H = VH * RES;
  const zb = new Float32Array(W * H).fill(Infinity);
  const n = tris.length / 3;
  const q = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = P(tris[i * 3], tris[i * 3 + 1], tris[i * 3 + 2]);
    q[i * 3] = p[0] * RES; q[i * 3 + 1] = p[1] * RES; q[i * 3 + 2] = p[2];
  }
  for (let t = 0; t < q.length; t += 9) {
    const ax = q[t]; const ay = q[t + 1]; const az = q[t + 2];
    const bx = q[t + 3]; const by = q[t + 4]; const bz = q[t + 5];
    const cx = q[t + 6]; const cy = q[t + 7]; const cz = q[t + 8];
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(area) < 1e-6) continue;
    const minX = Math.max(0, Math.floor(Math.min(ax, bx, cx))); const maxX = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const minY = Math.max(0, Math.floor(Math.min(ay, by, cy))); const maxY = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = minY; y <= maxY; y++) {
      const py = y + 0.5;
      for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5;
        const w0 = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area;
        const w1 = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area;
        const w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const z = w0 * az + w1 * bz + w2 * cz;
        const i = y * W + x;
        if (z < zb[i]) zb[i] = z;
      }
    }
  }
  return zb;
}
// Is a point at depth z in front of (or on) what the buffer holds around it?
function seen(zb, X, Y, z) {
  const W = VW * RES; const H = VH * RES;
  const cx = Math.floor(X * RES); const cy = Math.floor(Y * RES);
  let m = -Infinity;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx; const y = cy + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) return true;
      const v = zb[y * W + x];
      if (v > m) m = v;
    }
  }
  return z <= m + EPS;
}
// The visible runs of a projected segment A → B, pushed as [x1, y1, x2, y2].
function runs(zb, A, B, out) {
  const dx = B[0] - A[0]; const dy = B[1] - A[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return;
  if (!zb) { out.push([A[0], A[1], B[0], B[1]]); return; }
  const n = Math.max(2, Math.ceil(len * RES));
  let from = -1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const vis = seen(zb, A[0] + dx * t, A[1] + dy * t, A[2] + (B[2] - A[2]) * t);
    if (vis && from < 0) from = t;
    if (from >= 0 && (!vis || i === n)) {
      const to = vis ? t : (i - 1) / n;
      if ((to - from) * len > 0.8) out.push([A[0] + dx * from, A[1] + dy * from, A[0] + dx * to, A[1] + dy * to]);
      from = -1;
    }
  }
}

// ── the lines: feature edges, plus the silhouettes of round parts for this view ──
const qk = (a, i) => `${Math.round(a[i] * 1e4)},${Math.round(a[i + 1] * 1e4)},${Math.round(a[i + 2] * 1e4)}`;
function silhouettes(tris, eye, out) {
  const map = new Map();
  for (let i = 0; i < tris.length; i += 9) {
    const ux = tris[i + 3] - tris[i]; const uy = tris[i + 4] - tris[i + 1]; const uz = tris[i + 5] - tris[i + 2];
    const vx = tris[i + 6] - tris[i]; const vy = tris[i + 7] - tris[i + 1]; const vz = tris[i + 8] - tris[i + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-10) continue;
    const f = (nx * eye[0] + ny * eye[1] + nz * eye[2]) / l;
    const ks = [qk(tris, i), qk(tris, i + 3), qk(tris, i + 6)];
    for (let j = 0; j < 3; j++) {
      const a = ks[j]; const b = ks[(j + 1) % 3];
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      let rec = map.get(key);
      if (!rec) { rec = { a: i + j * 3, b: i + ((j + 1) % 3) * 3, front: false, back: false }; map.set(key, rec); }
      if (f > 1e-4) rec.front = true; else if (f < -1e-4) rec.back = true;
    }
  }
  map.forEach((r) => {
    if (r.front && r.back) out.push(tris[r.a], tris[r.a + 1], tris[r.a + 2], tris[r.b], tris[r.b + 1], tris[r.b + 2]);
  });
}
// one list of xyz pairs, each segment once
function unique(list) {
  const seenKeys = new Set(); const out = [];
  for (let i = 0; i + 5 < list.length; i += 6) {
    const a = qk(list, i); const b = qk(list, i + 3);
    if (a === b) continue;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    out.push(list.slice(i, i + 6));
  }
  return out;
}

// ── 2D: round, chain end to end, write ───────────────────────────────────────
const r1 = (v) => Math.round(v * 10) / 10;
function chain(segs) {
  const at = new Map();
  const key = (x, y) => `${x},${y}`;
  const put = (k, i) => { const l = at.get(k); if (l) l.push(i); else at.set(k, [i]); };
  const s = segs.map((g) => [r1(g[0]), r1(g[1]), r1(g[2]), r1(g[3])]).filter((g) => g[0] !== g[2] || g[1] !== g[3]);
  s.forEach((g, i) => { put(key(g[0], g[1]), i); put(key(g[2], g[3]), i); });
  const used = new Uint8Array(s.length); const out = [];
  for (let i = 0; i < s.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const pts = [[s[i][0], s[i][1]], [s[i][2], s[i][3]]];
    for (let grow = true; grow;) {
      grow = false;
      const last = pts[pts.length - 1];
      for (const j of at.get(key(last[0], last[1])) || []) {
        if (used[j]) continue;
        used[j] = 1;
        const g = s[j];
        pts.push(g[0] === last[0] && g[1] === last[1] ? [g[2], g[3]] : [g[0], g[1]]);
        grow = true;
        break;
      }
    }
    out.push(pts);
  }
  return out;
}
const chainD = (pts) => `M${pts.map((p) => `${p[0]} ${p[1]}`).join('L')}`;
const pathD = (chains) => chains.map(chainD).join('');
const chainLen = (pts) => { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; };

// ── a plan: the ground chains (outline, edge, rows) and the building chains ──
function planFor(key, model) {
  const { P, eye } = layout(key, model);
  const zb = model ? raster(model.tris, P) : null;
  const seg3 = (a, b, out) => runs(zb, P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), out);
  // the plinth top, its visible edge faces, its rows along the long side
  const H = HALF; const c = [[-H, -H], [H, -H], [H, H], [-H, H]];
  const rim = [];
  for (let i = 0; i < 4; i++) { const a = c[i]; const b = c[(i + 1) % 4]; seg3([a[0], 0, a[1]], [b[0], 0, b[1]], rim); }
  const sides = [[eye[2] < 0, 0, 1], [eye[0] > 0, 1, 2], [eye[2] > 0, 2, 3], [eye[0] < 0, 3, 0]];
  const posts = new Set();
  sides.forEach(([vis, i, j]) => {
    if (!vis) return;
    const a = c[i]; const b = c[j];
    seg3([a[0], -SLAB, a[1]], [b[0], -SLAB, b[1]], rim);
    [a, b].forEach((p) => { const k = `${p[0]},${p[1]}`; if (!posts.has(k)) { posts.add(k); seg3([p[0], 0, p[1]], [p[0], -SLAB, p[1]], rim); } });
  });
  const ground = chain(rim);
  const px = P(H, 0, 0); const po = P(0, 0, 0); const pz = P(0, 0, H);
  const alongX = Math.hypot(px[0] - po[0], px[1] - po[1]) >= Math.hypot(pz[0] - po[0], pz[1] - po[1]);
  for (let i = 1; i < ROWS; i++) {
    const v = -H + (2 * H * i) / ROWS;
    let a = alongX ? [-H, 0, v] : [v, 0, -H]; let b = alongX ? [H, 0, v] : [v, 0, H];
    const pa = P(a[0], a[1], a[2]); const pb = P(b[0], b[1], b[2]);
    if ((i % 2 === 1) === (pa[0] > pb[0])) { const t = a; a = b; b = t; }
    const row = [];
    seg3(a, b, row);
    row.forEach((g) => ground.push(...chain([g])));
  }
  if (!model) return { ground, art: [] };
  // the building: feature edges and silhouettes, each once, hidden lines removed
  const all = Array.from(model.edges);
  silhouettes(model.tris, eye, all);
  const flat = [];
  unique(all).forEach((s) => seg3([s[0], s[1], s[2]], [s[3], s[4], s[5]], flat));
  const art = chain(flat);
  const minX = (pts) => pts.reduce((m, p) => Math.min(m, p[0]), Infinity);
  art.sort((p, q) => minX(p) - minX(q));
  return { ground, art };
}

// three.js and the plans, one model at a time so the page never stalls for long
let queue = Promise.resolve();
const plans = new Map();
function plan(key) {
  if (!plans.has(key)) {
    const job = queue.then(() => new Promise((r) => { setTimeout(r, 0); }))
      .then(() => loadThree())
      .then((THREE) => buildModel(key, THREE))
      .then((model) => planFor(key, model));
    queue = job.catch(() => null);
    plans.set(key, job);
  }
  return plans.get(key);
}

// ── on the sheet ─────────────────────────────────────────────────────────────
function draw(art, p) {
  const nodes = [svg('path', { class: 'ground', d: pathD(p.ground) })];
  if (p.art.length) nodes.push(svg('path', { d: pathD(p.art) }));
  art.replaceChildren(...nodes);
}

// The pass: each chain drawn in turn by its dash, rows first, then the building
// from left to right. The finished paths wait hidden underneath and come back
// when the last line is down.
function play(art, p) {
  if (reduced) return;
  const finals = Array.from(art.children);
  const box = art.getBoundingClientRect();
  const s = Math.min(box.width / VW, box.height / VH);
  if (!(s > 0)) return;
  const items = [...p.ground.map((c) => [c, true]), ...p.art.map((c) => [c, false])];
  const total = items.reduce((sum, [c]) => sum + chainLen(c), 0) * s;
  if (total < 1) return;
  const rate = Math.min(1, MAX_MS / ((total / SPEED) * 1000));
  const layer = svg('g', { 'aria-hidden': 'true' });
  let at = 0;
  items.forEach(([c, ground]) => {
    const len = chainLen(c);
    if (len < 0.3) return;
    const path = svg('path', { d: chainD(c) });
    if (ground) path.setAttribute('class', 'ground');
    const dash = len + 1;
    path.style.vectorEffect = 'none';
    path.style.strokeWidth = String((ground ? 1 : 1.4) / s);
    path.style.strokeDasharray = `${dash} ${dash}`;
    layer.appendChild(path);
    const ms = ((len * s) / SPEED) * 1000 * rate;
    anim(path, [{ strokeDashoffset: String(dash) }, { strokeDashoffset: '0' }], { duration: Math.max(1, ms), delay: at, easing: 'linear', fill: 'backwards' });
    at += ms;
  });
  finals.forEach((n) => { n.style.visibility = 'hidden'; });
  art.appendChild(layer);
  setTimeout(() => {
    finals.forEach((n) => { n.style.visibility = ''; });
    layer.remove();
  }, at + 80);
}

function initPrint(fig) {
  if (fig.dataset.printed) return;
  fig.dataset.printed = '1';
  const key = fig.dataset.print;
  if (!MODELS[key]) return;
  let art = fig.querySelector('.print-art');
  if (!art) {
    art = svg('svg', { class: 'print-art', 'aria-hidden': 'true' });
    (fig.querySelector('.print-sheet') || fig).appendChild(art);
  }
  art.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  // the ground at once (framed by a hint), the full plan when three.js is in
  let current = planFor(key, null);
  let ready = false; let entered = false; let played = false;
  const go = () => { if (ready && entered && !played) { played = true; play(art, current); } };
  draw(art, current);
  plan(key).then((p) => { current = p; draw(art, p); }, (err) => { console.warn('[prints]', err); })
    .then(() => { ready = true; go(); });
  onEnter(fig, () => { entered = true; go(); });
}

export function initPrints(root = document) {
  root.querySelectorAll('.print[data-print]').forEach(initPrint);
}
