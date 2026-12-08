// Destinații: the theme filter, the map (3D, with a painted 2D still under it),
// the road log, the 24 cards grouped by theme and the place sheet.
// The cards are written in the page; this module only filters, picks and opens.

import { $, $$, ROOT, anim, wait, press, cropPass, drill, passIn, passOut, PASS, BAND, hex, rgba, mix, clamp } from '../core.js';
import { openSheet, initUI } from '../site.js';
import { DESTINATIONS, THEMES, THEME_TAG, destinationById, kmLabel } from '../data/destinations.js';
import { toursAt, durationLabel } from '../data/tours.js';
import { TOWNS } from '../data/moldova.js';
import { MODELS } from '../3d/models.js';
import { mountMap, landCanvas, pinSpots, toXZ, BOX, BORDER } from '../3d/map.js';

const TONE = { manastiri: ' tone-wheat', cetati: ' tone-forest' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const countFor = (key) => (key === 'toate' ? DESTINATIONS.length : DESTINATIONS.filter((d) => d.theme === key).length);
const unitFor = (n) => (n === 1 ? 'loc' : n >= 20 ? 'de locuri' : 'locuri');

const wrap = $('[data-map]');
const stageEl = wrap && $('.map-stage', wrap);
const still = wrap && $('.map-still', wrap);
const card = $('#map-card');
const townEl = wrap && $('.map-town', wrap);
const statusEl = wrap && $('[data-map-status]', wrap);
const filterRow = $('#filtru');
const groups = $$('.theme-group');
const logItems = $$('.road-log > li');
const logRows = $$('.road-log .log-row');
const countEl = $('[data-count]');
const unitEl = $('[data-count-unit]');
const sheet = $('#fisa');

let theme = 'toate';
let picked = null;

// ── the still: the same land, flat, with its hedge shadow, rivers, towns and pins as dots ──
const spots = pinSpots(DESTINATIONS);
let geo2d = null;
let dots = [];
const at2d = (x, z) => [geo2d.ox + (x - BOX.x0) * geo2d.sc, geo2d.oy + (z - BOX.z0) * geo2d.sc];

function drawStill() {
  if (!stageEl || !still) return;
  const r = stageEl.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  still.width = Math.round(r.width * dpr); still.height = Math.round(r.height * dpr);
  const g = still.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bw = BOX.x1 - BOX.x0; const bh = BOX.z1 - BOX.z0;
  const sc = Math.min((r.width * 0.84) / bw, (r.height * 0.84) / bh);
  geo2d = { sc, ox: (r.width - bw * sc) / 2, oy: (r.height - bh * sc) / 2 };
  const outline = () => { g.beginPath(); BORDER.forEach(([x, z], i) => { const p = at2d(x, z); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); };
  // the survey graticule, one line a degree
  g.strokeStyle = rgba('furrow', 0.3); g.lineWidth = 1; g.beginPath();
  for (let lon = 27; lon <= 30; lon++) { const a = at2d(...toXZ(48.8, lon)); const b = at2d(...toXZ(45.15, lon)); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  for (let lat = 46; lat <= 48; lat++) { const a = at2d(...toXZ(lat, 26.3)); const b = at2d(...toXZ(lat, 30.45)); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); }
  g.stroke();
  // the hedge shadow, then the land cut to the border
  g.save(); g.translate(4, 4); outline(); g.fillStyle = hex('forest'); g.fill(); g.restore();
  g.save(); outline(); g.clip(); g.drawImage(landCanvas().canvas, geo2d.ox, geo2d.oy, bw * sc, bh * sc); g.restore();
  // towns: chalk squares on forest shadows
  TOWNS.forEach((t) => {
    const p = at2d(...toXZ(t.lat, t.lon)); const s = t.capital ? 10 : 6;
    g.fillStyle = hex('forest'); g.fillRect(p[0] - s / 2 + 2, p[1] - s / 2 + 2, s, s);
    g.fillStyle = hex('chalk'); g.fillRect(p[0] - s / 2, p[1] - s / 2, s, s);
  });
  // pins: sun dots, stubble when their theme is not shown, vine when picked
  dots = DESTINATIONS.map((d, i) => { const p = at2d(spots[i][0], spots[i][1]); return { id: d.id, theme: d.theme, x: p[0], y: p[1] }; });
  dots.forEach((dot) => {
    const isPicked = dot.id === picked;
    const on = theme === 'toate' || dot.theme === theme;
    const rad = isPicked ? 7.5 : on ? 5.5 : 4;
    g.beginPath(); g.arc(dot.x + 2, dot.y + 2, rad, 0, Math.PI * 2); g.fillStyle = hex('forest'); g.fill();
    g.beginPath(); g.arc(dot.x, dot.y, rad, 0, Math.PI * 2);
    g.fillStyle = isPicked ? hex('vine') : on ? hex('sun') : mix('stubble', 'chalk', 0.2); g.fill();
    g.lineWidth = 1.5; g.strokeStyle = hex('forest'); g.stroke();
  });
  anchors2d();
}
function hit2d(cx, cy) {
  if (!stageEl || !dots.length) return null;
  const r = stageEl.getBoundingClientRect();
  const x = cx - r.left; const y = cy - r.top;
  let best = null; let bd = 22;
  dots.forEach((dot) => { const d = Math.hypot(dot.x - x, dot.y - y); if (d < bd) { bd = d; best = dot.id; } });
  return best;
}

// ── HTML anchors: the card by its pin, the Chișinău label by its square ──
let cardSize = [0, 0];
const measureCard = () => { if (card && !card.hidden) cardSize = [card.offsetWidth, card.offsetHeight]; };
function placeCard(x, y) {
  if (!card || card.hidden || !wrap) return;
  if (wrap.dataset.dock === 'true') { card.style.transform = ''; return; }
  const W = stageEl.clientWidth; const H = stageEl.clientHeight;
  const [cw, ch] = cardSize;
  const left = clamp(x - cw * 0.28, 8, Math.max(8, W - cw - 11));
  let top = y - ch - 22;
  if (top < 12) top = clamp(y + 30, 12, Math.max(12, H - ch - 11));
  card.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
function placeTown(x, y) {
  if (!townEl) return;
  townEl.style.transform = `translate(${Math.round(x - townEl.offsetWidth - 9)}px, ${Math.round(y - 11)}px)`;
  townEl.dataset.on = 'true';
}
const onAnchor = (kind, x, y) => { if (kind === 'pick') placeCard(x, y); else placeTown(x, y); };
function anchors2d() {
  if (!geo2d || (map && map.live)) return;
  const town = TOWNS.find((t) => t.capital);
  if (town) { const p = at2d(...toXZ(town.lat, town.lon)); placeTown(p[0], p[1]); }
  const dot = picked && dots.find((d) => d.id === picked);
  if (dot) placeCard(dot.x, dot.y - 8);
}

// ── the map ─────────────────────────────────────────────────────────────
const map = stageEl ? mountMap(stageEl, { dests: DESTINATIONS, onAnchor }) : null;

function fillCard(d) {
  $('[data-card="theme"]', card).textContent = THEMES[d.theme];
  $('[data-card="km"]', card).textContent = kmLabel(d);
  $('[data-card="name"]', card).textContent = d.name;
  $('[data-card="line"]', card).textContent = d.line;
}
function pick(id) {
  const next = id || null;
  if (next === picked) return;
  picked = next;
  logRows.forEach((b) => {
    const on = b.dataset.pick === picked;
    if (on === (b.getAttribute('aria-pressed') === 'true')) return;
    b.setAttribute('aria-pressed', String(on));
    cropPass(b, on);
  });
  if (!picked) {
    if (card) card.hidden = true;
    if (statusEl) statusEl.textContent = '';
    if (map) map.pick(null);
    drawStill();
    return;
  }
  const d = destinationById(picked);
  if (card && d) {
    const was = !card.hidden;
    fillCard(d);
    card.hidden = false;
    measureCard();
    if (!was) {
      card.classList.add('pass-run');
      const a = anim(card, passIn(1), { duration: 320, easing: 'linear', fill: 'backwards' });
      if (a) a.finished.then(() => card.classList.remove('pass-run'), () => card.classList.remove('pass-run'));
    }
  }
  if (statusEl && d) statusEl.textContent = `${d.name}, ${kmLabel(d)}. ${d.line}`;
  // the card is shown and measured first, so the map's next frame can stand it by its pin
  if (map) map.pick(picked);
  drawStill();
}

if (card) {
  press($('[data-card="open"]', card), { tap: () => { if (picked) openPlace(picked); } });
  press($('[data-card="close"]', card), {
    tap: () => {
      const back = logRows.find((b) => b.dataset.pick === picked);
      pick(null);
      if (back) back.focus({ preventScroll: true });
    },
  });
}
if (wrap) {
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked && (!sheet || sheet.hidden)) { e.stopPropagation(); pick(null); } });
  new ResizeObserver(() => {
    wrap.dataset.dock = String(wrap.clientWidth < 640);
    measureCard();
    drawStill();
  }).observe(wrap);
}

