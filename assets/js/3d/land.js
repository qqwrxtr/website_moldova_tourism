// The land: a tilted aerial view of strip fields over gentle hills, a field road
// lined with walnut trees, cloud shadows drifting across. The still (a 2D canvas
// in .s3-fallback) and the 3D map come from the same painter; a season change
// lays the new painting over the old in eight bands, far to near, boustrophedon.
//
//   const land = mountLand(host, { still: canvas, season: 'summer' });
//   land.setSeason('winter');

import { stage3d } from '../stage3d.js';
import { clamp, rand, rgba, tween, BAND } from '../core.js';
import { paint, landOpts, TREES, treeAt } from '../paint.js';

const TAU = Math.PI * 2;

export function mountLand(host, { still, season: start = 'summer' } = {}) {
  let season = start;
  let land3d = null;
  const stillG = still ? still.getContext('2d') : null;
  if (stillG) { still.width = 800; still.height = 800; paint(stillG, 800, 800, landOpts(season, true)); }

  const stage = stage3d(host, (ctx) => {
    const T = ctx.THREE; const cam = ctx.camera;
    const LWD = 42; const LDP = 42.5; const ZC = -8.75;
    const hgt = (x, z) => 0.42 * Math.sin(x * 0.31 + 1.3) + 0.3 * Math.sin(z * 0.37 + 0.4) + 0.24 * Math.sin((x + z) * 0.23 + 2.1) + 0.16 * Math.sin((x - z * 1.3) * 0.52 + 4) + 0.08 * Math.sin(x * 0.9 + z * 0.7);
    const sun = new T.Vector3(-0.55, 0.62, 0.56).normalize();

    // a plane laid flat (x east, y up, z south), displaced into hills, light baked into vertex colours
    const geo = new T.PlaneGeometry(LWD, LDP, 110, 80);
    const pos = geo.attributes.position; const shade = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = ZC - pos.getY(i); const e = 0.1;
      const nx = -(hgt(x + e, z) - hgt(x - e, z)) / (2 * e); const nz = -(hgt(x, z + e) - hgt(x, z - e)) / (2 * e);
      const lit = (nx * sun.x + sun.y + nz * sun.z) / Math.sqrt(nx * nx + 1 + nz * nz);
      const f = clamp(0.9 + (lit - sun.y) * 0.9, 0.78, 1);
      pos.setXYZ(i, x, hgt(x, z), z);
      shade.push(f, f, f);
    }
    pos.needsUpdate = true;
    geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
    geo.computeBoundingSphere();
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024;
    const g = cv.getContext('2d');
    paint(g, 1024, 1024, landOpts(season, false));
    const tex = ctx.texture(cv);
    ctx.scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, vertexColors: true, side: T.DoubleSide })));

    // walnut trees along the road: low icosahedra in vine, shaded the same way
    const ico = new T.IcosahedronGeometry(0.2, 0);
    const ip = ico.attributes.position; const vine = ctx.color('vine'); const tint = [];
    for (let i = 0; i < ip.count; i++) {
      const f = clamp(0.82 + 0.3 * ((ip.getX(i) * sun.x + ip.getY(i) * sun.y + ip.getZ(i) * sun.z) / 0.2), 0.6, 1.08);
      tint.push(vine.r * f, vine.g * f, vine.b * f);
    }
    ico.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    const treeMat = new T.MeshBasicMaterial({ vertexColors: true });
    const trees = new T.InstancedMesh(ico, treeMat, TREES);
    const dummy = new T.Object3D(); const rr = rand(19);
    for (let i = 0; i < TREES; i++) {
      const uv = treeAt(i); const x = (uv[0] - 0.5) * LWD; const z = ZC + (uv[1] - 0.5) * LDP; const s = 0.85 + rr() * 0.45;
      dummy.position.set(x, hgt(x, z) + 0.15 * s, z);
      dummy.scale.set(s, s * 0.82, s);
      dummy.rotation.y = rr() * 3;
      dummy.updateMatrix();
      trees.setMatrixAt(i, dummy.matrix);
    }
    trees.instanceMatrix.needsUpdate = true;
    ctx.scene.add(trees);
    const setTrees = (key) => { const v = key === 'winter' ? 0.42 : 1; treeMat.color.setRGB(v, v, v); };
    setTrees(season);

    // cloud shadows: three soft forest patches on a sheet draped just above the hills
    const cc = document.createElement('canvas'); cc.width = 512; cc.height = 512;
    const cg = cc.getContext('2d');
    [[140, 140, 115], [360, 300, 140], [170, 410, 95]].forEach((c) => {
      const gr = cg.createRadialGradient(c[0], c[1], c[2] * 0.2, c[0], c[1], c[2]);
      gr.addColorStop(0, rgba('forest', 0.16)); gr.addColorStop(1, rgba('forest', 0));
      cg.fillStyle = gr; cg.fillRect(c[0] - c[2], c[1] - c[2], c[2] * 2, c[2] * 2);
    });
    const ctex = ctx.texture(cc, { repeat: true });
    ctex.repeat.set(1.5, 1.5);
    const clouds = new T.Mesh(geo, new T.MeshBasicMaterial({ map: ctex, transparent: true, depthWrite: false }));
    clouds.scale.set(1.02, 1, 1.02);
    clouds.position.y = 0.4;
    clouds.renderOrder = 2;
    ctx.scene.add(clouds);

    // the camera: south of the land, 35° above the horizon, trucking sideways; the pointer leans it
    const EL = (35 * Math.PI) / 180; const DIST = 22.7; const TZ = -1;
    const HALF = Math.tan((20 * Math.PI) / 180);
    let lx = 0; let ly = 0;
    const frame = (dt, t) => {
      const p = ctx.pointer; const k = Math.min(1, dt * 3);
      lx += ((p.inside ? p.x : 0) - lx) * k;
      ly += ((p.inside ? p.y : 0) - ly) * k;
      const truck = (Math.asin(Math.sin((t / 40) * TAU) * 0.97) / Math.asin(0.97)) * 1.5;
      cam.position.set(truck + lx * 1.5, DIST * Math.sin(EL) + ly * 0.8, TZ + DIST * Math.cos(EL));
      cam.lookAt(truck, 0.3, TZ);
      ctex.offset.set(0.2 + (t * 1.5) / 20, 0.1 + (t * 0.35) / 20);
    };
    const resize = (w, h) => {
      cam.fov = clamp((2 * Math.atan(HALF / (w / h)) * 180) / Math.PI, 22, 52);
      cam.updateProjectionMatrix();
    };
    land3d = { g, tex, setTrees };
    return { frame, resize };
  });

  // season change: eight bands, far to near, boustrophedon
  const nextCv = document.createElement('canvas'); nextCv.width = 1024; nextCv.height = 1024;
  let run = 0;
  const bandsCopy = (g, src, size, p) => {
    const n = 8; const sb = src.height / n; const db = size / n;
    for (let k = 0; k < n; k++) {
      const a = clamp(p * n - k, 0, 1);
      if (a <= 0) break;
      const sx = k % 2 ? src.width * (1 - a) : 0; const dx = k % 2 ? size * (1 - a) : 0;
      g.drawImage(src, sx, k * sb, src.width * a, sb, dx, k * db, size * a, db);
    }
  };
  const setSeason = (key) => {
    if (key === season) return;
    season = key; run += 1; const mine = run;
    paint(nextCv.getContext('2d'), 1024, 1024, landOpts(key, false));
    tween(8 * BAND, (p) => {
      if (mine !== run) return;
      if (stillG) bandsCopy(stillG, nextCv, 800, p);
      if (land3d) { bandsCopy(land3d.g, nextCv, 1024, p); land3d.tex.needsUpdate = true; }
    }, () => {
      if (mine !== run) return;
      if (stillG) paint(stillG, 800, 800, landOpts(key, true));
      if (land3d) land3d.setTrees(key);
      stage.redraw();
    });
  };
  return { setSeason, get season() { return season; }, stage };
}
