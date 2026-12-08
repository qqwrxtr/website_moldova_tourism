// The descent: a limestone gallery seen from inside, drawn as a survey model.
// Flat chalk and stubble faces with the light baked into vertex colours (the
// entrance light falls away with depth, lamps leave pale pools), every feature
// edge a thin forest line. A ramp goes down into a vaulted gallery of half-tube
// arches: niches with racks of bottles, rows of barrels on cradles, side streets,
// the rail of the electric train, and at the end a closed niche of old bottles.
//
//   const cellar = mountCellar(host);      // host: a sized .s3 with its still
//   cellar.setProgress(0.4);               // 0 at the top of the ramp, 1 at the end
//
// The camera eases toward the scroll target with a critically damped follow.

import { stage3d } from '../stage3d.js?v=cede9893';
import { clamp, lerp, rand, reduced } from '../core.js?v=cede9893';

const HW = 2.9;                       // half the width of the gallery, m
const WALL = 2.1;                     // the walls under the vault
const R = HW;                         // the vault: a half tube resting on the walls
const Z_IN = 6;                       // the entrance, just behind the first view
const RAMP = 16;                      // the ramp runs down to z = -RAMP
const DROP = 4;                       // and goes down this far
const BAY = 4;                        // one arch to the next
const BAYS = 17;
const Z_END = Z_IN - BAY * BAYS;      // the end wall, z = -62
const STEP = 0.5;                     // slices of the sweep
const ARC = 16;                       // segments of the vault
const RIB = 0.16;                     // half the depth of an arch rib
const RIB_IN = 0.14;                  // how far a rib stands proud of the vault
const S0 = 3.2;                       // camera z at progress 0
const S1 = Z_END + 6.5;               // camera z at progress 1, before the end niche
const SMOOTH = 0.55;                  // follow time of the camera, s

const smooth = (t) => t * t * (3 - 2 * t);
const floorY = (z) => -DROP * smooth(clamp(-z / RAMP, 0, 1));
const depthOf = (z) => clamp((Z_IN - z) / (Z_IN - Z_END), 0, 1);

// what stands along each bay, [left, right]; the first six are the ramp
const SIDES = [
  ['wall', 'wall'], ['wall', 'wall'], ['wall', 'wall'], ['wall', 'wall'], ['wall', 'wall'], ['wall', 'wall'],
  ['niche', 'barrels'], ['barrels', 'niche'], ['street', 'barrels'], ['niche', 'niche'], ['barrels', 'street'],
  ['niche', 'barrels'], ['barrels', 'niche'], ['street', 'barrels'], ['niche', 'niche'], ['barrels', 'barrels'],
  ['niche', 'niche'],
];
const LAMPS = [];
for (let k = 1; k < BAYS; k++) LAMPS.push(Z_IN - (k + 0.5) * BAY);
const lampAt = (z) => {
  let v = 0;
  for (let i = 0; i < LAMPS.length; i++) { const d = z - LAMPS[i]; if (d > -3 && d < 3) v = Math.max(v, Math.exp(-(d * d) / 2.2)); }
  return v;
};

