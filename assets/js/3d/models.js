// Six Moldovan landmarks as survey models: low-poly buildings with flat chalk and
// stubble faces lit by a fixed sun baked into vertex colours, every edge a thin
// forest line. MODELS is plain data (no three.js needed to read it); buildModel()
// makes the geometry for the diorama stage and the edges for the prints.
//
//   const m = await buildModel('soroca', THREE);
//   // → { group, edges: Float32Array (xyz pairs), height, tris: Float32Array (xyz triples) }

import { hex, mix } from '../core.js?v=cede9893';

const NB = ' ';
export const MODELS = {
  soroca: { name: 'Cetatea Soroca', caption: 'Cetatea Soroca, 1543–1546', edition: '1/24', dims: [`Ø${NB}37,5${NB}m`, '5 turnuri', `ziduri groase de 3${NB}m`], dest: 'cetatea-soroca', tile: 'soroca', az: 24 },
  orhei: { name: 'Clopotnița de la Orheiul Vechi', caption: 'Orheiul Vechi, clopotnița', edition: '2/24', dims: ['Deasupra Răutului', 'clopotniță din 1890'], dest: 'orheiul-vechi', tile: 'orhei', az: -34 },
  cricova: { name: 'O galerie la Cricova', caption: 'Cricova, galerie', edition: '3/24', dims: [`120${NB}km de galerii`, `până la 80${NB}m adâncime`, `10–14${NB}°C`], dest: 'cricova', tile: 'cricova', az: 46 },
  capriana: { name: 'Mănăstirea Căpriana', caption: 'Căpriana, biserica mare', edition: '4/24', dims: ['Atestată la 1429', 'în Codri'], dest: 'capriana', tile: 'church', az: 52 },
  mimi: { name: 'Castel Mimi', caption: 'Castel Mimi, Bulboaca', edition: '5/24', dims: ['Început în 1893', 'Constantin Mimi'], dest: 'castel-mimi', tile: 'castle', az: 26 },
  lumanarea: { name: 'Lumânarea Recunoștinței', caption: 'Soroca, Lumânarea', edition: '6/24', dims: [`29,5${NB}m`, '2004'], dest: 'lumanarea-recunostintei', tile: 'land', az: 32 },
};

const TAU = Math.PI * 2;
const R2 = Math.SQRT2;
const SUN = (() => { const v = [-0.5, 0.85, 0.45]; const l = Math.hypot(v[0], v[1], v[2]); return v.map((c) => c / l); })();

