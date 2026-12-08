// The parcel painter: one function paints the 3D land, its still and every
// aerial tile. Strip fields after the land reform: long narrow parcels in two
// or three directions, rows along each one's long side, chalk margins between.

import { hex, mix, rgba, rand } from './core.js?v=cede9893';

const TAU = Math.PI * 2;
export const CROPS = {
  spring: ['furrow', 'sprout', 'sprout', 'furrow', 'sown', 'sprout', 'vine', 'stubble'],
  summer: ['sun', 'wheat', 'vine', 'sprout', 'wheat', 'vine', 'sun', 'sprout', 'stubble'],
  autumn: ['wheat', 'stubble', 'furrow', 'bales', 'vine', 'furrow', 'wheat', 'stubble'],
  winter: ['snow', 'frost', 'snow', 'rime', 'frost', 'snow'],
};
export const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];

function cropLook(crop) {
  switch (crop) {
    case 'sun': return { base: hex('sun'), row: mix('sun', 'furrow', 0.3), step: 7, lw: 1.6 };
    case 'wheat': return { base: hex('wheat'), row: mix('wheat', 'furrow', 0.28), step: 5, lw: 1.2 };
    case 'vine': return { base: hex('vine'), row: mix('vine', 'forest', 0.55), step: 9, lw: 3.2 };
    case 'sprout': return { base: hex('sprout'), row: mix('sprout', 'vine', 0.55), step: 7, lw: 2 };
    case 'furrow': return { base: hex('furrow'), row: mix('furrow', 'forest', 0.5), step: 6, lw: 3 };
    case 'sown': return { base: mix('furrow', 'stubble', 0.22), row: hex('sprout'), step: 8, lw: 1.6, dots: true };
    case 'bales': return { base: hex('stubble'), row: mix('stubble', 'furrow', 0.22), step: 6, lw: 1.2, bales: true };
    case 'snow': return { base: hex('chalk'), row: mix('chalk', 'furrow', 0.34), step: 9, lw: 1 };
    case 'frost': return { base: mix('chalk', 'stubble', 0.55), row: mix('stubble', 'furrow', 0.4), step: 8, lw: 1 };
    case 'rime': return { base: hex('stubble'), row: mix('stubble', 'furrow', 0.45), step: 7, lw: 1.2 };
    default: return { base: hex('stubble'), row: mix('stubble', 'furrow', 0.22), step: 6, lw: 1.2 };
  }
}
// One field: its crop colour, then its rows along its long side.
function field(g, crop, x, y, w, h, grow, rnd) {
  const k = cropLook(crop);
  if (grow < 1) { g.fillStyle = hex('furrow'); g.fillRect(x, y, w, h); g.globalAlpha = grow; }
  g.fillStyle = k.base; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  const along = w >= h; const across = along ? h : w; const length = along ? w : h;
  g.strokeStyle = k.row; g.fillStyle = k.row; g.lineWidth = k.lw * (0.35 + 0.65 * grow);
  g.beginPath();
  for (let a = k.step / 2; a < across; a += k.step) {
    if (k.dots) { for (let b = k.step / 2; b < length; b += k.step * 0.8) g.rect((along ? x + b : x + a) - 1, (along ? y + a : y + b) - 1, 2, 2); }
    else if (along) { g.moveTo(x, y + a); g.lineTo(x + w, y + a); } else { g.moveTo(x + a, y); g.lineTo(x + a, y + h); }
  }
  if (k.dots) g.fill(); else g.stroke();
  if (k.bales) {
    const n = Math.max(2, Math.floor(length / 52));
    for (let i = 0; i < n; i++) {
      const b = ((i + 0.3 + rnd() * 0.4) / n) * length; const a = across * (0.3 + rnd() * 0.4);
      g.beginPath(); g.arc(along ? x + b : x + a, along ? y + a : y + b, 3.4, 0, TAU);
      g.fillStyle = hex('wheat'); g.fill(); g.lineWidth = 1; g.strokeStyle = hex('furrow'); g.stroke();
    }
  }
}
// The field road of the big land, in 0..1 of the square: shared with the 3D trees.
export const TREES = 26;
export const roadAt = (t) => [t, 0.63 - 0.2 * t + 0.035 * Math.sin(t * 5.2 + 0.8)];
export const treeAt = (i) => { const p = roadAt((i + 0.5) / TREES); return [p[0], p[1] - 0.011]; };