// a tap on the map, not a drag: the pin under it, or nothing (which puts the card away)
if (stageEl) {
  let downAt = null;
  stageEl.addEventListener('pointerdown', (e) => { if (e.button === 0) downAt = [e.clientX, e.clientY]; });
  stageEl.addEventListener('pointercancel', () => { downAt = null; });
  stageEl.addEventListener('pointerup', (e) => {
    if (!downAt) return;
    const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
    downAt = null;
    if (moved > 8) return;
    const id3 = map ? map.hit(e.clientX, e.clientY) : undefined;
    pick(id3 === undefined ? hit2d(e.clientX, e.clientY) : id3);
  });
  stageEl.addEventListener('pointermove', (e) => {
    if (map && map.live) return;
    stageEl.classList.toggle('is-hot', !!hit2d(e.clientX, e.clientY));
  });
}

// the road log: a row picks its pin; hover or focus raises its flag
logRows.forEach((b) => {
  const id = b.dataset.pick;
  press(b, { tap: () => pick(picked === id ? null : id) });
  const on = () => { if (map) map.hover(id); };
  const off = () => { if (map) map.hover(null); };
  b.addEventListener('pointerenter', on);
  b.addEventListener('pointerleave', off);
  b.addEventListener('focus', on);
  b.addEventListener('blur', off);
});

