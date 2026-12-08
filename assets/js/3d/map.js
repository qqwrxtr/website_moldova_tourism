// The map of the Republic of Moldova: a slab of land cut to the real border,
// its top painted with strip fields, the Prut and the Nistru laid on it as
// forest ribbons, the larger towns as chalk squares and the 24 places as
// survey poles with sunflower flags. The fallback still (drawn by the page)
// uses the same land canvas, border and rivers from here.
//
//   const map = mountMap(host, { dests, onAnchor(kind, x, y, on) });
//   map.setTheme('vin'); map.pick('cricova'); map.hover(id); map.hit(clientX, clientY);
//
// Plane coordinates: x east, z south, one unit = 30 km, longitude scaled by
// cos 47° (the projection in data/moldova.js).

import { stage3d } from '../stage3d.js?v=cede9893';
import { clamp, lerp, reduced, mix } from '../core.js?v=cede9893';
import { paint } from '../paint.js?v=cede9893';
import { OUTLINE, BOUNDS } from '../data/moldova-outline.js?v=cede9893';
import { RIVERS, TOWNS, PROJ } from '../data/moldova.js?v=cede9893';

const KM = 30;
const LAT0 = (BOUNDS.north + BOUNDS.south) / 2;
const LON0 = (BOUNDS.west + BOUNDS.east) / 2;
export const DEPTH = 0.25;
export const toXZ = (lat, lon) => [((lon - LON0) * PROJ.kx) / KM, -((lat - LAT0) * PROJ.ky) / KM];
const NW = toXZ(BOUNDS.north, BOUNDS.west);
const SE = toXZ(BOUNDS.south, BOUNDS.east);
export const BOX = { x0: NW[0], z0: NW[1], x1: SE[0], z1: SE[1] };
export const BORDER = OUTLINE.map(([lon, lat]) => toXZ(lat, lon));
const CENTRE = BORDER.reduce((c, p) => [c[0] + p[0] / BORDER.length, c[1] + p[1] / BORDER.length], [0, 0]);