// o: { lw, lh logical size · seed · season · depth · strip · gap · force · grow · road · river · crowns · mark }
export function paint(g, pw, ph, o) {
  const LW = o.lw; const LH = o.lh; const rnd = rand(o.seed);
  const grow = o.grow === undefined ? 1 : o.grow;
  const winter = o.season === 'winter';
  const list = CROPS[o.season] || CROPS.summer;
  g.save();
  g.setTransform(pw / LW, 0, 0, ph / LH, 0, 0);
  g.lineCap = 'butt';
  g.fillStyle = winter ? mix('chalk', 'furrow', 0.3) : hex('chalk');
  g.fillRect(0, 0, LW, LH);
  const blocks = [];
  const split = (x, y, w, h, d) => {
    if (d === 0) { blocks.push([x, y, w, h]); return; }
    const r = 0.36 + rnd() * 0.28;
    if (w * (0.8 + rnd() * 0.4) > h) { split(x, y, w * r, h, d - 1); split(x + w * r, y, w * (1 - r), h, d - 1); } else { split(x, y, w, h * r, d - 1); split(x, y + h * r, w, h * (1 - r), d - 1); }
  };
  split(0, 0, LW, LH, o.depth);
  blocks.forEach((b, bi) => {
    const x = b[0] + o.gap; const y = b[1] + o.gap; const w = b[2] - o.gap * 2; const h = b[3] - o.gap * 2;
    const slant = bi % 3 === 1 ? (rnd() - 0.5) * 0.6 : 0;
    const vert = rnd() < (w > h ? 0.72 : 0.28);
    const ext = slant ? Math.max(w, h) * 0.45 : 0;
    const span = (vert ? w : h) + ext * 2;
    const n = Math.max(2, Math.round(span / (o.strip * (0.7 + rnd() * 0.7))));
    const wt = []; let sum = 0;
    for (let i = 0; i < n; i++) { const v = 0.6 + rnd() * 0.9; wt.push(v); sum += v; }
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (slant) { g.translate(x + w / 2, y + h / 2); g.rotate(slant); g.translate(-(x + w / 2), -(y + h / 2)); }
    let p = (vert ? x : y) - ext;
    for (let i = 0; i < n; i++) {
      const sw = (span * wt[i]) / sum;
      const crop = o.force && rnd() < 0.72 ? o.force : list[Math.floor(rnd() * list.length)];
      if (vert) field(g, crop, p, y - ext, sw - o.gap * 0.8, h + ext * 2, grow, rnd); else field(g, crop, x - ext, p, w + ext * 2, sw - o.gap * 0.8, grow, rnd);
      p += sw;
    }
    g.restore();
    if (winter) { g.strokeStyle = hex('forest'); g.lineWidth = 2.2; g.strokeRect(x, y, w, h); }
  });
  if (o.river) river(g, [[-12, 0.56 * LH], [0.22 * LW, 0.52 * LH], [0.3 * LW, 0.3 * LH], [0.44 * LW, -12]], LW * 0.02, winter);
  if (o.road) road(g, LW, LH, winter, o.crowns);
  if (o.mark) landmark(g, o.mark, LW, LH, rnd);
  g.restore();
}
// A river: a forest ribbon with a green bank, through 3n + 1 bezier points.
export function river(g, p, width, winter) {
  const trace = () => { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i + 2 < p.length; i += 3) g.bezierCurveTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i + 2][0], p[i + 2][1]); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = winter ? mix('chalk', 'stubble', 0.7) : mix('sprout', 'vine', 0.45); g.lineWidth = width * 1.7; trace(); g.stroke();
  g.strokeStyle = hex('forest'); g.lineWidth = width; trace(); g.stroke();
}
// The field road with its walnut trees: long shadows always, crowns only where no 3D tree stands.
function road(g, LW, LH, winter, crowns) {
  const trace = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const p = roadAt(i / 40); if (i) g.lineTo(p[0] * LW, p[1] * LH); else g.moveTo(p[0] * LW, p[1] * LH); } };
  g.lineCap = 'butt';
  g.strokeStyle = mix('stubble', 'furrow', 0.4); g.lineWidth = LW * 0.0085; trace(); g.stroke();
  g.strokeStyle = winter ? mix('chalk', 'stubble', 0.4) : mix('chalk', 'stubble', 0.75); g.lineWidth = LW * 0.005; trace(); g.stroke();
  const r = LW * 0.0054;
  for (let i = 0; i < TREES; i++) {
    const t = treeAt(i); const x = t[0] * LW; const y = t[1] * LH;
    g.fillStyle = rgba('forest', 0.34);
    g.beginPath(); g.ellipse(x + r * 1.7, y - r * 1.25, r * 2.3, r * 0.82, -0.64, 0, TAU); g.fill();
    if (!crowns) continue;
    g.fillStyle = winter ? mix('forest', 'furrow', 0.45) : hex('vine'); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = winter ? hex('furrow') : mix('vine', 'sprout', 0.55); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.42, 0, TAU); g.fill();
  }
}
function ring(g, x, y, r, w) {
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = hex('forest'); g.lineWidth = w + 3; g.stroke();
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.strokeStyle = hex('chalk'); g.lineWidth = w; g.stroke();
}
// A shape filled in chalk with a forest outline, the way a building reads from above.
function roofPlan(g, pts, x, y, s = 1) {
  g.beginPath(); pts.forEach((p, i) => { const px = x + p[0] * s; const py = y + p[1] * s; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath();
  g.fillStyle = hex('forest'); g.save(); g.translate(3, 3); g.fill(); g.restore();
  g.fillStyle = hex('chalk'); g.fill(); g.strokeStyle = hex('forest'); g.lineWidth = 1.6; g.stroke();
}
function crowns(g, cx, cy, rx, ry, n, rnd, r0 = 7) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU; const d = Math.sqrt(rnd());
    const x = cx + Math.cos(a) * rx * d; const y = cy + Math.sin(a) * ry * d; const r = r0 * (0.7 + rnd() * 0.6);
    g.fillStyle = rgba('forest', 0.3); g.beginPath(); g.ellipse(x + r * 0.9, y - r * 0.6, r * 1.3, r * 0.6, -0.6, 0, TAU); g.fill();
    g.fillStyle = hex('vine'); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = mix('vine', 'sprout', 0.55); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, TAU); g.fill();
  }
}
// One landmark drawn in plan on a tile about 400 × 300.
function landmark(g, kind, W, H, rnd) {
  const F = hex('forest'); const C = hex('chalk');
  g.lineJoin = 'round';
  if (kind === 'orhei') {            // the Răut wound tight round a stubble ridge, a chalk cross on top
    g.save(); g.translate(W * 0.6, H * 0.52); g.rotate(-0.42);
    g.fillStyle = hex('stubble'); g.beginPath(); g.ellipse(0, 0, W * 0.2, H * 0.13, 0, 0, TAU); g.fill();
    g.strokeStyle = mix('stubble', 'furrow', 0.4); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, W * 0.13, H * 0.07, 0, 0, TAU); g.stroke();
    g.restore();
    river(g, [[-12, H * 0.74], [W * 0.3, H * 0.8], [W * 0.8, H * 0.98], [W * 0.88, H * 0.54], [W * 0.94, H * 0.16], [W * 0.62, H * 0.1], [W * 0.42, H * 0.26], [W * 0.28, H * 0.38], [W * 0.18, H * 0.26], [W * 0.24, -12]], 11, false);
    const cx = W * 0.6; const cy = H * 0.5;
    const cross = () => { g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(cx, cy + 9); g.moveTo(cx - 6, cy - 2.5); g.lineTo(cx + 6, cy - 2.5); };
    g.lineCap = 'round'; g.strokeStyle = F; g.lineWidth = 6.5; cross(); g.stroke(); g.strokeStyle = C; g.lineWidth = 2.8; cross(); g.stroke();
  }
  if (kind === 'cricova') {          // a quarry mouth in the vines: limestone lip, soil, the dark way in
    const x = W * 0.62; const y = H * 0.56;
    const P = [[-46, -22], [30, -34], [52, 4], [22, 36], [-40, 26]];
    const poly = (s) => { g.beginPath(); P.forEach((p, i) => { if (i) g.lineTo(x + p[0] * s, y + p[1] * s); else g.moveTo(x + p[0] * s, y + p[1] * s); }); g.closePath(); };
    g.fillStyle = hex('stubble'); poly(1); g.fill(); g.strokeStyle = mix('stubble', 'furrow', 0.5); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = hex('furrow'); poly(0.66); g.fill();
    g.fillStyle = F; poly(0.36); g.fill();
    g.lineCap = 'butt'; g.setLineDash([7, 5]); g.strokeStyle = C; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-5, H * 0.92); g.quadraticCurveTo(W * 0.3, H * 0.9, x - 42, y + 22); g.stroke(); g.setLineDash([]);
  }
  if (kind === 'soroca') {           // the Nistru as a broad band, the fortress as a chalk ring with five towers
    river(g, [[W * 0.52, -12], [W * 0.6, H * 0.34], [W * 0.82, H * 0.5], [W + 12, H * 0.86]], 58, false);
    const x = W * 0.32; const y = H * 0.56;
    const towers = (r, fill) => { g.fillStyle = fill; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; g.beginPath(); g.arc(x + Math.cos(a) * 23, y + Math.sin(a) * 23, r, 0, TAU); g.fill(); } };
    g.fillStyle = F; g.beginPath(); g.arc(x, y, 26, 0, TAU); g.fill(); towers(11, F);
    g.fillStyle = C; g.beginPath(); g.arc(x, y, 23.5, 0, TAU); g.fill(); towers(8.5, C);
    g.fillStyle = hex('stubble'); g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill();
    g.strokeStyle = F; g.lineWidth = 1.5; g.stroke();
  }
  if (kind === 'route') {            // a dashed track between two chalk rings
    const a = [W * 0.24, H * 0.72]; const b = [W * 0.76, H * 0.3];
    const trace = () => { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(W * 0.34, H * 0.22, b[0], b[1]); };
    g.lineCap = 'butt'; g.strokeStyle = F; g.lineWidth = 7; trace(); g.stroke();
    g.setLineDash([9, 7]); g.strokeStyle = C; g.lineWidth = 3; trace(); g.stroke(); g.setLineDash([]);
    ring(g, a[0], a[1], 9, 4.5); ring(g, b[0], b[1], 9, 4.5);
  }
  if (kind === 'river') river(g, [[-12, H * 0.3], [W * 0.3, H * 0.2], [W * 0.5, H * 0.8], [W + 12, H * 0.62]], 16, false);
  if (kind === 'church') {           // a cross-in-square church from above, an apse to the east, a ring wall
    const x = W * 0.5; const y = H * 0.52;
    g.fillStyle = hex('stubble'); g.beginPath(); g.ellipse(x, y, W * 0.24, H * 0.28, 0, 0, TAU); g.fill();
    g.strokeStyle = mix('stubble', 'furrow', 0.5); g.lineWidth = 2; g.stroke();
    roofPlan(g, [[-30, -12], [-12, -12], [-12, -30], [12, -30], [12, -12], [30, -12], [30, 12], [12, 12], [12, 30], [-12, 30], [-12, 12], [-30, 12]], x, y);
    g.beginPath(); g.arc(x + 30, y, 12, -Math.PI / 2, Math.PI / 2); g.fillStyle = C; g.fill(); g.strokeStyle = F; g.lineWidth = 1.6; g.stroke();
    ring(g, x, y, 9, 3.2);
    crowns(g, x - W * 0.3, y + H * 0.12, W * 0.12, H * 0.2, 9, rnd);
  }
  if (kind === 'castle') {           // a square house with four corner towers and a forecourt in the vines
    const x = W * 0.54; const y = H * 0.5;
    g.fillStyle = hex('stubble'); g.fillRect(x - 70, y + 24, 140, 46);
    roofPlan(g, [[-44, -32], [44, -32], [44, 32], [-44, 32]], x, y);
    [[-44, -32], [44, -32], [44, 32], [-44, 32]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx, y + dy, 11, 0, TAU); g.fillStyle = F; g.fill(); g.beginPath(); g.arc(x + dx, y + dy, 8, 0, TAU); g.fillStyle = C; g.fill(); });
    g.strokeStyle = F; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 44, y); g.lineTo(x + 44, y); g.stroke();
  }
  if (kind === 'lake') {             // a lake held in reeds, with an island of crowns
    g.fillStyle = mix('sprout', 'vine', 0.45); g.beginPath(); g.ellipse(W * 0.52, H * 0.52, W * 0.36, H * 0.3, -0.2, 0, TAU); g.fill();
    g.fillStyle = F; g.beginPath(); g.ellipse(W * 0.52, H * 0.52, W * 0.31, H * 0.24, -0.2, 0, TAU); g.fill();
    g.strokeStyle = mix('forest', 'chalk', 0.25); g.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(W * (0.3 + i * 0.06), H * (0.44 + (i % 3) * 0.06)); g.lineTo(W * (0.34 + i * 0.06), H * (0.44 + (i % 3) * 0.06)); g.stroke(); }
    crowns(g, W * 0.6, H * 0.5, W * 0.05, H * 0.05, 5, rnd, 6);
  }
  if (kind === 'forest') crowns(g, W * 0.5, H * 0.5, W * 0.46, H * 0.44, 110, rnd, 9);
  if (kind === 'hill') {             // contour lines round a summit with a survey point
    for (let i = 6; i >= 1; i--) { g.beginPath(); g.ellipse(W * 0.5, H * 0.52, W * 0.07 * i, H * 0.065 * i, -0.3, 0, TAU); g.strokeStyle = hex('forest'); g.lineWidth = i === 6 ? 2 : 1.2; g.stroke(); }
    ring(g, W * 0.5, H * 0.52, 7, 3);
    crowns(g, W * 0.2, H * 0.28, W * 0.12, H * 0.12, 14, rnd, 7);
  }
  if (kind === 'city') {             // blocks along a grid of boulevards, a park and a round square
    g.fillStyle = hex('chalk'); g.fillRect(0, 0, W, H);
    for (let gx = -1; gx < 9; gx++) for (let gy = -1; gy < 7; gy++) {
      const x = 14 + gx * 52 + (gy % 2) * 6; const y = 12 + gy * 50;
      if (gx === 3 && gy === 2) continue;
      g.fillStyle = (gx + gy) % 5 === 0 ? hex('vine') : (gx * gy) % 3 === 0 ? hex('stubble') : mix('stubble', 'chalk', 0.5);
      g.fillRect(x, y, 40, 38); g.strokeStyle = hex('forest'); g.lineWidth = 1; g.strokeRect(x, y, 40, 38);
    }
    ring(g, 14 + 3 * 52 + 20, 12 + 2 * 50 + 19, 16, 4);
    crowns(g, 14 + 3 * 52 + 20, 12 + 2 * 50 + 19, 10, 10, 6, rnd, 5);
  }
  if (kind === 'village') {          // houses along one street, each with its garden strip behind
    const y0 = H * 0.5; g.strokeStyle = mix('stubble', 'furrow', 0.45); g.lineWidth = 9; g.beginPath(); g.moveTo(-10, y0); g.quadraticCurveTo(W * 0.5, y0 - 22, W + 10, y0 + 6); g.stroke();
    for (let i = 0; i < 9; i++) {
      const x = 16 + i * 44; const side = i % 2 ? 1 : -1; const y = y0 + side * 30 - (i > 4 ? 6 : 0);
      g.fillStyle = i % 3 ? hex('sprout') : hex('wheat'); g.fillRect(x - 6, y + side * 14, 28, side * 60);
      roofPlan(g, [[0, -9], [22, -9], [22, 9], [0, 9]], x, y);
    }
  }
  if (kind === 'gorge') {            // a stream in a limestone gorge, the fall a chalk bar across it
    g.fillStyle = hex('stubble'); g.beginPath(); g.moveTo(W * 0.3, -10); g.bezierCurveTo(W * 0.5, H * 0.3, W * 0.36, H * 0.7, W * 0.56, H + 10); g.lineTo(W * 0.78, H + 10); g.bezierCurveTo(W * 0.6, H * 0.7, W * 0.72, H * 0.3, W * 0.54, -10); g.closePath(); g.fill();
    river(g, [[W * 0.42, -12], [W * 0.56, H * 0.3], [W * 0.48, H * 0.7], [W * 0.66, H + 12]], 9, false);
    g.strokeStyle = C; g.lineWidth = 5; g.beginPath(); g.moveTo(W * 0.46, H * 0.46); g.lineTo(W * 0.6, H * 0.44); g.stroke();
    crowns(g, W * 0.16, H * 0.5, W * 0.12, H * 0.4, 18, rnd, 8); crowns(g, W * 0.86, H * 0.5, W * 0.1, H * 0.4, 14, rnd, 8);
  }
}

