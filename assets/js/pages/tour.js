// A tour's page. The route is drawn on Moldova as a field track that a pass lays
// down at constant speed; the van drives the day post by post; the departures show
// their seats on a field of swaths; the two toggles are kept in this browser.
// The page's <main data-tour="slug"> says which tour this is.

import { $, $$, ROOT, anim, tween, onEnter, reduced, hex, rgba, mix, clamp, passReveal, BAND } from '../core.js?v=552e91da';
import { tourBySlug } from '../data/tours.js?v=552e91da';
import { destinationById } from '../data/destinations.js?v=552e91da';
import { RIVERS, project } from '../data/moldova.js?v=552e91da';
import { OUTLINE } from '../data/moldova-outline.js?v=552e91da';

const main = $('main[data-tour]');
const tour = main ? tourBySlug(main.dataset.tour) : null;
const SPRITE = `${ROOT}assets/icons/sprite.svg`;
const TAU = Math.PI * 2;
const FONT = '"Wix Madefor Text", system-ui, sans-serif';

// Short map labels (the full names are in the list beside the map).
const SHORT = {
  'milestii-mici': 'Mileștii Mici', purcari: 'Purcari', 'castel-mimi': 'Castel Mimi', 'chateau-vartely': 'Château Vartely',
  capriana: 'Căpriana', curchi: 'Curchi', hancu: 'Hâncu', saharna: 'Saharna', tipova: 'Țipova', rudi: 'Rudi',
  'orheiul-vechi': 'Orheiul Vechi', 'cetatea-soroca': 'Soroca', 'lumanarea-recunostintei': 'Lumânarea',
  'dealul-balanesti': 'Dealul Bălănești', 'rezervatia-codrii': 'Codrii', 'prutul-de-jos': 'Lacul Beleu',
  'defileul-duruitoarea': 'Duruitoarea', 'parcul-taul': 'Țaul', comrat: 'Comrat', 'manuc-bei': 'Manuc Bei',
};
const shortName = (d) => SHORT[d.id] || d.name;