// ── the border as geometry: inside test and the nearest point on it ─────────
function inside(p) {
  let on = false;
  for (let i = 0, j = BORDER.length - 1; i < BORDER.length; j = i++) {
    const a = BORDER[i]; const b = BORDER[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) on = !on;
  }
  return on;
}
function nearest(p) {
  let best = null; let bd = Infinity;
  for (let i = 0; i < BORDER.length; i++) {
    const a = BORDER[i]; const b = BORDER[(i + 1) % BORDER.length];
    const ex = b[0] - a[0]; const ez = b[1] - a[1];
    const t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / Math.max(1e-9, ex * ex + ez * ez), 0, 1);
    const q = [a[0] + ex * t, a[1] + ez * t];
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < bd) { bd = d; best = q; }
  }
  return { q: best, d: bd };
}
// A river that is the border (the Prut) or touches it is kept just inside the slab.
function keepIn(pts, margin) {
  return pts.map((p) => {
    const { q, d } = nearest(p);
    const ins = inside(p);
    if (ins && d >= margin) return p;
    let nx; let nz;
    if (d < 1e-6) { const cx = CENTRE[0] - q[0]; const cz = CENTRE[1] - q[1]; const l = Math.hypot(cx, cz) || 1; nx = cx / l; nz = cz / l; }
    else if (ins) { nx = (p[0] - q[0]) / d; nz = (p[1] - q[1]) / d; }
    else { nx = (q[0] - p[0]) / d; nz = (q[1] - p[1]) / d; }
    return [q[0] + nx * margin, q[1] + nz * margin];
  });
}
// Catmull-Rom through the surveyed points, so the ribbons bend instead of kink.
function smooth(pts, steps = 8) {
  const out = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[Math.min(n - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps; const t2 = t * t; const t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(pts[n - 1].slice());
  return out;
}
// The three rivers in plane coordinates, with their half widths.
const RIVER_HW = { nistru: 0.055, prut: 0.042, raut: 0.026 };
let riverCache = null;
export function rivers() {
  if (riverCache) return riverCache;
  riverCache = Object.keys(RIVER_HW).map((key) => {
    const hw = RIVER_HW[key];
    const pts = keepIn(smooth(RIVERS[key].map(([lat, lon]) => toXZ(lat, lon))), hw * 1.6);
    return { key, hw, pts };
  });
  return riverCache;
}

// Where each pin stands. Places a stone's throw apart (Orheiul Vechi and
// Butuceni, Soroca and its Lumânare) are set side by side, east of each other.
export function pinSpots(dests) {
  const placed = [];
  return dests.map((d) => {
    let [x, z] = toXZ(d.lat, d.lon);
    for (let k = 0; k < 4 && placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.13); k++) x += 0.14;
    placed.push([x, z]);
    return [x, z];
  });
}

// ── the land: one painting for the slab top and the still ──────────────────
export const LAND_W = 1024;
export const LAND_H = 1280;
let landCache = null;
export const landPx = (x, z) => [((x - BOX.x0) / (BOX.x1 - BOX.x0)) * LAND_W, ((z - BOX.z0) / (BOX.z1 - BOX.z0)) * LAND_H];
export function landCanvas() {
  if (landCache) return landCache;
  const cv = document.createElement('canvas');
  cv.width = LAND_W; cv.height = LAND_H;
  const g = cv.getContext('2d');
  paint(g, LAND_W, LAND_H, { lw: LAND_W, lh: LAND_H, seed: 11, season: 'summer', depth: 4, strip: 30, gap: 3 });
  const unit = LAND_W / (BOX.x1 - BOX.x0);
  const trace = (pts) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = landPx(p[0], p[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  rivers().forEach((r) => {
    trace(r.pts); g.strokeStyle = mix('sprout', 'vine', 0.45); g.lineWidth = r.hw * 2 * unit * 2; g.stroke();
    trace(r.pts); g.strokeStyle = mix('forest', 'vine', 0.15); g.lineWidth = r.hw * 2 * unit; g.stroke();
  });
  // the surveyed margin, inside the border only: a chalk rim, then a dashed forest line
  g.save();
  trace(BORDER); g.closePath(); g.clip();
  g.lineCap = 'butt'; g.setLineDash([12, 8]); g.strokeStyle = mix('furrow', 'forest', 0.4); g.lineWidth = 17; g.stroke();
  g.setLineDash([]); g.strokeStyle = mix('chalk', 'stubble', 0.2); g.lineWidth = 12; g.stroke();
  g.restore();
  landCache = { canvas: cv, unit };
  return landCache;
}

// ── the stage ───────────────────────────────────────────────────────────────
const POLE = 0.46;           // survey pole height
const FW = 0.2; const FH = 0.12; const RAKE = 0.032;   // the flag, a parcel with one raked edge
const MOVE_MS = 900;         // the camera eases to a picked pin in this long
const LOWER_S = 0.26;        // a flag goes down or up its pole in one pass
const OV = { tx: CENTRE[0], tz: CENTRE[1], el: 0.98, az: -0.14 };
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function mountMap(host, { dests = [], onAnchor = null } = {}) {
  const state = { theme: 'toate', picked: null, hover: null };
  let inner = null;
  const stage = stage3d(host, (ctx) => { inner = build(ctx, dests, onAnchor, state); return inner; }, { fov: 30, near: 0.1, far: 200 });
  const live = () => host.dataset['3d'] === 'on';
  return {
    setTheme(key) { state.theme = key; if (inner) inner.sync(false); stage.redraw(); },
    pick(id) { if (id === state.picked) return; state.picked = id; if (inner) inner.sync(true); stage.redraw(); },
    hover(id) { if (id === state.hover) return; state.hover = id; stage.redraw(); },
    hit(clientX, clientY) { return inner && live() ? inner.hit(clientX, clientY) : undefined; },
    get live() { return live(); },
  };
}

function build(ctx, dests, onAnchor, state) {
  const T = ctx.THREE; const scene = ctx.scene; const camera = ctx.camera;
  const forest = ctx.color('forest'); const sun = ctx.color('sun'); const vine = ctx.color('vine'); const stubble = ctx.color('stubble');
  const flat = (color, extra = {}) => new T.MeshBasicMaterial({ color, ...extra });
  const lift = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };

  // the slab: the border extruded, top painted, sides in furrow with the light baked in
  const shape = new T.Shape();
  BORDER.forEach(([x, z], i) => { if (i) shape.lineTo(x, -z); else shape.moveTo(x, -z); });
  const geo = new T.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position; const nor = geo.attributes.normal; const uv = geo.attributes.uv;
  const col = new Float32Array(pos.count * 3);
  const LX = -0.35; const LZ = 0.937;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
    uv.setXY(i, (x - BOX.x0) / (BOX.x1 - BOX.x0), 1 - (z - BOX.z0) / (BOX.z1 - BOX.z0));
    let nx = nor.getX(i); let nz = nor.getZ(i);
    if (nx * (x - CENTRE[0]) + nz * (z - CENTRE[1]) < 0) { nx = -nx; nz = -nz; }
    const f = (0.55 + 0.45 * Math.max(0, nx * LX + nz * LZ)) * (0.76 + 0.24 * clamp(y / DEPTH, 0, 1));
    col[i * 3] = f; col[i * 3 + 1] = f; col[i * 3 + 2] = f;
  }
  uv.needsUpdate = true;
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  // both sides drawn: the winding of a clockwise border is not ours to guess
  const top = new T.MeshBasicMaterial({ map: ctx.texture(landCanvas().canvas), side: T.DoubleSide });
  const side = new T.MeshBasicMaterial({ color: ctx.color('furrow'), vertexColors: true, side: T.DoubleSide });
  scene.add(new T.Mesh(geo, [top, side]));

  // its hedge shadow: the same border, flat, offset to the south-east
  const shadowGeo = new T.ShapeGeometry(shape);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new T.Mesh(shadowGeo, flat(forest, { side: T.DoubleSide }));
  shadow.position.set(0.16, -0.004, 0.16);
  scene.add(shadow);

  // a survey graticule under it, one line a degree
  const gl = [];
  for (let lon = 27; lon <= 30; lon++) { const a = toXZ(45.15, lon); const b = toXZ(48.8, lon); gl.push(a[0], -0.02, a[1], b[0], -0.02, b[1]); }
  for (let lat = 46; lat <= 48; lat++) { const a = toXZ(lat, 26.3); const b = toXZ(lat, 30.45); gl.push(a[0], -0.02, a[1], b[0], -0.02, b[1]); }
  const gg = new T.BufferGeometry();
  gg.setAttribute('position', new T.Float32BufferAttribute(gl, 3));
  scene.add(new T.LineSegments(gg, new T.LineBasicMaterial({ color: ctx.color('furrow'), transparent: true, opacity: 0.3 })));

  // the rivers: forest ribbons laid on the top
  const riverMat = flat(forest, { side: T.DoubleSide, ...lift });
  rivers().forEach((r) => {
    const n = r.pts.length; const p = new Float32Array(n * 6); const idx = [];
    for (let i = 0; i < n; i++) {
      const a = r.pts[Math.max(0, i - 1)]; const b = r.pts[Math.min(n - 1, i + 1)];
      const tx = b[0] - a[0]; const tz = b[1] - a[1]; const l = Math.hypot(tx, tz) || 1;
      const nx = -tz / l; const nz = tx / l; const [x, z] = r.pts[i]; const y = DEPTH + 0.004;
      p.set([x + nx * r.hw, y, z + nz * r.hw, x - nx * r.hw, y, z - nz * r.hw], i * 6);
      if (i < n - 1) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    const rg = new T.BufferGeometry();
    rg.setAttribute('position', new T.BufferAttribute(p, 3));
    rg.setIndex(idx);
    scene.add(new T.Mesh(rg, riverMat));
  });

  // the towns: chalk squares, each with its hedge shadow; Chișinău the larger
  const chalkTop = flat(ctx.color('chalk')); const chalkLit = flat(new T.Color(mix('chalk', 'stubble', 0.35))); const chalkDark = flat(new T.Color(mix('stubble', 'furrow', 0.3)));
  const townMats = [chalkLit, chalkDark, chalkTop, chalkTop, chalkLit, chalkDark];
  const townShade = flat(forest, lift);
  let capital = null;
  TOWNS.forEach((t) => {
    const [x, z] = toXZ(t.lat, t.lon); const s = t.capital ? 0.17 : 0.1;
    const box = new T.Mesh(new T.BoxGeometry(s, 0.05, s), townMats);
    box.position.set(x, DEPTH + 0.025, z);
    const sh = new T.Mesh(new T.PlaneGeometry(s, s), townShade);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(x + 0.03, DEPTH + 0.002, z + 0.03);
    scene.add(sh, box);
    if (t.capital) capital = [x, z];
  });

  // the pins: a forest survey pole on a peg, a sunflower flag with its hedge shadow
  const baseGeo = new T.CircleGeometry(0.045, 18); baseGeo.rotateX(-Math.PI / 2); baseGeo.translate(0, 0.003, 0);
  const poleGeo = new T.CylinderGeometry(0.011, 0.011, POLE, 6); poleGeo.translate(0, POLE / 2, 0);
  const cloth = new T.Shape();
  cloth.moveTo(0, 0); cloth.lineTo(FW, 0); cloth.lineTo(FW - RAKE, -FH); cloth.lineTo(0, -FH);
  const flagGeo = new T.ShapeGeometry(cloth);
  const hitGeo = new T.CylinderGeometry(0.13, 0.13, POLE + 0.12, 8); hitGeo.translate(0.07, (POLE + 0.12) / 2, 0);
  const pegMat = flat(forest, lift); const poleMat = flat(forest); const shadeMat = flat(forest, { side: T.DoubleSide });
  const hitMat = new T.MeshBasicMaterial();
  const pins = []; const hits = [];
  const spots = pinSpots(dests);
  dests.forEach((d, i) => {
    const [x, z] = spots[i];
    const root = new T.Group();
    root.position.set(x, DEPTH, z);
    root.add(new T.Mesh(baseGeo, pegMat), new T.Mesh(poleGeo, poleMat));
    const flagMat = flat(sun.clone(), { side: T.DoubleSide });
    const flag = new T.Group();
    const shade = new T.Mesh(flagGeo, shadeMat);
    shade.position.set(0.014, -0.014, -0.004);
    flag.add(shade, new T.Mesh(flagGeo, flagMat));
    flag.position.y = POLE;
    root.add(flag);
    const hit = new T.Mesh(hitGeo, hitMat);
    hit.visible = false;               // the raycaster still finds it
    hit.userData.id = d.id;
    root.add(hit);
    hits.push(hit);
    scene.add(root);
    pins.push({ d, i, root, flag, flagMat, h: 1, goal: 1 });
  });
  const pinOf = (id) => (id ? pins.find((q) => q.d.id === id) || null : null);

  // the camera: three-quarter from the south, the whole country in view
  const v = new T.Vector3(); const ndc = new T.Vector2(); const ray = new T.Raycaster();
  let fit = 20; let pinScale = 1; let W = 1; let H = 1;
  let from = null; let t0 = 0; let cur = null;
  let lx = 0; let ly = 0; let hot = null;
  const place = (s, ax = 0, ay = 0) => {
    const el = s.el + ay * 0.05; const az = s.az + ax * 0.08;
    camera.position.set(s.tx + s.dist * Math.sin(az) * Math.cos(el), 0.1 + s.dist * Math.sin(el), s.tz + s.dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(s.tx, 0.1, s.tz);
    camera.updateMatrixWorld();
  };
  const goal = () => {
    const p = pinOf(state.picked);
    if (!p) return { ...OV, dist: fit };
    return { tx: p.root.position.x, tz: p.root.position.z + 0.15, el: 0.86, az: OV.az, dist: fit * 0.46 };
  };
  // the longest the camera can stand back from: binary search on the border's projection
  const fitDist = () => {
    let lo = 3; let hi = 90;
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      place({ ...OV, dist: mid });
      let ok = true;
      for (let i = 0; i < BORDER.length && ok; i += 2) {
        for (const y of [0, DEPTH + POLE * pinScale]) {
          v.set(BORDER[i][0], y, BORDER[i][1]).project(camera);
          if (Math.abs(v.x) > 0.9 || Math.abs(v.y) > 0.86) { ok = false; break; }
        }
      }
      if (ok) hi = mid; else lo = mid;
    }
    return hi;
  };
  const resize = (w, h) => {
    W = w; H = h;
    pinScale = clamp(820 / w, 1, 2.2);
    pins.forEach((q) => q.root.scale.setScalar(pinScale));
    fit = fitDist();
    if (cur) place(cur);
  };

  // theme and pick: flag colours at once, flags up or down their poles in a pass
  const sync = (moved) => {
    pins.forEach((q) => {
      const on = state.theme === 'toate' || q.d.theme === state.theme;
      const isPicked = q.d.id === state.picked;
      q.goal = on || isPicked ? 1 : 0;
      q.flagMat.color.copy(isPicked ? vine : on ? sun : stubble);
      if (reduced) q.h = q.goal;
    });
    if (moved && cur) { from = { ...cur }; t0 = performance.now(); }
  };
  sync(false);

  const toScreen = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H]; };
  const pinTop = () => DEPTH + POLE * pinScale;

  const frame = (dt, t) => {
    // the pointer leans the camera a little
    const p = ctx.pointer; const k = Math.min(1, dt * 3);
    lx += ((p.inside ? p.x : 0) - lx) * k;
    ly += ((p.inside ? p.y : 0) - ly) * k;
    const g = goal();
    if (from) {
      const e = inOut(reduced ? 1 : clamp((performance.now() - t0) / MOVE_MS, 0, 1));
      cur = { tx: lerp(from.tx, g.tx, e), tz: lerp(from.tz, g.tz, e), el: lerp(from.el, g.el, e), az: lerp(from.az, g.az, e), dist: lerp(from.dist, g.dist, e) };
      if (e >= 1) from = null;
    } else cur = g;
    place(cur, lx, ly);

    // a pin under the pointer
    hot = null;
    if (p.inside && !p.down) {
      ndc.set(p.x, p.y);
      ray.setFromCamera(ndc, camera);
      const hs = ray.intersectObjects(hits, false);
      if (hs.length) hot = hs[0].object.userData.id;
    }
    ctx.host.classList.toggle('is-hot', !!hot);

    // flags: up or down at constant speed, a slow wave, larger when hovered or picked
    const step = dt / LOWER_S;
    pins.forEach((q) => {
      q.h += clamp(q.goal - q.h, -step, step);
      q.flag.position.y = lerp(POLE * 0.42, POLE, q.h);
      q.flag.rotation.y = Math.sin(t * 1.7 + q.i * 0.9) * 0.2;
      const big = q.d.id === hot || q.d.id === state.hover || q.d.id === state.picked;
      q.flag.scale.setScalar(big ? 1.3 : 1);
    });

    // HTML anchors: the card by the picked pin, the label by Chișinău
    if (onAnchor) {
      const pk = pinOf(state.picked);
      if (pk) { const s = toScreen(pk.root.position.x, pinTop(), pk.root.position.z); onAnchor('pick', s[0], s[1]); }
      if (capital) { const s = toScreen(capital[0], DEPTH + 0.05, capital[1]); onAnchor('town', s[0], s[1]); }
    }
  };

  // pointerup: the pin under the finger, else the nearest within 24 px of its pole
  const segDist = (px, py, a, b) => {
    const ex = b[0] - a[0]; const ey = b[1] - a[1];
    const t = clamp(((px - a[0]) * ex + (py - a[1]) * ey) / Math.max(1e-6, ex * ex + ey * ey), 0, 1);
    return Math.hypot(px - a[0] - ex * t, py - a[1] - ey * t);
  };
  const hit = (cx, cy) => {
    const r = ctx.host.getBoundingClientRect();
    const x = cx - r.left; const y = cy - r.top;
    ndc.set((x / Math.max(1, r.width)) * 2 - 1, -(y / Math.max(1, r.height)) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hs = ray.intersectObjects(hits, false);
    if (hs.length) return hs[0].object.userData.id;
    let best = null; let bd = 24;
    pins.forEach((q) => {
      const px = q.root.position.x; const pz = q.root.position.z;
      const d = segDist(x, y, toScreen(px, DEPTH, pz), toScreen(px + FW * 0.5 * pinScale, pinTop(), pz));
      if (d < bd) { bd = d; best = q.d.id; }
    });
    return best;
  };

  return { frame, resize, sync, hit };
}