// A model kit: every part is baked (flat normals, sun shade) into one coloured
// triangle list, and its feature edges (> 20°) into one line list.
function kit(T) {
  const pos = []; const col = []; const lines = [];
  const tones = new Map();
  const tone = (c) => {
    if (!tones.has(c)) tones.set(c, new T.Color(c.charAt(0) === '#' ? c : hex(c)));
    return tones.get(c);
  };
  function add(geo, c) {
    const eg = new T.EdgesGeometry(geo, 20);
    const ea = eg.attributes.position.array;
    for (let i = 0; i < ea.length; i++) lines.push(ea[i]);
    eg.dispose();
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.computeVertexNormals();
    const p = g.attributes.position; const n = g.attributes.normal; const k = tone(c);
    for (let i = 0; i < p.count; i++) {
      const d = n.getX(i) * SUN[0] + n.getY(i) * SUN[1] + n.getZ(i) * SUN[2];
      const s = 0.72 + 0.28 * (d > 0 ? d : 0);
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      col.push(k.r * s, k.g * s, k.b * s);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }
  // y is always the bottom of the part
  const box = (w, h, d, x, y, z, c, ry = 0) => {
    const g = new T.BoxGeometry(w, h, d);
    if (ry) g.rotateY(ry);
    g.translate(x, y + h / 2, z); add(g, c);
  };
  const cyl = (r, h, x, y, z, c, { seg = 24, open = false, top = r, start = 0, len = TAU, inside = false } = {}) => {
    const g = new T.CylinderGeometry(top, r, h, seg, 1, open, start, len);
    if (inside) g.scale(-1, 1, 1);
    g.translate(x, y + h / 2, z); add(g, c);
  };
  const cone = (r, h, x, y, z, c, { seg = 24, ry = 0, start = 0, len = TAU } = {}) => {
    const g = new T.ConeGeometry(r, h, seg, 1, false, start, len);
    if (ry) g.rotateY(ry);
    g.translate(x, y + h / 2, z); add(g, c);
  };
  // a four-sided roof over a square of this side, turned ry like its box
  const hip = (side, h, x, y, z, c, ry = 0) => cone(side / R2, h, x, y, z, c, { seg: 4, ry: Math.PI / 4 + ry });
  // a shape in x/y extruded len along z, centred on z = 0
  const prism = (shape, len, curveSegments = 12) => {
    const g = new T.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments });
    g.translate(0, 0, -len / 2);
    return g;
  };
  // a pitched roof: a triangular prism, ridge along x (or z)
  const gable = (len, w, h, x, y, z, c, alongX = true) => {
    const s = new T.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
    const g = prism(s, len);
    if (alongX) g.rotateY(Math.PI / 2);
    g.translate(x, y, z); add(g, c);
  };
  // an open ring wall: two open cylinders and a ring on top (vertices matched to the cylinders)
  const ringWall = (R, t, h, c, seg = 64) => {
    cyl(R, h, 0, 0, 0, c, { seg, open: true });
    cyl(R - t, h, 0, 0, 0, c, { seg, open: true, inside: true });
    const g = new T.RingGeometry(R - t, R, seg, 1, -Math.PI / 2, TAU);
    g.rotateX(-Math.PI / 2); g.translate(0, h, 0); add(g, c);
  };
  // lines with no faces: window recesses, strata, hoops
  const seg = (a, b) => lines.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  const rectZ = (x0, x1, y0, y1, z) => { seg([x0, y0, z], [x1, y0, z]); seg([x1, y0, z], [x1, y1, z]); seg([x1, y1, z], [x0, y1, z]); seg([x0, y1, z], [x0, y0, z]); };
  const rectX = (z0, z1, y0, y1, x) => { seg([x, y0, z0], [x, y0, z1]); seg([x, y0, z1], [x, y1, z1]); seg([x, y1, z1], [x, y1, z0]); seg([x, y1, z0], [x, y0, z0]); };

  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    const lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(lines, 3));
    const wire = new T.LineSegments(lg, new T.LineBasicMaterial({ color: tone('forest') }));
    const group = new T.Group();
    group.add(mesh, wire);
    let height = 0;
    for (let i = 1; i < pos.length; i += 3) if (pos[i] > height) height = pos[i];
    return { group, edges: new Float32Array(lines), tris: new Float32Array(pos), height, mesh, wire };
  }
  return { T, add, box, cyl, cone, hip, prism, gable, ringWall, seg, rectZ, rectX, finish };
}

// ── the six models (front is +z, east is +x, the plinth top is y = 0) ──────
const BUILD = {};

// Soroca: a round wall with merlons, four round towers with cone roofs and the
// square gate tower at the front, the five evenly round the ring.
BUILD.soroca = (k, W) => {
  const R = 0.95; const H = 0.55; const mid = R - 0.06;
  k.ringWall(R, 0.12, H, W);
  const at = [0, 1, 2, 3, 4].map((i) => (i * TAU) / 5);
  at.forEach((a, i) => {
    const sx = Math.sin(a); const sz = Math.cos(a);
    const x = mid * sx; const z = mid * sz;
    if (i === 0) {
      k.box(0.44, 0.85, 0.44, x, 0, z, W, a);
      k.box(0.48, 0.04, 0.48, x, 0.85, z, W, a);
      k.hip(0.5, 0.36, x, 0.89, z, 'furrow', a);
      k.box(0.17, 0.3, 0.03, x + sx * 0.225, 0, z + sz * 0.225, 'forest', a);
      k.box(0.05, 0.11, 0.03, x + sx * 0.225, 0.56, z + sz * 0.225, 'forest', a);
    } else {
      k.cyl(0.24, 0.8, x, 0, z, W);
      k.cone(0.29, 0.42, x, 0.8, z, 'furrow');
      k.box(0.04, 0.13, 0.03, x + sx * 0.24, 0.42, z + sz * 0.24, 'forest', a);
    }
  });
  const n = 60;
  for (let j = 0; j < n; j++) {
    const a = ((j + 0.5) * TAU) / n;
    if (at.some((t) => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t))) < 0.34)) continue;
    k.box(0.055, 0.07, 0.12, mid * Math.sin(a), H, mid * Math.cos(a), W, a);
  }
};

