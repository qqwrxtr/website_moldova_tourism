// One WebGL stage. host is a positioned .s3 box that already shows a finished
// still (.s3-fallback); the canvas is laid over it and faded in after the first
// good frame, so a failed load or a lost context leaves the still in place.
// three.js is imported only when the stage nears the screen.
//
// setup(ctx) builds the scene and returns frame(dt, t) or { frame, resize(w, h) }.
// frame(0, 0) must already draw a complete picture: under reduced motion it is
// the only frame. Returns { redraw(), ready: Promise<ctx> }.

import { reduced, clamp, hex, rgba, mix } from './core.js?v=cede9893';

// three.js 0.187, hosted with the site; loaded once, on demand, by relative path
// (no import map, so no inline script and a strict Content-Security-Policy).
let threeLoad = null;
export const loadThree = () => (threeLoad ||= import('../vendor/three/three.module.min.js'));

export function stage3d(host, setup, { fov = 35, near = 0.1, far = 200, dprMax = 2, clipping = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 's3-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const pointer = { x: 0, y: 0, inside: false, down: false, dx: 0, dy: 0 };
  let renderer = null; let scene = null; let camera = null;
  let frame = null; let onResize = null; let ctxRef = null;
  let raf = 0; let last = 0; let t = 0; let w = 0; let h = 0;
  let onScreen = false; let begun = false; let dead = false; let live = false;
  let resolveReady; const ready = new Promise((r) => { resolveReady = r; });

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
      const THREE = await loadThree();
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
      renderer.setClearColor(0x000000, 0);
      renderer.localClippingEnabled = clipping;
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(fov, 1, near, far);
      const ctx = {
        THREE, scene, camera, renderer, host, canvas, pointer, reduced, hex, rgba, mix, clamp,
        color: (name) => new THREE.Color(hex(name)),
        texture(cv, { repeat = false, nearest = false } = {}) {
          const tx = new THREE.CanvasTexture(cv);
          tx.colorSpace = THREE.SRGBColorSpace;
          if (repeat) { tx.wrapS = THREE.RepeatWrapping; tx.wrapT = THREE.RepeatWrapping; }
          if (nearest) { tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; } else tx.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          return tx;
        },
        redraw: () => { if (live && !dead && !raf) draw(0); },
      };
      ctxRef = ctx;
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
      resolveReady(ctx);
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
  new IntersectionObserver((ents) => { onScreen = ents[0].isIntersecting; if (onScreen) begin(); sync(); }, { rootMargin: '240px' }).observe(host);
  document.addEventListener('visibilitychange', sync);
  return { redraw() { if (live && !dead && !raf) draw(0); }, ready, get ctx() { return ctxRef; } };
}
