// Drumul vinului: the descent into the cellar, the wineries arriving in passes,
// the grape strips, the map of the wine regions, the formats of a tasting and the
// Wine Day counts. site.js has already wired the shared parts (plots, tiles, prints).

import '../site.js?v=552e91da';
import {
  reduced, ROOT, clamp, anim, press, onEnter, tween, drill, cropPass, hex, mix, $, $$, PASS, BAND,
} from '../core.js?v=552e91da';
import { mountCellar } from '../3d/cellar.js?v=552e91da';
import { OUTLINE, BOUNDS } from '../data/moldova-outline.js?v=552e91da';
import { RIVERS } from '../data/moldova.js?v=552e91da';
import { DESTINATIONS } from '../data/destinations.js?v=552e91da';

const TAU = Math.PI * 2;
const thousands = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// A block arrives in one machine pass, boustrophedon by index. The clip reaches past
// the hedge shadow while it runs and is gone when it lands.
function arrive(node, i = 0, delay = 0) {
  const from = i % 2 ? 'inset(-6px -6px -6px 100%)' : 'inset(-6px 100% -6px 0)';
  return anim(node, [{ clipPath: from }, { clipPath: 'inset(-6px -6px -6px 0)' }], { duration: 420, delay, easing: 'linear', fill: 'backwards' });
}
// only blocks that start below the fold arrive; the rest are simply there
function arriveOnEnter(nodes, step = BAND) {
  if (reduced) return;
  nodes.forEach((n, i) => {
    if (n.getBoundingClientRect().top < innerHeight) return;
    onEnter(n, () => arrive(n, i, (i % 3) * step), { threshold: 0 });
  });
}

// ── 1 · the descent ──────────────────────────────────────────────────────
function initDescent() {
  const sec = $('[data-descent]');
  const host = sec && $('[data-cellar]', sec);
  if (!host) return;
  if (reduced) { mountCellar(host, { progress: 0.34 }); return; }
  const cellar = mountCellar(host, { progress: 0 });
  const stick = $('.descent-stick', sec);
  const caps = $$('.descent-cap', sec);
  const gauge = $('[data-gauge]', sec);
  const WIN = 0.12;
  const on = caps.map(() => false);
  // a caption is sown in from the left and cut away to the right
  const show = (cap, v) => {
    cap.getAnimations().forEach((a) => a.cancel());
    const kf = v
      ? [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(-6px -6px -6px 0)' }]
      : [{ clipPath: 'inset(-6px -6px -6px 0)' }, { clipPath: 'inset(-6px -6px -6px 100%)' }];
    anim(cap, kf, { duration: 420, easing: 'linear', fill: 'forwards' });
  };
  let raf = 0;
  const update = () => {
    raf = 0;
    const r = sec.getBoundingClientRect();
    const span = r.height - (stick ? stick.offsetHeight : innerHeight);
    const p = span > 0 ? clamp(-r.top / span, 0, 1) : 0;
    cellar.setProgress(p);
    if (gauge) gauge.style.transform = `scaleY(${p.toFixed(4)})`;
    caps.forEach((cap, i) => {
      const v = Math.abs(p - (+cap.dataset.at || 0)) <= WIN;
      if (v !== on[i]) { on[i] = v; show(cap, v); }
    });
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
}

// ── 3 · the grapes: one strip open at a time, the open one in crop ───────
function initGrapes() {
  const list = $('[data-grapes]');
  if (!list) return;
  const btns = $$('.grape-btn', list);
  const set = (b, open) => {
    if ((b.getAttribute('aria-expanded') === 'true') === open) return;
    b.setAttribute('aria-expanded', String(open));
    cropPass(b, open);
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    if (!panel) return;
    panel.hidden = !open;
    if (open) anim(panel, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: PASS, easing: 'linear' });
  };
  btns.forEach((b) => press(b, {
    tap: () => {
      const open = b.getAttribute('aria-expanded') !== 'true';
      btns.forEach((o) => { if (o !== b) set(o, false); });
      set(b, open);
    },
  }));
  // arrows move between the strips, like rows of a field
  list.addEventListener('keydown', (e) => {
    const i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    const go = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: btns.length - 1 }[e.key];
    if (go === undefined) return;
    e.preventDefault();
    btns[(go + btns.length) % btns.length].focus();
  });
}