// A model kit: faces go into one coloured triangle list with the light baked in,
// edges into one line list.
function kit(T, ctx) {
  const pos = []; const col = []; const lin = [];
  const forest = ctx.color('forest');
  const tones = new Map();
  const tone = (c) => {
    if (c && c.isColor) return c;
    if (!tones.has(c)) tones.set(c, ctx.color(c));
    return tones.get(c);
  };
  const L = new T.Vector3(0.2, 0.75, 0.62).normalize();
  const tmp = new T.Color();
  // the shade of one vertex: deeper is darker (toward forest), a lamp lifts it, the face turns it
  const shade = (base, z, n, dark, glow) => {
    if (glow) { col.push(base.r, base.g, base.b); return; }
    const k = clamp(0.52 * Math.pow(depthOf(z), 0.8) - 0.16 * lampAt(z) + dark, 0, 0.92);
    const lit = 0.8 + 0.2 * Math.abs(n[0] * L.x + n[1] * L.y + n[2] * L.z);
    tmp.copy(base).lerp(forest, k).multiplyScalar(lit);
    col.push(tmp.r, tmp.g, tmp.b);
  };
  const line = (a, b) => { lin.push(a[0], a[1], a[2], b[0], b[1], b[2]); };
  const poly = (pts, closed = false) => {
    for (let i = 0; i + 1 < pts.length; i++) line(pts[i], pts[i + 1]);
    if (closed && pts.length > 2) line(pts[pts.length - 1], pts[0]);
  };
  const tri = (a, b, c, t, dark = 0, glow = false) => {
    const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2];
    const vx = c[0] - a[0]; const vy = c[1] - a[1]; const vz = c[2] - a[2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / l, ny / l, nz / l]; const base = tone(t);
    pos.push(a[0], a[1], a[2]); shade(base, a[2], n, dark, glow);
    pos.push(b[0], b[1], b[2]); shade(base, b[2], n, dark, glow);
    pos.push(c[0], c[1], c[2]); shade(base, c[2], n, dark, glow);
  };
  const quad = (a, b, c, d, t, { dark = 0, glow = false, edges = false } = {}) => {
    tri(a, b, c, t, dark, glow); tri(a, c, d, t, dark, glow);
    if (edges) poly([a, b, c, d], true);
  };
  // a three.js geometry, already placed: its faces and its feature edges
  const stamp = (geo, t, { angle = 25, edges = true, dark = 0, glow = false } = {}) => {
    if (edges) {
      const eg = new T.EdgesGeometry(geo, angle);
      const a = eg.attributes.position.array;
      for (let i = 0; i < a.length; i++) lin.push(a[i]);
      eg.dispose();
    }
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position.array;
    for (let i = 0; i + 8 < p.length; i += 9) tri([p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], [p[i + 6], p[i + 7], p[i + 8]], t, dark, glow);
    if (g !== geo) g.dispose();
    geo.dispose();
  };
  const build = () => {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(lin, 3));
    lg.computeBoundingSphere();
    const lines = new T.LineSegments(lg, new T.LineBasicMaterial({ color: forest }));
    return { mesh, lines };
  };
  return { tone, line, poly, tri, quad, stamp, build, forest };
}