// Orheiul Vechi: a stepped limestone ridge along x, the white bell tower on its
// crest, a small church on the lower step behind it.
BUILD.orhei = (k, W) => {
  const T = k.T;
  // one step of the ridge: its section across (front +z), extruded len along x
  const tier = (f0, b0, f1, b1, y0, y1, len, dx) => {
    const s = new T.Shape();
    s.moveTo(-f0, y0); s.lineTo(-b0, y0); s.lineTo(-b1, y1); s.lineTo(-f1, y1); s.closePath();
    const g = k.prism(s, len);
    g.rotateY(Math.PI / 2); g.translate(dx, 0, 0);
    k.add(g, 'stubble');
    const ym = (y0 + y1) / 2; const zm = (f0 + f1) / 2 + 0.003;
    k.seg([dx - len / 2 + 0.02, ym, zm], [dx + len / 2 - 0.02, ym, zm]);
  };
  tier(1.0, -1.05, 0.86, -0.9, 0, 0.16, 2.3, 0);
  tier(0.7, -0.72, 0.64, -0.6, 0.16, 0.34, 1.85, 0.12);
  tier(0.42, -0.42, 0.38, -0.34, 0.34, 0.5, 1.2, -0.18);
  // the bell tower
  const x = -0.3; const z = 0.02;
  k.box(0.36, 0.42, 0.36, x, 0.5, z, W);
  k.box(0.4, 0.03, 0.4, x, 0.92, z, W);
  k.box(0.3, 0.3, 0.3, x, 0.95, z, W);
  [[0, 0.155, 0], [0.155, 0, Math.PI / 2], [0, -0.155, 0], [-0.155, 0, Math.PI / 2]].forEach(([ox, oz, r]) => k.box(0.1, 0.16, 0.02, x + ox, 1.02, z + oz, 'forest', r));
  k.box(0.11, 0.19, 0.02, x, 0.5, z + 0.185, 'forest');
  k.box(0.34, 0.025, 0.34, x, 1.25, z, W);
  k.hip(0.36, 0.28, x, 1.275, z, 'furrow');
  k.box(0.022, 0.19, 0.022, x, 1.555, z, 'furrow');
  k.box(0.11, 0.022, 0.022, x, 1.665, z, 'furrow');
  // the small church on the lower step
  const cx = 0.64; const cz = -0.2;
  k.box(0.4, 0.24, 0.28, cx, 0.34, cz, W);
  k.gable(0.44, 0.34, 0.15, cx, 0.58, cz, 'furrow');
  k.cyl(0.13, 0.22, cx + 0.2, 0.34, cz, W, { seg: 12, start: 0, len: Math.PI });
  k.cone(0.15, 0.1, cx + 0.2, 0.56, cz, 'furrow', { seg: 12, start: 0, len: Math.PI });
  k.box(0.018, 0.12, 0.018, cx - 0.19, 0.71, cz, 'furrow');
  k.box(0.07, 0.018, 0.018, cx - 0.19, 0.79, cz, 'furrow');
  k.box(0.08, 0.14, 0.02, cx - 0.1, 0.34, cz + 0.15, 'forest');
};

// Cricova: a gallery cut open in section: six vault rings receding along z,
// the right side cut away; barrels on their sides along the left wall, a rail
// line on the floor, the limestone face of the hill at the back.
BUILD.cricova = (k, W) => {
  const T = k.T;
  const ro = 0.66; const ri = 0.58; const h0 = 0.16; const cut = 0.3 * Math.PI;
  k.box(1.5, 0.04, 2.3, 0, 0, -0.05, 'stubble');
  const arch = new T.Shape();
  arch.moveTo(-ro, 0.04); arch.lineTo(-ro, h0);
  arch.absarc(0, h0, ro, Math.PI, cut, true);
  arch.lineTo(ri * Math.cos(cut), h0 + ri * Math.sin(cut));
  arch.absarc(0, h0, ri, cut, Math.PI, false);
  arch.lineTo(-ri, 0.04); arch.closePath();
  for (let i = 0; i < 6; i++) {
    const g = k.prism(arch, 0.3, 16);
    g.translate(0, 0, -0.9 + i * 0.35);
    k.add(g, W);
  }
  // the face of the hill, an arched way in and the dark beyond it
  const face = new T.Shape();
  face.moveTo(-0.85, 0); face.lineTo(0.85, 0); face.lineTo(0.85, 0.78); face.lineTo(0.5, 0.9);
  face.lineTo(0.1, 0.97); face.lineTo(-0.4, 0.92); face.lineTo(-0.85, 0.82); face.closePath();
  const door = new T.Path();
  door.moveTo(-ri, 0.05); door.lineTo(-ri, h0); door.absarc(0, h0, ri, Math.PI, 0, true); door.lineTo(ri, 0.05); door.closePath();
  face.holes.push(door);
  const fg = k.prism(face, 0.16, 16);
  fg.translate(0, 0, -1.13);
  k.add(fg, 'stubble');
  k.box(1.2, 0.76, 0.02, 0, 0.04, -1.19, 'forest');
  // barrels: short cylinders, bellied, on their sides, heads to the aisle
  const hoop = (cx, cy, cz, r, off) => {
    const N = 18;
    for (let j = 0; j < N; j++) {
      const a0 = (j / N) * TAU; const a1 = ((j + 1) / N) * TAU;
      k.seg([cx + off, cy + r * Math.cos(a0), cz + r * Math.sin(a0)], [cx + off, cy + r * Math.cos(a1), cz + r * Math.sin(a1)]);
    }
  };
  [-0.78, -0.44, -0.1, 0.24, 0.58].forEach((bz) => {
    const g = new T.CylinderGeometry(0.11, 0.11, 0.26, 18, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 1e-6) p.setXYZ(i, p.getX(i) * 1.12, 0, p.getZ(i) * 1.12);
    g.rotateZ(Math.PI / 2);
    g.translate(-0.43, 0.16, bz);
    k.add(g, 'wheat');
    k.box(0.04, 0.05, 0.18, -0.36, 0.04, bz, 'furrow');
    k.box(0.04, 0.05, 0.18, -0.5, 0.04, bz, 'furrow');
    hoop(-0.43, 0.16, bz, 0.1165, 0.075);
    hoop(-0.43, 0.16, bz, 0.1165, -0.075);
  });
  // the rail line
  for (let i = 0; i < 9; i++) k.box(0.3, 0.015, 0.05, 0.22, 0.04, -0.95 + i * 0.24, 'furrow');
  k.box(0.025, 0.03, 2.2, 0.12, 0.055, -0.05, 'furrow');
  k.box(0.025, 0.03, 2.2, 0.32, 0.055, -0.05, 'furrow');
};