// ── 4 · the wine regions on a map ────────────────────────────────────────
// Each region is a rough polygon in [longitude, latitude] drawn from the districts
// research.md lists for it, clipped by the real border: approximate on purpose.
const KX = Math.cos((47 * Math.PI) / 180);
const REGIONS = {
  codru: { label: [47.48, 28.02], lines: ['Codru'], poly: [[26.9, 47.78], [28.95, 47.78], [29.35, 47.25], [29.45, 46.82], [28.62, 46.7], [27.9, 46.6], [27.3, 46.6]] },
  'stefan-voda': { label: [46.47, 29.42], lines: ['Ștefan Vodă'], poly: [[28.62, 46.7], [29.45, 46.82], [29.75, 46.65], [30.25, 46.45], [30.25, 46.15], [29.2, 46.22], [28.95, 46.12], [28.62, 46.28]] },
  'valul-lui-traian': { label: [46.02, 28.4], lines: ['Valul lui', 'Traian'], poly: [[27.9, 46.6], [28.62, 46.7], [28.62, 46.28], [28.95, 46.12], [29.1, 45.8], [28.6, 45.35], [27.9, 45.35]] },
  divin: { label: [48.1, 28.0], lines: ['Divin', 'toată țara'], poly: null },
};
const WINERIES = ['cricova', 'milestii-mici', 'purcari', 'castel-mimi', 'chateau-vartely', 'asconi'];
const inside = (pt, poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]; const [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

function initRegions() {
  const cv = $('[data-region-map]');
  const row = $('[data-regions]');
  if (!cv || !row) return;
  const g = cv.getContext('2d');
  const tabs = $$('.plot', row);
  const keys = tabs.map((b) => b.dataset.value);
  let sel = Math.max(0, tabs.findIndex((b) => b.getAttribute('aria-selected') === 'true'));
  let grow = 1; let run = 0;
  let w = 0; let h = 0; let dpr = 1; let fit = null;
  const places = WINERIES.map((id) => DESTINATIONS.find((d) => d.id === id)).filter(Boolean);
  const capital = { lat: 47.0245, lon: 28.8323 };

  const xy = (lon, lat) => [fit.ox + (lon - BOUNDS.west) * KX * fit.s, fit.oy + (BOUNDS.north - lat) * fit.s];
  const lonLat = (x, y) => [BOUNDS.west + (x - fit.ox) / (KX * fit.s), BOUNDS.north - (y - fit.oy) / fit.s];
  const trace = (pts) => {
    g.beginPath();
    pts.forEach(([lon, lat], i) => { const [x, y] = xy(lon, lat); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
    g.closePath();
  };
  // rows along the long side of a parcel: horizontal strokes across the whole map, clipped by the caller
  const rows = (color, step, lw) => {
    g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
    for (let y = step / 2; y < h; y += step) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();
  };
  // a parcel in crop: stubble, then the pass sows it up to x and it grows sprout → vine
  const sow = (shape, base, ripe, k) => {
    g.save(); shape(); g.clip();
    g.fillStyle = hex('stubble'); g.fillRect(0, 0, w, h);
    rows(mix('stubble', 'furrow', 0.3), 5, 1);
    g.beginPath(); g.rect(0, 0, w * k, h); g.clip();
    g.fillStyle = mix(base, ripe, k); g.fillRect(0, 0, w, h);
    rows(ripe === 'vine' ? mix('chalk', 'vine', 0.4) : mix(ripe, 'furrow', 0.32), 4, 1.5);
    g.restore();
  };
  const label = (lines, lat, lon, on) => {
    const [x, y] = xy(lon, lat);
    g.font = '700 14px "Wix Madefor Text", system-ui, sans-serif';
    const lw = Math.max(...lines.map((t) => g.measureText(t).width)) + 18; const lh = lines.length * 17 + 10;
    const bx = clamp(x - lw / 2, 4, w - lw - 7); const by = clamp(y - lh / 2, 4, h - lh - 7);
    g.fillStyle = hex('forest'); g.fillRect(bx + 2, by + 2, lw, lh);
    g.fillStyle = on ? hex('sun') : hex('chalk'); g.fillRect(bx, by, lw, lh);
    g.fillStyle = hex('forest'); g.textBaseline = 'top'; g.textAlign = 'left';
    lines.forEach((t, i) => g.fillText(t, bx + 9, by + 6 + i * 17));
  };

  const draw = () => {
    if (!fit) return;
    const key = keys[sel];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = hex('chalk'); g.fillRect(0, 0, w, h);
    // the country, with its hedge shadow
    g.save(); g.translate(3, 3); trace(OUTLINE); g.fillStyle = hex('forest'); g.fill(); g.restore();
    trace(OUTLINE); g.fillStyle = mix('chalk', 'stubble', 0.46); g.fill();
    g.save(); trace(OUTLINE); g.clip();
    if (key === 'divin') sow(() => trace(OUTLINE), 'sprout', 'wheat', grow);
    Object.entries(REGIONS).forEach(([k, r]) => {
      if (!r.poly) return;
      if (key === k) sow(() => trace(r.poly), 'sprout', 'vine', grow);
      else if (key !== 'divin') sow(() => trace(r.poly), 'stubble', 'stubble', 0);
      trace(r.poly); g.strokeStyle = hex('chalk'); g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
    });
    g.restore();
    trace(OUTLINE); g.strokeStyle = hex('forest'); g.lineWidth = 2; g.lineJoin = 'round'; g.stroke();
    // the Prut and the Nistru
    [RIVERS.prut, RIVERS.nistru].forEach((river) => {
      g.beginPath();
      river.forEach(([lat, lon], i) => { const [x, y] = xy(lon, lat); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = hex('forest'); g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke();
    });
    // the wineries on this page as small chalk rings, Chișinău as the sun
    places.forEach((d) => {
      const [x, y] = xy(d.lon, d.lat);
      g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fillStyle = hex('chalk'); g.fill();
      g.lineWidth = 2; g.strokeStyle = hex('forest'); g.stroke();
    });
    const [cx, cy] = xy(capital.lon, capital.lat);
    g.beginPath(); g.arc(cx + 2, cy + 2, 6.5, 0, TAU); g.fillStyle = hex('forest'); g.fill();
    g.beginPath(); g.arc(cx, cy, 6.5, 0, TAU); g.fillStyle = hex('sun'); g.fill();
    g.font = '600 13px "Wix Madefor Text", system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.lineWidth = 4; g.strokeStyle = hex('chalk'); g.strokeText('Chișinău', cx + 11, cy - 9);
    g.fillStyle = hex('forest'); g.fillText('Chișinău', cx + 11, cy - 9);
    Object.entries(REGIONS).forEach(([k, r]) => label(r.lines, r.label[0], r.label[1], key === k));
  };

  const resize = () => {
    const r = cv.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const pad = 16; const spanX = (BOUNDS.east - BOUNDS.west) * KX; const spanY = BOUNDS.north - BOUNDS.south;
    const s = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
    fit = { s, ox: (w - spanX * s) / 2, oy: (h - spanY * s) / 2 };
    draw();
  };
  new ResizeObserver(resize).observe(cv);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);

  // a picked region is sown by one pass at constant speed; its panel arrives the same way
  row.addEventListener('pick', (e) => {
    sel = e.detail.index; run += 1; const mine = run;
    tween(600, (p) => { if (mine === run) { grow = p; draw(); } });
    $$('[role="tabpanel"]', row.parentElement).forEach((p) => { p.hidden = p.id !== tabs[sel].getAttribute('aria-controls'); });
    const panel = document.getElementById(tabs[sel].getAttribute('aria-controls'));
    if (panel) arrive(panel, sel);
  });
  // the map picks too: a tap on a region selects its tab
  const regionAt = (e) => {
    if (!fit) return -1;
    const r = cv.getBoundingClientRect();
    const pt = lonLat(e.clientX - r.left, e.clientY - r.top);
    if (!inside(pt, OUTLINE)) return -1;
    const k = keys.find((key) => REGIONS[key] && REGIONS[key].poly && inside(pt, REGIONS[key].poly));
    return keys.indexOf(k || 'divin');
  };
  cv.addEventListener('click', (e) => {
    const i = regionAt(e);
    if (i >= 0 && i !== sel && row.plots) row.plots.select(i);
  });
  cv.addEventListener('pointermove', (e) => { cv.style.cursor = regionAt(e) >= 0 ? 'pointer' : 'default'; });
}

// ── 6 · a tasting: the van drives the steps; the formats are bars sown at one speed ──
function initTasting() {
  const steps = $('[data-tasting]');
  if (steps) {
    const items = $$(':scope > li', steps);
    const van = $('.van', steps);
    const SPEED = 0.16; // px per ms, constant
    const offset = (li) => li.offsetTop - items[0].offsetTop;
    const mark = (li, now) => {
      li.dataset.now = String(now);
      const use = $('.post use', li);
      if (use) use.setAttribute('href', `${ROOT}assets/icons/sprite.svg#${now ? 'post-now' : 'post'}`);
    };
    let landed = false;
    if (van && items.length > 1) {
      onEnter(steps, () => {
        const last = items[items.length - 1];
        const d = offset(last);
        anim(van, [{ transform: 'translateY(0)' }, { transform: `translateY(${d}px)` }], { duration: d / SPEED, easing: 'linear', fill: 'forwards' })
          .finished.then(() => { landed = true; }, () => {});
        items.forEach((li, i) => setTimeout(() => {
          items.forEach((o) => { if (o !== li && o.dataset.now === 'true') mark(o, false); });
          mark(li, true);
        }, offset(li) / SPEED + (i ? 0 : 1)));
      }, { threshold: 0.5 });
      // after a resize the van stays at the last post
      addEventListener('resize', () => {
        if (!landed) return;
        van.getAnimations().forEach((a) => a.cancel());
        van.style.transform = `translateY(${offset(items[items.length - 1])}px)`;
      });
    }
  }

  const row = $('[data-formats]');
  if (!row) return;
  const tabs = $$('.plot', row);
  const panelOf = (i) => document.getElementById(tabs[i].getAttribute('aria-controls'));
  const BAR = 'polygon(0 0, 100% 0, calc(100% - 6px) 100%, 0 100%)';
  const EMPTY = 'polygon(0 0, 0 0, 0 100%, 0 100%)';
  // each bar is one pass: its length sets its time, so every bar runs at the same speed
  const sowBars = (panel) => {
    $$('.format-bar > i', panel).forEach((bar, k) => {
      const frac = (parseFloat(bar.style.width) || 50) / 100;
      anim(bar, [{ clipPath: EMPTY }, { clipPath: BAR }], { duration: Math.max(120, 760 * frac), delay: k * BAND, easing: 'linear', fill: 'backwards' });
    });
  };
  row.addEventListener('pick', (e) => {
    tabs.forEach((t, i) => { const p = panelOf(i); if (p) p.hidden = i !== e.detail.index; });
    const panel = panelOf(e.detail.index);
    if (panel) { arrive(panel, e.detail.index); sowBars(panel); }
  });
  const first = panelOf(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')));
  if (first && first.getBoundingClientRect().top > innerHeight) onEnter(first, () => sowBars(first), { threshold: 0 });
}

// ── 5 · the Wine Day counts tick like a seed drill ───────────────────────
function initCounts() {
  $$('[data-drill]').forEach((n) => {
    const to = +n.dataset.drill;
    if (!Number.isFinite(to) || n.getBoundingClientRect().top < innerHeight) return;
    onEnter(n, () => drill(n, 0, to, thousands), { threshold: 0 });
  });
}

initDescent();
initGrapes();
initRegions();
initTasting();
initCounts();
arriveOnEnter($$('.cellar'));
arriveOnEnter($$('.tour-card'), 0);
arriveOnEnter($$('.region-map, .vin-day-stats .stat-card'));