// Aerial tiles: <canvas data-tile="key"> inside a sized box (.aerial). Each key
// sets the seed, a forced crop and a landmark mark.
export const TILE = {
  orhei: { seed: 31, mark: 'orhei' }, cricova: { seed: 12, mark: 'cricova', force: 'vine' }, soroca: { seed: 57, mark: 'soroca' },
  route: { seed: 84, mark: 'route', force: 'vine' }, river: { seed: 23, mark: 'river' }, vines: { seed: 44, force: 'vine' },
  church: { seed: 61, mark: 'church' }, castle: { seed: 73, mark: 'castle', force: 'vine' }, lake: { seed: 19, mark: 'lake' },
  forest: { seed: 37, mark: 'forest', force: 'sprout' }, hill: { seed: 91, mark: 'hill' }, city: { seed: 3, mark: 'city' },
  village: { seed: 52, mark: 'village' }, gorge: { seed: 28, mark: 'gorge' }, land: { seed: 5 },
};
export function paintTile(cv, grow = 1, season = 'summer') {
  const k = TILE[cv.dataset.tile] || TILE.land;
  const seed = cv.dataset.seed ? +cv.dataset.seed : k.seed;
  paint(cv.getContext('2d'), cv.width, cv.height, { lw: 400, lh: (400 * cv.height) / cv.width, seed, season: cv.dataset.season || season, depth: 2, strip: 38, gap: 2.4, force: k.force, mark: k.mark, grow });
}
const tileRO = new ResizeObserver((ents) => ents.forEach((en) => {
  const cv = en.target; const r = en.contentRect;
  if (r.width < 8 || r.height < 8) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(r.width * dpr); const h = Math.round(r.height * dpr);
  if (Math.abs(w - cv.width) < 3 && Math.abs(h - cv.height) < 3) return;
  cv.width = w; cv.height = h;
  paintTile(cv, 1);
}));
// Paint every canvas[data-tile] under root now and whenever it resizes.
export function initTiles(root = document) {
  root.querySelectorAll('canvas[data-tile]').forEach((cv) => { if (!cv.dataset.tiled) { cv.dataset.tiled = '1'; tileRO.observe(cv); } });
}
export const landOpts = (season, withCrowns) => ({ lw: 1024, lh: 1024, seed: 7, season, depth: 3, strip: 58, gap: 3.4, road: true, river: true, crowns: withCrowns });
