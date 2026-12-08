// Dioramas: the survey models on a plinth of land, on a turntable that turns
// once in 40 s; drag sideways to spin it (with inertia). Every 9 s (auto) or on
// show(key) the next model arrives by a machine pass: a clipping plane sweeps
// across at constant speed, cutting the old model away on one side while the
// new one stands behind the same line; the direction alternates (boustrophedon).
//
//   const d = mountDioramas(host, { keys: ['soroca', 'orhei'], start: 0, auto: true });
//   host.addEventListener('model', (e) => e.detail.key);
//   d.show('cricova');

import { stage3d } from '../stage3d.js?v=cede9893';
import { reduced, clamp } from '../core.js?v=cede9893';
import { paint, river, TILE } from '../paint.js?v=cede9893';
import { MODELS, buildModel } from './models.js?v=cede9893';

const TAU = Math.PI * 2;
const HALF = 1.3;            // the plinth is 2.6 × 2.6, its top at y = 0
const SOIL = 0.5;            // depth of the soil section under it
const REACH = 1.95;          // the pass runs from -REACH to +REACH across x
const PASS_MS = 900;
const AUTO_S = 9;
const TURN_S = 40;
const EL = (22 * Math.PI) / 180;
const FOV = 30;
const SUN = (() => { const v = [-0.5, 0.85, 0.45]; const l = Math.hypot(v[0], v[1], v[2]); return v.map((c) => c / l); })();

// The plinth top: an aerial tile from the parcel painter. Soroca's own tile draws
// the fortress in plan; under the model only its river is wanted, so the Nistru
// runs along the back corner instead.
function paintTop(cv, key) {
  const tile = MODELS[key].tile;
  const t = TILE[tile] || TILE.land;
  const g = cv.getContext('2d');
  const own = tile === 'soroca';
  paint(g, cv.width, cv.height, { lw: 400, lh: 400, seed: t.seed, season: 'summer', depth: 2, strip: 38, gap: 2.4, force: t.force, mark: own ? undefined : t.mark, grow: 1 });
  if (own) {
    g.save();
    g.setTransform(cv.width / 400, 0, 0, cv.height / 400, 0, 0);
    river(g, [[296, -12], [330, 70], [368, 102], [412, 150]], 40, false);
    g.restore();
  }
}