// Căpriana: a cross-in-square church: the square and its two crossing arms,
// pitched roofs over the arms, the apse to the east, an octagonal drum and dome
// over the crossing, a small bell tower to the west, a low ring wall round it.
BUILD.capriana = (k, W) => {
  const sq = 0.43; const arm = 0.23; const hs = 0.52; const ha = 0.72;
  k.box(sq * 2, hs, sq * 2, 0, 0, 0, W);
  k.box(1.3, ha, arm * 2, 0, 0, 0, W);
  k.box(arm * 2, ha, 1.12, 0, 0, 0, W);
  // where the low square meets the arms
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
    k.seg([sx * arm, hs, sz * arm], [sx * arm, hs, sz * sq]);
    k.seg([sx * arm, hs, sz * arm], [sx * sq, hs, sz * arm]);
  });
  // crossing roofs and their valleys
  const rw = 0.54; const rh = 0.2;
  k.gable(1.36, rw, rh, 0, ha, 0, 'furrow', true);
  k.gable(1.18, rw, rh, 0, ha, 0, 'furrow', false);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => k.seg([sx * rw / 2, ha, sz * rw / 2], [0, ha + rh, 0]));
  // the apse, east
  k.cyl(0.2, 0.6, 0.65, 0, 0, W, { seg: 12, start: 0, len: Math.PI });
  k.cone(0.23, 0.16, 0.65, 0.6, 0, 'furrow', { seg: 12, start: 0, len: Math.PI });
  // drum, dome, cross
  k.cyl(0.22, 0.44, 0, ha, 0, W, { seg: 8 });
  k.cyl(0.245, 0.03, 0, ha + 0.44, 0, W, { seg: 8 });
  const dome = new k.T.SphereGeometry(0.235, 20, 8, 0, TAU, 0, Math.PI / 2);
  dome.translate(0, ha + 0.47, 0);
  k.add(dome, 'sun');
  const top = ha + 0.47 + 0.235;
  k.box(0.022, 0.17, 0.022, 0, top - 0.01, 0, 'furrow');
  k.box(0.1, 0.022, 0.022, 0, top + 0.09, 0, 'furrow');
  // windows in the drum, edges only, on its four facing sides
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + Math.PI / 8;
    const r = 0.22 * Math.cos(Math.PI / 8) + 0.004;
    const x = r * Math.sin(a); const z = r * Math.cos(a); const tx = Math.cos(a) * 0.035; const tz = -Math.sin(a) * 0.035;
    const y0 = ha + 0.2; const y1 = ha + 0.36;
    k.seg([x - tx, y0, z - tz], [x + tx, y0, z + tz]); k.seg([x + tx, y0, z + tz], [x + tx, y1, z + tz]);
    k.seg([x + tx, y1, z + tz], [x - tx, y1, z - tz]); k.seg([x - tx, y1, z - tz], [x - tx, y0, z - tz]);
  }
  // the bell tower, west
  const bx = -0.85;
  k.box(0.3, 0.82, 0.3, bx, 0, 0, W);
  k.box(0.34, 0.025, 0.34, bx, 0.82, 0, W);
  [[0, 0.155, 0], [0.155, 0, Math.PI / 2], [0, -0.155, 0], [-0.155, 0, Math.PI / 2]].forEach(([ox, oz, r]) => k.box(0.09, 0.15, 0.02, bx + ox, 0.58, oz, 'forest', r));
  k.hip(0.34, 0.26, bx, 0.845, 0, 'furrow');
  k.box(0.02, 0.15, 0.02, bx, 1.1, 0, 'furrow');
  k.box(0.08, 0.02, 0.02, bx, 1.19, 0, 'furrow');
  k.box(0.02, 0.22, 0.11, bx - 0.155, 0, 0, 'forest');
  // the door on the south arm and the ring wall
  k.box(0.13, 0.26, 0.02, 0, 0, 0.565, 'forest');
  k.ringWall(1.2, 0.05, 0.13, W);
};