// ── the gallery ──────────────────────────────────────────────────────────
// Fills the kit K and the bottle list; x across (left −), y up, z toward the entrance.
function gallery(T, K, bottles, rnd) {
  const rib = K.tone('chalk').clone().lerp(K.tone('stubble'), 0.4);
  const rail = K.tone('furrow').clone().lerp(K.forest, 0.35);
  const arcPt = (j, r, f, z) => { const a = Math.PI - (Math.PI * j) / ARC; return [r * Math.cos(a), f + WALL + r * Math.sin(a), z]; };
  const slices = (z0, z1) => { const out = []; for (let z = z0; z > z1 - 1e-6; z -= STEP) out.push(z); return out; };

  // a wall panel on side s, between z0 and z1 (z0 > z1), from y0 to y1 above a flat floor
  const panel = (s, z0, z1, y0, y1) => {
    const X = s * HW;
    K.quad([X, y0, z0], [X, y1, z0], [X, y1, z1], [X, y0, z1], 'chalk');
  };
  // a plain wall following the floor down the ramp
  const plain = (s, z0, z1) => {
    const X = s * HW; const zs = slices(z0, z1);
    for (let i = 0; i + 1 < zs.length; i++) {
      const fa = floorY(zs[i]); const fb = floorY(zs[i + 1]);
      K.quad([X, fa, zs[i]], [X, fa + WALL, zs[i]], [X, fb + WALL, zs[i + 1]], [X, fb, zs[i + 1]], 'chalk');
      K.line([X, fa, zs[i]], [X, fb, zs[i + 1]]);
    }
  };
  const barrel = (x, y, z) => {
    const body = new T.CylinderGeometry(0.48, 0.48, 1.15, 18, 1, false);
    body.rotateZ(Math.PI / 2); body.translate(x, y, z);
    K.stamp(body, 'wheat', { angle: 30 });
    [-0.36, 0.36].forEach((o) => {
      const hoop = new T.CylinderGeometry(0.5, 0.5, 0.08, 18, 1, true);
      hoop.rotateZ(Math.PI / 2); hoop.translate(x + o, y, z);
      K.stamp(hoop, 'furrow', { angle: 30 });
    });
  };
  // two tiers of barrels lying across the wall, heads to the aisle, on two cradle beams
  const barrels = (s, z0, z1) => {
    const f = floorY(z0); const zm = (z0 + z1) / 2; const cx = s * (HW - 0.12 - 0.575);
    plain(s, z0, z1);
    [-0.36, 0.36].forEach((o) => {
      const beam = new T.BoxGeometry(0.14, 0.12, 3.3);
      beam.translate(cx + o, f + 0.06, zm);
      K.stamp(beam, 'furrow');
    });
    [-1.05, 0, 1.05].forEach((dz) => barrel(cx, f + 0.6, zm + dz));
    [-0.525, 0.525].forEach((dz) => barrel(cx, f + 1.43, zm + dz));
  };
  const bottle = (x, y, z, axis, old) => {
    const c = (rnd() < 0.42 ? K.tone('vine') : K.forest).clone();
    if (old) c.lerp(K.tone('stubble'), 0.3 + rnd() * 0.12);
    c.lerp(K.forest, clamp(0.5 * Math.pow(depthOf(z), 0.8) - 0.14 * lampAt(z), 0, 0.9));
    bottles.push({ x, y, z, axis, color: c });
  };
  // a rack niche: an opening with a sill, four shelves of bottles lying with their bases to the aisle
  const niche = (s, z0, z1) => {
    const f = floorY(z0); const zm = (z0 + z1) / 2; const hw = 1.4;
    const y0 = f + 0.25; const y1 = f + 1.95; const X = s * HW; const XB = s * (HW + 0.7);
    panel(s, z0, zm + hw, f, f + WALL); panel(s, zm - hw, z1, f, f + WALL);
    panel(s, zm + hw, zm - hw, f, y0); panel(s, zm + hw, zm - hw, y1, f + WALL);
    K.line([X, f, z0], [X, f, z1]);
    K.quad([XB, y0, zm + hw], [XB, y1, zm + hw], [XB, y1, zm - hw], [XB, y0, zm - hw], 'stubble', { dark: 0.14, edges: true });
    K.quad([X, y1, zm + hw], [XB, y1, zm + hw], [XB, y1, zm - hw], [X, y1, zm - hw], 'chalk', { dark: 0.1 });
    K.quad([X, y0, zm + hw], [XB, y0, zm + hw], [XB, y0, zm - hw], [X, y0, zm - hw], 'stubble', { dark: 0.06 });
    [zm + hw, zm - hw].forEach((z) => K.quad([X, y0, z], [XB, y0, z], [XB, y1, z], [X, y1, z], 'chalk', { dark: 0.1 }));
    K.poly([[X, y0, zm + hw], [X, y1, zm + hw], [X, y1, zm - hw], [X, y0, zm - hw]], true);
    for (let g = 1; g < 4; g++) {
      const yb = y0 + g * 0.42;
      K.quad([X, yb, zm + hw], [XB, yb, zm + hw], [XB, yb, zm - hw], [X, yb, zm - hw], 'wheat', { dark: 0.08 });
      K.line([X + s * 0.02, yb, zm + hw], [X + s * 0.02, yb, zm - hw]);
    }
    for (let g = 0; g < 4; g++) {
      for (let r = 0; r < 4; r++) {
        const y = y0 + 0.07 + g * 0.42 + r * 0.095;
        for (let z = zm - hw + 0.08; z < zm + hw - 0.05; z += 0.11) bottle(s * (HW + 0.22), y, z, 'x', false);
      }
    }
  };
  // a side street: a doorway into a darker gallery that runs off to the side
  const street = (s, z0, z1) => {
    const f = floorY(z0); const zm = (z0 + z1) / 2; const hw = 1.2; const y1 = f + 1.95; const D = 4.5;
    const X = s * HW; const XD = s * (HW + D);
    panel(s, z0, zm + hw, f, f + WALL); panel(s, zm - hw, z1, f, f + WALL); panel(s, zm + hw, zm - hw, y1, f + WALL);
    K.line([X, f, z0], [X, f, zm + hw]); K.line([X, f, zm - hw], [X, f, z1]);
    for (let i = 0; i < 4; i++) {
      const xa = s * (HW + (D * i) / 4); const xb = s * (HW + (D * (i + 1)) / 4); const dark = 0.1 + 0.12 * i;
      K.quad([xa, f, zm + hw], [xb, f, zm + hw], [xb, f, zm - hw], [xa, f, zm - hw], 'stubble', { dark });
      K.quad([xa, y1, zm + hw], [xb, y1, zm + hw], [xb, y1, zm - hw], [xa, y1, zm - hw], 'chalk', { dark });
      [zm + hw, zm - hw].forEach((z) => K.quad([xa, f, z], [xb, f, z], [xb, y1, z], [xa, y1, z], 'chalk', { dark }));
    }
    K.quad([XD, f, zm + hw], [XD, y1, zm + hw], [XD, y1, zm - hw], [XD, f, zm - hw], 'chalk', { dark: 0.6 });
    K.poly([[X, f, zm + hw], [X, y1, zm + hw], [X, y1, zm - hw], [X, f, zm - hw]]);
    [[f, zm + hw], [f, zm - hw], [y1, zm + hw], [y1, zm - hw]].forEach(([y, z]) => K.line([X, y, z], [XD, y, z]));
  };
  // an arch rib: the profile of the gallery, stood proud of the vault and the walls
  const profile = (inset, f) => {
    const pts = [[-HW + inset, f]];
    for (let j = 0; j <= ARC; j++) { const p = arcPt(j, R - inset, f, 0); pts.push([p[0], p[1]]); }
    pts.push([HW - inset, f]);
    return pts;
  };
  const archRib = (zc) => {
    const f = floorY(zc); const za = zc + RIB; const zb = zc - RIB;
    const O = profile(0, f); const I = profile(RIB_IN, f);
    for (let m = 0; m + 1 < I.length; m++) {
      K.quad([I[m][0], I[m][1], za], [I[m + 1][0], I[m + 1][1], za], [I[m + 1][0], I[m + 1][1], zb], [I[m][0], I[m][1], zb], rib);
      [za, zb].forEach((z) => K.quad([O[m][0], O[m][1], z], [O[m + 1][0], O[m + 1][1], z], [I[m + 1][0], I[m + 1][1], z], [I[m][0], I[m][1], z], rib));
    }
    [za, zb].forEach((z) => { K.poly(I.map((p) => [p[0], p[1], z])); K.poly(O.map((p) => [p[0], p[1], z])); });
  };

  // the bays: vault and floor swept down the ramp and along the gallery, then each side
  for (let k = 0; k < BAYS; k++) {
    const z0 = Z_IN - k * BAY; const z1 = z0 - BAY; const zs = slices(z0, z1);
    for (let i = 0; i + 1 < zs.length; i++) {
      const za = zs[i]; const zb = zs[i + 1]; const fa = floorY(za); const fb = floorY(zb);
      for (let j = 0; j < ARC; j++) K.quad(arcPt(j, R, fa, za), arcPt(j + 1, R, fa, za), arcPt(j + 1, R, fb, zb), arcPt(j, R, fb, zb), 'chalk');
      K.quad([-HW, fa, za], [HW, fa, za], [HW, fb, zb], [-HW, fb, zb], 'stubble');
      [-1, 1].forEach((s) => K.line([s * HW, fa + WALL, za], [s * HW, fb + WALL, zb]));
    }
    SIDES[k].forEach((kind, i) => {
      const s = i ? 1 : -1;
      if (kind === 'niche') niche(s, z0, z1);
      else if (kind === 'street') street(s, z0, z1);
      else if (kind === 'barrels') barrels(s, z0, z1);
      else plain(s, z0, z1);
    });
    archRib(z0);
  }
  archRib(Z_END + RIB + 0.02);

  // lamps under the crown, on a cord; they are lit, so they keep their colour
  LAMPS.forEach((z) => {
    const f = floorY(z); const top = f + WALL + R; const y = top - 0.55;
    const box = new T.BoxGeometry(0.34, 0.14, 0.34);
    box.translate(0, y, z);
    K.stamp(box, 'sun', { glow: true });
    K.line([0, top, z], [0, y + 0.07, z]);
  });

  // the rail of the electric train on sleepers, and the handrails down the ramp
  for (let z = Z_IN - 0.3; z > Z_END + 0.6; z -= 0.75) {
    const m = (floorY(z + 0.05) - floorY(z - 0.05)) / 0.1;
    const sl = new T.BoxGeometry(1.5, 0.06, 0.22);
    sl.rotateX(-Math.atan(m)); sl.translate(0, floorY(z) + 0.03, z);
    K.stamp(sl, 'furrow');
  }
  const zs = slices(Z_IN, Z_END + 0.3);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i]; const zb = zs[i + 1]; const fa = floorY(za); const fb = floorY(zb);
    [-0.55, 0.55].forEach((x0) => {
      const a = x0 - 0.035; const b = x0 + 0.035;
      K.quad([a, fa + 0.15, za], [b, fa + 0.15, za], [b, fb + 0.15, zb], [a, fb + 0.15, zb], rail);
      [a, b].forEach((x) => {
        K.quad([x, fa + 0.06, za], [x, fa + 0.15, za], [x, fb + 0.15, zb], [x, fb + 0.06, zb], rail);
        K.line([x, fa + 0.15, za], [x, fb + 0.15, zb]);
      });
    });
    if (za > -RAMP) [-1, 1].forEach((s) => K.line([s * (HW - 0.08), fa + 0.95, za], [s * (HW - 0.08), fb + 0.95, zb]));
  }
  for (let z = Z_IN - 1; z > -RAMP; z -= 2) [-1, 1].forEach((s) => { const y = floorY(z) + 0.95; K.line([s * HW, y, z], [s * (HW - 0.08), y, z]); });

  // the end wall, and in it the closed niche of old bottles behind a grille
  const f = floorY(Z_END); const Z = Z_END; const hw = 1.3; const y0 = f + 0.3; const y1 = f + 1.9; const ZB = Z - 0.8;
  K.quad([-HW, f, Z], [-hw, f, Z], [-hw, f + WALL, Z], [-HW, f + WALL, Z], 'chalk');
  K.quad([hw, f, Z], [HW, f, Z], [HW, f + WALL, Z], [hw, f + WALL, Z], 'chalk');
  K.quad([-hw, f, Z], [hw, f, Z], [hw, y0, Z], [-hw, y0, Z], 'chalk');
  K.quad([-hw, y1, Z], [hw, y1, Z], [hw, f + WALL, Z], [-hw, f + WALL, Z], 'chalk');
  for (let j = 0; j < ARC; j++) K.tri([0, f + WALL, Z], arcPt(j, R, f, Z), arcPt(j + 1, R, f, Z), 'chalk');
  K.line([-HW, f, Z], [HW, f, Z]);
  K.poly([[-hw, y0, Z], [-hw, y1, Z], [hw, y1, Z], [hw, y0, Z]], true);
  K.quad([-hw, y0, ZB], [hw, y0, ZB], [hw, y1, ZB], [-hw, y1, ZB], 'stubble', { dark: 0.12, edges: true });
  K.quad([-hw, y1, Z], [hw, y1, Z], [hw, y1, ZB], [-hw, y1, ZB], 'chalk', { dark: 0.08 });
  K.quad([-hw, y0, Z], [hw, y0, Z], [hw, y0, ZB], [-hw, y0, ZB], 'stubble', { dark: 0.04 });
  [-hw, hw].forEach((x) => K.quad([x, y0, Z], [x, y1, Z], [x, y1, ZB], [x, y0, ZB], 'chalk', { dark: 0.08 }));
  for (let g = 0; g < 4; g++) {
    for (let r = 0; r < 4; r++) {
      const y = y0 + 0.07 + g * 0.4 + r * 0.092;
      for (let x = -hw + 0.08; x < hw - 0.05; x += 0.11) bottle(x, y, Z - 0.3, 'z', true);
    }
  }
  for (let x = -hw + 0.06; x < hw; x += 0.18) {
    const bar = new T.BoxGeometry(0.035, y1 - y0, 0.035);
    bar.translate(x, (y0 + y1) / 2, Z + 0.03);
    K.stamp(bar, 'forest', { edges: false, glow: true });
  }
  [y0 + 0.3, y1 - 0.2].forEach((y) => {
    const bar = new T.BoxGeometry(hw * 2, 0.035, 0.035);
    bar.translate(0, y, Z + 0.05);
    K.stamp(bar, 'forest', { edges: false, glow: true });
  });
}