// ── geometry: Moldova in km (x east, y north), then in canvas pixels ────
const LAND = OUTLINE.map(([lon, lat]) => project(lat, lon));
const BOX = LAND.reduce((b, [x, y]) => ({ x0: Math.min(b.x0, x), x1: Math.max(b.x1, x), y0: Math.min(b.y0, y), y1: Math.max(b.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
const PARALLELS = [46, 47, 48];

function makeView(W, H) {
  const bw = BOX.x1 - BOX.x0; const bh = BOX.y1 - BOX.y0;
  const s = Math.min((W * 0.8) / bw, (H * 0.9) / bh);
  const ox = (W - bw * s) / 2; const oy = (H - bh * s) / 2;
  return { s, px: ([x, y]) => [ox + (x - BOX.x0) * s, oy + (BOX.y1 - y) * s] };
}

// Stops close together on the map share one ring and one stacked label.
function clusters(view, home, stops, gap) {
  const hp = view.px(project(home.lat, home.lon));
  const out = [{ x: hp[0], y: hp[1], home: true, at: 0, lines: [...home.lines], rings: [] }];
  stops.forEach((d, i) => {
    const [x, y] = view.px(project(d.lat, d.lon));
    const near = out.find((c) => Math.hypot(c.x - x, c.y - y) < gap);
    const line = `${i + 1}  ${shortName(d)}`;
    if (near) { near.lines.push(line); near.rings.push([x, y, i + 1]); return; }
    out.push({ x, y, home: false, at: i + 1, lines: [line], rings: [[x, y, i + 1]] });
  });
  return out;
}

// The track through the stops, back to Chișinău: points and running lengths.
function trackOf(view, home, stops) {
  const pts = [home, ...stops, home].map((d) => view.px(project(d.lat, d.lon)));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
// The point and heading at distance d along the track.
function along(tr, d) {
  const k = clamp(d, 0, tr.len);
  let i = 1;
  while (i < tr.cum.length - 1 && tr.cum[i] < k) i += 1;
  const a = tr.pts[i - 1]; const b = tr.pts[i];
  const seg = Math.max(1e-6, tr.cum[i] - tr.cum[i - 1]);
  const f = clamp((k - tr.cum[i - 1]) / seg, 0, 1);
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), i };
}

// Greedy label placement: the first free spot round each point, else the least crowded.
const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function place(g, items, W, H, fs, taken) {
  const lh = Math.round(fs * 1.3);
  items.forEach((it) => {
    g.font = `${it.bold ? 700 : 600} ${fs}px ${FONT}`;
    const w = Math.ceil(Math.max(...it.lines.map((l) => g.measureText(l).width))) + 6;
    const h = it.lines.length * lh + 2;
    const r = it.r;
    const spots = [
      [it.x + r + 6, it.y - h / 2], [it.x - r - 6 - w, it.y - h / 2], [it.x - w / 2, it.y + r + 4], [it.x - w / 2, it.y - r - 4 - h],
      [it.x + r + 4, it.y - h - 2], [it.x + r + 4, it.y + 2], [it.x - r - 4 - w, it.y - h - 2], [it.x - r - 4 - w, it.y + 2],
    ];
    let best = null; let bestScore = Infinity;
    spots.forEach(([x0, y0], k) => {
      const box = { x: clamp(x0, 4, W - w - 4), y: clamp(y0, 4, H - h - 4), w, h };
      const score = taken.reduce((s, t) => s + overlap(box, t), 0) + k * 0.5;
      if (score < bestScore) { bestScore = score; best = box; }
    });
    if (it.optional && bestScore > 4) { it.box = null; return; }
    it.box = best; it.lh = lh;
    taken.push(best);
  });
}

// ── 2. the route map ─────────────────────────────────────────────────────
function mountRoute(canvas, t) {
  const box = canvas.parentElement;
  const g = canvas.getContext('2d');
  const chis = destinationById('chisinau');
  if (!g || !box || !chis) return;
  const walk = t.stops.length === 1 && t.stops[0] === 'chisinau';
  const home = { lat: chis.lat, lon: chis.lon, lines: walk ? ['Chișinău', 'pe jos, prin centru'] : ['Chișinău'] };
  const stops = walk ? [] : t.stops.map(destinationById).filter(Boolean);
  let W = 0; let H = 0; let L = null;
  let progress = reduced ? 1 : 0;
  let playing = 0;

  const layout = () => {
    const r = box.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const view = makeView(W, H);
    const fs = W < 420 ? 13 : W < 620 ? 14 : 15;
    const cl = clusters(view, home, stops, W < 420 ? 15 : 19);
    const taken = cl.map((c) => ({ x: c.x - 11, y: c.y - 11, w: 22, h: 22 }));
    g.font = `600 13px ${FONT}`;
    const par = PARALLELS.map((lat) => {
      const y = view.px(project(lat, 28))[1]; const w = Math.ceil(g.measureText(`${lat}° N`).width);
      taken.push({ x: W - w - 12, y: y - 20, w: w + 8, h: 18 });
      return { lat, y, w };
    });
    const items = cl.map((c) => ({ x: c.x, y: c.y, r: c.home && walk ? 22 : 10, lines: c.lines, bold: c.home, c }));
    const prut = view.px(project(RIVERS.prut[7][0], RIVERS.prut[7][1]));
    const nistru = view.px(project(RIVERS.nistru[8][0], RIVERS.nistru[8][1]));
    const rivLabels = [{ x: prut[0], y: prut[1], r: 6, lines: ['Prut'], river: true, optional: true }, { x: nistru[0], y: nistru[1], r: 6, lines: ['Nistru'], river: true, optional: true }];
    place(g, items, W, H, fs, taken);
    place(g, rivLabels, W, H, 13, taken);
    L = {
      fs, cl, items, rivLabels, par,
      tr: trackOf(view, home, stops),
      land: LAND.map(view.px),
      rivers: Object.entries(RIVERS).map(([k, pts]) => ({ k, pts: pts.map(([lat, lon]) => view.px(project(lat, lon))) })),
    };
  };

  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
  const ring = (x, y) => {
    g.beginPath(); g.arc(x, y, 6, 0, TAU); g.strokeStyle = hex('forest'); g.lineWidth = 6.5; g.stroke();
    g.beginPath(); g.arc(x, y, 6, 0, TAU); g.strokeStyle = hex('chalk'); g.lineWidth = 3.5; g.stroke();
  };
  const van = (x, y, ang) => {
    g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
    g.fillStyle = hex('forest'); g.beginPath();
    if (g.roundRect) g.roundRect(-5.5, -8, 11, 16, 3); else g.rect(-5.5, -8, 11, 16);
    g.fill();
    g.fillStyle = hex('chalk'); g.fillRect(-3.5, -5.5, 7, 2.2); g.fillRect(-3.5, 3, 7, 2.6);
    g.restore();
  };
  const text = (it, color, weight, italic) => {
    if (!it.box) return;
    g.font = `${italic ? 'italic ' : ''}${weight} ${it.river ? 13 : L.fs}px ${FONT}`;
    g.textBaseline = 'top'; g.lineJoin = 'round';
    it.lines.forEach((line, k) => {
      const x = it.box.x + 3; const y = it.box.y + 2 + k * it.lh;
      g.strokeStyle = rgba('chalk', 0.94); g.lineWidth = 4; g.strokeText(line, x, y);
      g.fillStyle = color; g.fillText(line, x, y);
    });
  };

  const draw = () => {
    if (!L) return;
    g.clearRect(0, 0, W, H);
    // the country, chalk with a forest margin and its flat hedge shadow
    g.save(); g.translate(3, 3); poly(L.land); g.closePath(); g.fillStyle = hex('forest'); g.fill(); g.restore();
    poly(L.land); g.closePath(); g.fillStyle = hex('chalk'); g.fill();
    g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = hex('forest'); g.stroke();
    // survey parallels
    g.save(); g.setLineDash([2, 5]); g.lineWidth = 1; g.strokeStyle = rgba('furrow', 0.4);
    L.par.forEach((p) => { g.beginPath(); g.moveTo(0, p.y); g.lineTo(W, p.y); g.stroke(); });
    g.restore();
    g.font = `600 13px ${FONT}`; g.textBaseline = 'alphabetic'; g.fillStyle = hex('furrow');
    L.par.forEach((p) => g.fillText(`${p.lat}° N`, W - p.w - 8, p.y - 5));
    // rivers: a green bank, a forest ribbon
    g.lineCap = 'round';
    L.rivers.forEach((r) => {
      const w = r.k === 'raut' ? 1.5 : 2.4;
      poly(r.pts); g.strokeStyle = mix('sprout', 'vine', 0.45); g.lineWidth = w * 2.2; g.stroke();
      poly(r.pts); g.strokeStyle = hex('forest'); g.lineWidth = w; g.stroke();
    });
    // the field track, laid down as far as the pass has gone
    const d = progress * L.tr.len;
    const head = along(L.tr, d);
    const trackPath = () => {
      if (walk) { const c = L.cl[0]; g.beginPath(); g.arc(c.x, c.y, 17, -Math.PI / 2, -Math.PI / 2 + TAU * progress); return; }
      g.beginPath(); g.moveTo(L.tr.pts[0][0], L.tr.pts[0][1]);
      for (let k = 1; k < head.i; k++) g.lineTo(L.tr.pts[k][0], L.tr.pts[k][1]);
      g.lineTo(head.x, head.y);
    };
    if (progress > 0) {
      g.lineCap = 'butt'; g.lineJoin = 'round';
      trackPath(); g.strokeStyle = hex('forest'); g.lineWidth = 6; g.stroke();
      g.save(); g.setLineDash([7, 5]); trackPath(); g.strokeStyle = hex('chalk'); g.lineWidth = 2.2; g.stroke(); g.restore();
    }
    // stops reached so far, then Chișinău as the sun
    L.cl.forEach((c) => c.rings.forEach(([x, y, i]) => { if (L.tr.cum[i] <= d + 0.5) ring(x, y); }));
    const sun = L.cl[0];
    g.beginPath(); g.arc(sun.x + 2, sun.y + 2, 7.5, 0, TAU); g.fillStyle = hex('forest'); g.fill();
    g.beginPath(); g.arc(sun.x, sun.y, 7.5, 0, TAU); g.fillStyle = hex('sun'); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = hex('forest'); g.stroke();
    if (!walk && progress > 0 && progress < 1) van(head.x, head.y, head.ang);
    // labels
    L.items.forEach((it) => { if (it.c.home || L.tr.cum[it.c.at] <= d + 0.5) text(it, hex('forest'), it.bold ? 750 : 600, false); });
    L.rivLabels.forEach((it) => text(it, hex('furrow'), 500, true));
  };

  const play = () => {
    if (!L) layout();
    const mine = ++playing;
    const ms = walk ? 1400 : clamp(L.tr.len / 0.28, 1400, 4200);
    tween(ms, (p) => { if (mine !== playing) return; progress = p; draw(); });
  };

  layout(); draw();
  new ResizeObserver(() => { layout(); draw(); }).observe(box);
  if (document.fonts && document.fonts.load) document.fonts.load(`600 15px ${FONT}`).then(() => { layout(); draw(); }, () => {});
  onEnter(box, play);
}

// ── 3. the day: the van drives from post to post at a constant 600 ms a stop ──
const STOP_MS = 600;
let driveRun = 0;
function setNow(items, k) {
  items.forEach((li, i) => {
    const on = i === k;
    if (on) { li.dataset.now = 'true'; li.setAttribute('aria-current', 'step'); } else { delete li.dataset.now; li.removeAttribute('aria-current'); }
    const u = li.querySelector(':scope > .post use');
    if (u) u.setAttribute('href', `${SPRITE}#${on ? 'post-now' : 'post'}`);
  });
}
function park(list) {
  if (!list) return;
  const items = $$(':scope > li', list); const v = $('.van', list);
  if (!items.length || !v) return;
  items[0].prepend(v); v.style.transform = '';
  setNow(items, 0);
}
function drive(list) {
  if (!list) return;
  const items = $$(':scope > li', list); const v = $('.van', list);
  if (items.length < 2 || !v) return;
  const mine = ++driveRun;
  park(list);
  const tops = items.map((li) => li.offsetTop - items[0].offsetTop);
  const total = tops[tops.length - 1];
  let at = 0;
  tween(STOP_MS * (items.length - 1), (p) => {
    if (mine !== driveRun) return;
    const y = total * p;
    v.style.transform = `translateY(${y.toFixed(1)}px)`;
    let k = 0;
    tops.forEach((top, i) => { if (y >= top - 0.5) k = i; });
    if (k !== at) { at = k; setNow(items, k); }
  }, () => {
    if (mine !== driveRun) return;
    const last = items[items.length - 1];
    last.prepend(v); v.style.transform = '';
    setNow(items, items.length - 1);
  });
}

function mountDay() {
  const host = $('[data-days]');
  if (!host) return;
  const panels = $$('.day-panel', host);
  const listOf = (p) => (p ? $('.itinerary', p) : null);
  let cur = panels.find((p) => !p.hidden) || panels[0];
  const row = $('[data-plots]', host.closest('section') || document);
  if (row && panels.length > 1) {
    row.addEventListener('pick', (e) => {
      const next = panels[e.detail.index];
      if (!next || next === cur) return;
      driveRun += 1;
      cur.hidden = true; park(listOf(cur));
      next.hidden = false; cur = next;
      passReveal($('.pass-l', next) || next, e.detail.index, 0);
      park(listOf(next));
      if (!reduced) setTimeout(() => { if (cur === next) drive(listOf(next)); }, 420);
    });
  }
  const again = $('[data-drive]');
  if (again) again.addEventListener('click', () => drive(listOf(cur)));
  if (listOf(cur)) onEnter(listOf(cur), () => drive(listOf(cur)));
}

// ── 5. departures: the seats field follows the date under the pointer or focus ──
function mountSeats(t) {
  const field = $('[data-seats]'); const label = $('[data-seats-label]');
  if (!field || !label) return;
  const swaths = $$('i', field);
  let shownIso = t.departures[0] ? t.departures[0].iso : '';
  const show = (d) => {
    if (!d || d.iso === shownIso) return;
    shownIso = d.iso;
    const taken = clamp(t.group - d.free, 0, swaths.length);
    let k = 0;
    swaths.forEach((s, i) => {
      const cut = i < taken;
      if (s.classList.contains('cut') === cut) return;
      s.classList.toggle('cut', cut);
      anim(s, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: BAND * 2, delay: k * 30, easing: 'linear', fill: 'backwards' });
      k += 1;
    });
    const b = document.createElement('b');
    b.textContent = taken ? `${taken} din ${t.group}` : `${t.group} din ${t.group}`;
    label.replaceChildren(b, document.createTextNode(` ${taken ? 'locuri ocupate' : 'locuri libere'} · ${d.label}, ${d.time}`));
    field.setAttribute('aria-label', `${taken ? `${taken} din ${t.group} locuri ocupate` : `Toate cele ${t.group} locuri sunt libere`}, ${d.label}`);
  };
  $$('.dep[data-iso]').forEach((a) => {
    const d = t.departures.find((x) => x.iso === a.dataset.iso);
    if (!d) return;
    a.addEventListener('pointerenter', () => show(d));
    a.addEventListener('focus', () => show(d));
  });
}

// ── 1. the two toggles, kept in this browser when preferences are allowed ──
const CONSENT = 'linas-tour-consent';
const KEYS = { saved: 'linas-tour-saved', watch: 'linas-tour-watch' };
const readJSON = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fallback : v; } catch (_) { return fallback; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
const prefsAllowed = () => { const c = readJSON(CONSENT, null); return !!(c && c.preferences); };
const asList = (v) => (Array.isArray(v) ? v : []);
const asMap = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

function mountKeep(t) {
  const note = $('[data-toggle-note]');
  const isos = t.departures.map((d) => d.iso);
  const say = (msg, linkLead) => {
    if (!note) return;
    if (!linkLead) { note.textContent = msg; return; }
    const a = document.createElement('a');
    a.href = `${ROOT}cookie-uri/`; a.textContent = 'cookie-uri';
    note.replaceChildren(document.createTextNode(`${msg ? `${msg} ` : ''}${linkLead} `), a, document.createTextNode('.'));
  };
  const allowed = prefsAllowed();
  const watchMap = asMap(readJSON(KEYS.watch, {}));
  // departures added since the last visit get a „Nouă” tag
  if (allowed && Array.isArray(watchMap[t.slug])) {
    const seen = new Set(watchMap[t.slug]);
    $$('.dep[data-iso]').forEach((a) => {
      if (seen.has(a.dataset.iso)) return;
      const title = $('.dep-title', a);
      const tag = document.createElement('span');
      tag.className = 'tag tag-sun lean-p dep-new'; tag.textContent = 'Nouă';
      if (title) title.prepend(tag);
      a.setAttribute('aria-label', `${a.getAttribute('aria-label') || ''}, plecare nouă`);
    });
    writeJSON(KEYS.watch, { ...watchMap, [t.slug]: isos });
  }
  const initial = { saved: allowed && asList(readJSON(KEYS.saved, [])).includes(t.slug), watch: allowed && Array.isArray(watchMap[t.slug]) };
  const ASK = 'Ca să ținem minte alegerea și data viitoare, permite preferințele la';
  $$('.toggle[data-keep]').forEach((btn) => {
    const key = btn.dataset.keep;
    let quiet = false;
    btn.addEventListener('change', (e) => {
      const on = !!(e.detail && e.detail.on);
      const ok = prefsAllowed();
      if (ok && key === 'saved') {
        const rest = asList(readJSON(KEYS.saved, [])).filter((s) => s !== t.slug);
        writeJSON(KEYS.saved, on ? [...rest, t.slug] : rest);
      }
      if (ok && key === 'watch') {
        const { [t.slug]: _old, ...rest } = asMap(readJSON(KEYS.watch, {}));
        writeJSON(KEYS.watch, on ? { ...rest, [t.slug]: isos } : rest);
      }
      if (quiet) { quiet = false; return; }
      if (key === 'saved') {
        if (!on) say('Turul nu mai e salvat.');
        else if (ok) say('Turul e salvat în acest browser.');
        else say('Salvat cât stai pe pagină.', ASK);
      } else if (!on) say('Nu mai urmărim plecările acestui tur.');
      else if (ok) say('Gata. Când revii, plecările adăugate între timp au semnul „Nouă”.');
      else say('', 'Ca să-ți arătăm plecările noi la următoarea vizită, permite preferințele la');
    });
    // a toggle kept from an earlier visit is switched on once the page can take a tap
    if (initial[key]) { quiet = true; setTimeout(() => btn.click(), Math.max(0, 480 - performance.now())); }
  });
}

// ── start ────────────────────────────────────────────────────────────────
if (tour) {
  const cv = $('canvas[data-route]');
  if (cv) mountRoute(cv, tour);
  mountDay();
  mountSeats(tour);
  mountKeep(tour);
}