// ── the filter: groups that leave are cut in one pass, then the others are sown ──
let filterRun = 0;
async function applyTheme(key) {
  if (!key || key === theme) return;
  const before = countFor(theme);
  theme = key; filterRun += 1; const mine = filterRun;
  const shows = (node) => key === 'toate' || node.dataset.theme === key;
  if (map) map.setTheme(key);
  drawStill();
  logItems.forEach((li) => { li.hidden = !shows(li); });
  const after = countFor(key);
  if (countEl) drill(countEl, before, after);
  if (unitEl) unitEl.textContent = unitFor(after);

  groups.forEach((g) => { g.getAnimations().forEach((a) => a.cancel()); g.classList.remove('pass-run'); });
  const leaving = groups.filter((g) => !g.hidden && !shows(g));
  const coming = groups.filter((g) => g.hidden && shows(g));
  leaving.forEach((g, i) => { g.classList.add('pass-run'); anim(g, passOut(i), { duration: PASS, easing: 'linear', fill: 'forwards' }); });
  if (leaving.length) await wait(PASS);
  if (mine !== filterRun) return;
  leaving.forEach((g) => { g.hidden = true; g.getAnimations().forEach((a) => a.cancel()); g.classList.remove('pass-run'); });
  coming.forEach((g, i) => {
    g.hidden = false;
    g.classList.add('pass-run');
    const a = anim(g, passIn(i), { duration: 420, delay: i * BAND, easing: 'linear', fill: 'backwards' });
    if (a) a.finished.then(() => g.classList.remove('pass-run'), () => {});
  });
}
if (filterRow) filterRow.addEventListener('pick', (e) => applyTheme(e.detail && e.detail.value));