// Castel Mimi: a long two-storey house, a pitched roof, four round corner
// towers with cone roofs, a front terrace, rows of windows drawn as edges.
BUILD.mimi = (k, W) => {
  const hx = 0.75; const hz = 0.34; const H = 0.5;
  k.box(hx * 2, H, hz * 2, 0, 0, 0, W);
  k.box(hx * 2 + 0.04, 0.03, hz * 2 + 0.04, 0, H, 0, W);
  k.gable(hx * 2 + 0.02, hz * 2 + 0.08, 0.24, 0, H + 0.03, 0, 'furrow', true);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
    k.cyl(0.17, 0.8, sx * hx, 0, sz * hz, W);
    k.cyl(0.19, 0.03, sx * hx, 0.8, sz * hz, W);
    k.cone(0.2, 0.34, sx * hx, 0.83, sz * hz, 'furrow');
    k.box(0.06, 0.1, 0.02, sx * hx + sx * 0.12, 0.56, sz * hz + sz * 0.12, 'forest', sx * sz > 0 ? Math.PI / 4 : -Math.PI / 4);
  });
  // the middle bay with its pediment and door
  k.box(0.36, 0.6, 0.1, 0, 0, hz + 0.05, W);
  k.gable(0.1, 0.42, 0.14, 0, 0.6, hz + 0.05, 'furrow', false);
  k.box(0.13, 0.22, 0.02, 0, 0.06, hz + 0.105, 'forest');
  k.rectZ(-0.045, 0.045, 0.34, 0.48, hz + 0.102);
  // the terrace and its step
  k.box(1.9, 0.06, 0.46, 0, 0, hz + 0.23, 'stubble');
  k.box(0.5, 0.03, 0.1, 0, 0, hz + 0.51, 'stubble');
  // windows: two storeys on the front, back and ends
  const rows = [[0.14, 0.26], [0.32, 0.44]];
  rows.forEach(([y0, y1]) => {
    [-0.48, -0.32, 0.32, 0.48].forEach((x) => k.rectZ(x - 0.04, x + 0.04, y0, y1, hz + 0.003));
    [-0.4, -0.2, 0, 0.2, 0.4].forEach((x) => k.rectZ(x - 0.04, x + 0.04, y0, y1, -hz - 0.003));
    [-1, 1].forEach((sx) => k.rectX(-0.04, 0.04, y0, y1, sx * (hx + 0.003)));
  });
};

// Lumânarea Recunoștinței: a tall slim candle on a stepped square base, the
// flame a stretched octahedron.
BUILD.lumanarea = (k, W) => {
  k.box(1.1, 0.12, 1.1, 0, 0, 0, 'stubble');
  k.box(0.82, 0.12, 0.82, 0, 0.12, 0, W);
  k.box(0.56, 0.12, 0.56, 0, 0.24, 0, W);
  k.cyl(0.16, 2.1, 0, 0.36, 0, W);
  k.cyl(0.185, 0.05, 0, 2.46, 0, W);
  k.box(0.012, 0.05, 0.012, 0, 2.51, 0, 'forest');
  const flame = new k.T.OctahedronGeometry(0.11);
  flame.scale(1, 2.3, 1);
  flame.rotateY(Math.PI / 4);
  flame.translate(0, 2.54 + 0.253, 0);
  k.add(flame, 'sun');
  // a plaque on the front of the upper step, edges only
  k.rectZ(-0.14, 0.14, 0.27, 0.33, 0.283);
};

export async function buildModel(key, THREE, ctx) {
  void ctx;
  const make = BUILD[key];
  if (!make) throw new Error(`no landmark model "${key}"`);
  const k = kit(THREE);
  make(k, mix('chalk', 'stubble', 0.35));
  return k.finish();
}