export function mountDioramas(host, { keys = Object.keys(MODELS), start = 0, auto = true } = {}) {
  const list = (Array.isArray(keys) ? keys : []).filter((k) => MODELS[k]);
  if (!list.length) list.push(...Object.keys(MODELS));
  let key = list[clamp(Math.round(start) || 0, 0, list.length - 1)];
  let scene3d = null;        // set once the stage is built: { goTo(key) }
  let autoT = 0;
  let turn = (-MODELS[key].az * Math.PI) / 180;
  let spin = 0;
  let drag = null;

  host.classList.add('s3-grab');

  const stage = stage3d(host, async (ctx) => {
    const T = ctx.THREE; const cam = ctx.camera;
    const table = new T.Group();
    ctx.scene.add(table);

    // flat faces lit by the fixed sun, baked into vertex colours (as the models)
    const bake = (geo, name) => {
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (g !== geo) geo.dispose();
      g.computeVertexNormals();
      const n = g.attributes.normal; const c = ctx.color(name); const out = [];
      for (let i = 0; i < n.count; i++) {
        const d = n.getX(i) * SUN[0] + n.getY(i) * SUN[1] + n.getZ(i) * SUN[2];
        const s = 0.72 + 0.28 * (d > 0 ? d : 0);
        out.push(c.r * s, c.g * s, c.b * s);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(out, 3));
      return g;
    };
    const solid = new T.MeshBasicMaterial({ vertexColors: true });

    // the soil section: forest topsoil line, furrow, a stubble stratum, furrow
    const layers = [['forest', 0.006, 0.04], ['furrow', 0.04, 0.2], ['stubble', 0.2, 0.27], ['furrow', 0.27, SOIL]];
    layers.forEach(([name, y0, y1]) => {
      const geo = new T.BoxGeometry(HALF * 2, y1 - y0, HALF * 2);
      geo.translate(0, -(y0 + y1) / 2, 0);
      table.add(new T.Mesh(bake(geo, name), solid));
    });
    const slab = new T.BoxGeometry(HALF * 2, SOIL, HALF * 2);
    slab.translate(0, -SOIL / 2, 0);
    const ink = new T.LineBasicMaterial({ color: ctx.color('forest') });
    table.add(new T.LineSegments(new T.EdgesGeometry(slab, 20), ink));
    slab.dispose();

    // two plinth tops, the old and the new, each cut by its own plane
    const tops = [0, 1].map(() => {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
      const tex = ctx.texture(cv);
      const plane = new T.Plane(new T.Vector3(1, 0, 0), 1e4);
      const geo = new T.PlaneGeometry(HALF * 2, HALF * 2);
      geo.rotateX(-Math.PI / 2);
      const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, clippingPlanes: [plane], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      mesh.visible = false;
      table.add(mesh);
      return { cv, tex, plane, mesh, key: '' };
    });
    const dress = (top, k) => {
      if (top.key !== k) { paintTop(top.cv, k); top.tex.needsUpdate = true; top.key = k; }
      top.mesh.visible = true;
    };

    // the models, built once each, kept hidden on the table until they are shown
    const built = new Map();
    const get = (k) => {
      if (!built.has(k)) {
        built.set(k, buildModel(k, T, ctx).then((m) => {
          const plane = new T.Plane(new T.Vector3(1, 0, 0), 1e4);
          m.mesh.material.clippingPlanes = [plane];
          m.wire.material.clippingPlanes = [plane];
          m.group.visible = false;
          table.add(m.group);
          return { key: k, group: m.group, height: m.height, plane };
        }));
      }
      return built.get(k);
    };
    const keep = (plane) => { plane.normal.set(1, 0, 0); plane.constant = 1e4; };
    const cutTo = (plane, side, x) => { plane.normal.set(side, 0, 0); plane.constant = -side * x; };

    // the cut line the pass leaves on the plinth: across the top and down both sides
    const cutPos = new T.Float32BufferAttribute(new Float32Array(18), 3);
    const cutGeo = new T.BufferGeometry();
    cutGeo.setAttribute('position', cutPos);
    const cutLine = new T.LineSegments(cutGeo, ink);
    cutLine.visible = false;
    cutLine.frustumCulled = false;
    ctx.scene.add(cutLine);

    let current = null; let top = tops[0]; let pass = null; let dir = 1;
    let camH = 1;
    const placeCut = (x) => {
      const c = Math.cos(turn); const s = Math.sin(turn);
      const corners = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]].map(([lx, lz]) => [lx * c + lz * s, -lx * s + lz * c]);
      let z0 = Infinity; let z1 = -Infinity;
      for (let i = 0; i < 4; i++) {
        const a = corners[i]; const b = corners[(i + 1) % 4];
        if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue;
        const z = a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
        z0 = Math.min(z0, z); z1 = Math.max(z1, z);
      }
      if (!(z1 > z0)) { cutLine.visible = false; return; }
      const y = 0.006;
      const pts = [x, y, z0, x, y, z1, x, 0, z0, x, -SOIL, z0, x, 0, z1, x, -SOIL, z1];
      for (let i = 0; i < 18; i++) cutPos.array[i] = pts[i];
      cutPos.needsUpdate = true;
      cutLine.visible = true;
    };
    const settle = () => {
      if (!pass) return;
      pass.from.group.visible = false;
      keep(pass.to.plane);
      pass.fromTop.mesh.visible = false;
      keep(pass.toTop.plane);
      current = pass.to; top = pass.toTop;
      pass = null;
      cutLine.visible = false;
    };
    const step = (p) => {
      const x = dir > 0 ? -REACH + 2 * REACH * p : REACH - 2 * REACH * p;
      cutTo(pass.to.plane, -dir, x); cutTo(pass.toTop.plane, -dir, x);
      cutTo(pass.from.plane, dir, x); cutTo(pass.fromTop.plane, dir, x);
      placeCut(x);
    };
    let seq = 0;
    const goTo = async (k) => {
      const mine = ++seq;
      const next = await get(k);
      if (mine !== seq || !current) return;
      settle();
      if (next === current) return;
      dir = -dir;
      const toTop = tops[0] === top ? tops[1] : tops[0];
      dress(toTop, k);
      next.group.visible = true;
      pass = { from: current, to: next, fromTop: top, toTop, t: 0 };
      step(0);
      if (reduced) { settle(); camH = next.height; }
      ctx.redraw();
    };

    // the camera: fixed, south of the table, 22° up; framed for the model's height
    const tanV = Math.tan(((FOV / 2) * Math.PI) / 180);
    const rad = HALF * Math.SQRT2;
    const sE = Math.sin(EL); const cE = Math.cos(EL);
    const place = () => {
      const topV = Math.max(rad * sE, camH * cE + 0.6 * sE);
      const botV = -(SOIL * cE + rad * sE);
      const mid = (topV + botV) / 2;
      const halfV = ((topV - botV) / 2) * 1.08;
      const d = Math.max(halfV / tanV, (rad * 1.04) / (tanV * Math.max(0.2, cam.aspect))) + rad * 0.75;
      const ty = mid * cE; const tz = -mid * sE;
      cam.position.set(0, ty + d * sE, tz + d * cE);
      cam.lookAt(0, ty, tz);
    };

    // the first model, whichever key is current once it is built
    let first = await get(key);
    while (first.key !== key) first = await get(key);
    current = first;
    current.group.visible = true;
    dress(top, key);
    camH = current.height;
    scene3d = { goTo };

    const frame = (dt) => {
      if (!drag) {
        turn += dt * (TAU / TURN_S) + spin * dt;
        spin *= Math.exp(-dt * 2.4);
      }
      table.rotation.y = turn;
      if (pass) {
        pass.t += dt * 1000;
        const p = Math.min(1, pass.t / PASS_MS);
        step(p);
        if (p >= 1) settle();
      } else if (auto && !drag && list.length > 1) {
        autoT += dt;
        if (autoT >= AUTO_S) show(list[(list.indexOf(key) + 1) % list.length]);
      }
      const goal = (pass ? pass.to : current).height;
      camH += (goal - camH) * Math.min(1, dt * 2.2);
      place();
    };
    return { frame };
  }, { fov: FOV, clipping: true });

  // a change: the event goes out at once; the pass plays when the stage can
  function show(k) {
    if (!MODELS[k] || k === key) return;
    key = k; autoT = 0;
    host.dispatchEvent(new CustomEvent('model', { detail: { key } }));
    if (scene3d) scene3d.goTo(k).catch((err) => console.warn('[dioramas]', err));
  }

  // drag sideways to spin the table; a throw keeps it turning and slows down
  const RAD_PX = 0.0085;
  host.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target instanceof Element && e.target.closest('a, button, input, select, textarea, label'))) return;
    drag = { id: e.pointerId, x: e.clientX, t: performance.now() };
    spin = 0;
    try { host.setPointerCapture(e.pointerId); } catch (_) { /* optional */ }
  });
  host.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(); const dx = e.clientX - drag.x;
    const dt = Math.max(8, now - drag.t) / 1000;
    turn += dx * RAD_PX;
    spin = spin * 0.6 + ((dx * RAD_PX) / dt) * 0.4;
    drag.x = e.clientX; drag.t = now;
    if (reduced) stage.redraw();
  });
  const release = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (performance.now() - drag.t > 120) spin = 0;
    spin = clamp(spin, -6, 6);
    drag = null;
  };
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);
  host.addEventListener('lostpointercapture', release);

  return { show, get key() { return key; }, stage };
}