// ── the sheet: one place, filled from the data ──────────────────────────
let shownId = null;
function fillSheet(d) {
  const set = (k, html) => { const n = $(`[data-fisa="${k}"]`, sheet); if (n) n.innerHTML = html; return n; };
  set('eyebrow', `Fișa locului · ${esc(THEMES[d.theme])}`);
  $('[data-fisa="name"]', sheet).textContent = d.name;
  const m = d.model && MODELS[d.model];
  const media = set('media', m
    ? `<figure class="print" data-print="${esc(d.model)}"><div class="print-sheet lean-t${TONE[d.theme] || ''}"><svg class="print-art" aria-hidden="true"></svg></div><figcaption class="print-cap"><span>${esc(m.caption)}</span><span>${esc(m.edition)}</span><span>Lina</span></figcaption></figure>`
    : `<span class="aerial aerial-16x9" data-photo="${esc(d.id)}"><canvas data-tile="${esc(d.tile)}" data-seed="${d.seed}"></canvas><span class="cloud" aria-hidden="true"></span></span>`);
  set('tags', `<span class="tag ${THEME_TAG[d.theme]} lean-p">${esc(THEMES[d.theme])}</span><span class="tag tag-stubble lean-p">${esc(kmLabel(d))}</span>`);
  set('season', esc(d.season));
  set('facts', d.facts.map((f) => `<li class="lean-r">${esc(f)}</li>`).join(''));
  set('story', esc(d.story));
  const tours = toursAt(d.id);
  set('tours', tours.length
    ? tours.map((t) => `<a class="fisa-tour lean-r" href="${ROOT}tururi/${t.slug}/"><span class="fisa-tour-price">${t.price}&nbsp;€</span><span class="fisa-tour-body"><span class="fisa-tour-name">${esc(t.name)}</span><span class="fisa-tour-meta">${esc(durationLabel(t))} · pleacă ${esc(t.departs)}</span></span><span class="band rows-sown" aria-hidden="true"></span></a>`).join('')
    : '<p class="fisa-none lean-r">Nu e într-un tur fix: te ducem la cerere.</p>');
  const ask = $('[data-fisa="ask"]', sheet);
  if (ask) ask.setAttribute('href', `${ROOT}contact/?loc=${encodeURIComponent(d.id)}`);
  if (media) initUI(media);
  sheet.scrollTop = 0;
}
const hashId = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (_) { return ''; } };
const setHash = (id) => { try { history.replaceState(history.state, '', id ? `#${id}` : location.pathname + location.search); } catch (_) { /* file:// or a locked history */ } };
function openPlace(id, { scroll = false } = {}) {
  const d = destinationById(id);
  if (!d || !sheet) return;
  if (scroll) { const art = document.getElementById(d.id); if (art) art.scrollIntoView({ block: 'center' }); }
  if (shownId !== d.id) { fillSheet(d); shownId = d.id; }
  openSheet(sheet);
  setHash(d.id);
}
// closing (button, scrim or Escape, all in site.js) restores the hash to empty
if (sheet) {
  new MutationObserver(() => {
    if (sheet.hidden && destinationById(hashId())) setHash(null);
  }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}

// every card opens its sheet
$$('[data-open]').forEach((b) => press(b, { tap: () => openPlace(b.dataset.open) }));

// arriving with #<id> (the footer links) or following one later on this page
const fromHash = () => {
  const id = hashId();
  if (destinationById(id) && (!sheet || sheet.hidden || shownId !== id)) openPlace(id, { scroll: true });
};
window.addEventListener('hashchange', fromHash);
if (location.hash) requestAnimationFrame(fromHash);