// ── the stage ────────────────────────────────────────────────────────────
export function mountCellar(host, { progress = 0 } = {}) {
  let target = clamp(progress, 0, 1);

  const stage = stage3d(host, (ctx) => {
    const T = ctx.THREE; const cam = ctx.camera;
    ctx.scene.background = ctx.color('forest');
    const K = kit(T, ctx);
    const list = [];
    gallery(T, K, list, rand(1952));
    const { mesh, lines } = K.build();
    ctx.scene.add(mesh, lines);

    // the bottles: one instanced thin cylinder, lying across (x) in the racks, endwise (z) in the old niche
    const bottleGeo = new T.CylinderGeometry(0.04, 0.04, 0.32, 8);
    const bottles = new T.InstancedMesh(bottleGeo, new T.MeshBasicMaterial(), list.length);
    const dummy = new T.Object3D();
    list.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.rotation.set(b.axis === 'z' ? Math.PI / 2 : 0, 0, b.axis === 'x' ? Math.PI / 2 : 0);
      dummy.updateMatrix();
      bottles.setMatrixAt(i, dummy.matrix);
      bottles.setColorAt(i, b.color);
    });
    bottles.instanceMatrix.needsUpdate = true;
    if (bottles.instanceColor) bottles.instanceColor.needsUpdate = true;
    ctx.scene.add(bottles);

    // the camera walks down the ramp and along the gallery, weaving a little, and at the
    // end turns its look onto the closed niche; the pointer leans it
    let s = target; let vel = 0; let lx = 0; let ly = 0;
    const niche = new T.Vector3(0, floorY(Z_END) + 1.12, Z_END);
    const ahead = new T.Vector3(); const look = new T.Vector3();
    const follow = (dt) => {
      const w = 2 / SMOOTH; const x = w * dt;
      const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
      const ch = s - target; const tmp = (vel + w * ch) * dt;
      vel = (vel - w * tmp) * e;
      s = clamp(target + (ch + tmp) * e, 0, 1);
    };
    const frame = (dt) => {
      if (!dt || reduced) { s = target; vel = 0; } else follow(dt);
      const p = ctx.pointer; const k = Math.min(1, (dt || 1) * 3);
      lx += ((p.inside ? p.x : 0) - lx) * k;
      ly += ((p.inside ? p.y : 0) - ly) * k;
      const z = lerp(S0, S1, s); const f = floorY(z);
      const end = smooth(clamp((s - 0.8) / 0.2, 0, 1));
      const sway = 0.28 * Math.sin(s * Math.PI * 3) * (1 - end);
      cam.position.set(sway + lx * 0.25, f + 1.62 + ly * 0.12, z);
      const za = z - 8;
      ahead.set(sway * 0.4, floorY(za) + 1.45, za);
      look.copy(ahead).lerp(niche, end);
      look.x += lx * 0.9; look.y += ly * 0.5;
      cam.lookAt(look);
    };
    const resize = (w, h) => {
      const half = Math.tan((37 * Math.PI) / 180);
      cam.fov = clamp((2 * Math.atan(half / (w / h)) * 180) / Math.PI, 46, 80);
      cam.updateProjectionMatrix();
    };
    return { frame, resize };
  }, { fov: 52, near: 0.05, far: 140 });

  return {
    setProgress(p) {
      target = clamp(+p || 0, 0, 1);
      if (reduced) stage.redraw();
    },
    get progress() { return target; },
    stage,
  };
}
