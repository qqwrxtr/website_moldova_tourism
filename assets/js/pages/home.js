// Acasă: Orheiul Vechi in its four seasons, the survey models, the seed-drill
// facts, the season parcels and the van on the Drumul vinului day.
// site.js is imported first so every [data-plots] row is already wired (row.plots).

import { reduced, $, $$, anim, onEnter, drill, wait, chisinau, passReveal, PASS, ROOT } from '../core.js?v=cede9893';
import '../site.js?v=cede9893';
import { SEASON_KEYS } from '../paint.js?v=cede9893';
import { mountDioramas } from '../3d/dioramas.js?v=cede9893';
import { MODELS } from '../3d/models.js?v=cede9893';
import { destinationById, kmLabel } from '../data/destinations.js?v=cede9893';

const VAN_MS_PER_STOP = 600;   // the van drives at a constant speed: one stop every 600 ms
const LAND_FADE_MS = 600;      // the hero's season change, as long as og-land-in in acasa.css

// select the plot whose data-value is key; the row's own pick event does the rest
function pickPlot(row, key) {
  const items = $$('.plot', row);
  const i = items.findIndex((b) => b.dataset.value === key);
  if (i < 0) return null;
  if (row.plots) row.plots.select(i);
  return items[i];
}

// ── 1 · hero: Orheiul Vechi in four seasons, one photograph each ──────────
function initLand() {
  const stage = $('#land-stage'); const row = $('#season-plots');
  if (!stage || !row) return;
  const shots = $$('.land-photo', stage);
  let on = shots.find((s) => s.classList.contains('is-on')) || shots[0];
  let asked = 0;
  // load a season's photograph before it is shown, so the frame never goes empty
  const ready = async (shot) => {
    const img = $('img', shot);
    if (!img) return;
    img.loading = 'eager';
    try { await img.decode(); } catch (_) { /* shown as it is; the frame keeps its ground colour */ }
  };
  const show = async (key) => {
    const next = shots.find((s) => s.dataset.season === key);
    if (!next || next === on) return;
    asked += 1;
    const mine = asked;
    await ready(next);
    if (mine !== asked) return;   // a later pick won
    const prev = on; on = next;
    prev.classList.remove('is-on', 'is-in'); prev.classList.add('was-on');
    next.classList.remove('was-on'); next.classList.add('is-on', 'is-in');
    await wait(reduced ? 0 : LAND_FADE_MS);
    next.classList.remove('is-in');
    if (on !== prev) prev.classList.remove('was-on');
  };
  // the other three start loading once the reader reaches for the seasons
  const warm = () => shots.forEach((s) => { const img = $('img', s); if (img) img.loading = 'eager'; });
  row.addEventListener('pointerenter', warm, { once: true });
  row.addEventListener('focusin', warm, { once: true });
  row.addEventListener('pick', (e) => {
    const key = e.detail && e.detail.value;
    if (SEASON_KEYS.includes(key)) show(key);
  });
  const select = (key) => {
    const plot = pickPlot(row, key);
    if (!row.plots && SEASON_KEYS.includes(key)) show(key);
    return plot;
  };
  // „Acum în Moldova”: the real season in Chișinău
  const now = $('#season-now');
  if (now) now.addEventListener('click', () => { const plot = select(chisinau().seasonKey); if (plot) plot.focus({ preventScroll: true }); });
  // the season parcels further down send the reader back up to the land
  $$('[data-season-go]').forEach((btn) => btn.addEventListener('click', async () => {
    stage.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    await wait(560);
    const plot = select(btn.dataset.seasonGo);
    if (plot) plot.focus({ preventScroll: true });
  }));
}

// the three facts count up the way a seed drill drops seed
function initFacts() {
  const box = $('#hero-facts');
  if (!box) return;
  onEnter(box, () => $$('b', box).forEach((b) => {
    const to = parseInt(b.textContent, 10);
    if (Number.isFinite(to)) drill(b, to > 100 ? to - 26 : 0, to);
  }), { threshold: 0.1 });
}

// ── 3 · the survey models: stage, plots and text kept in step ─────────────
function initModels() {
  const stage = $('#model-stage'); const row = $('#model-plots'); const info = $('#model-info');
  if (!stage || !row || !info) return;
  const keys = $$('.plot', row).map((b) => b.dataset.value).filter((k) => MODELS[k]);
  if (!keys.length) return;
  const name = $('#model-name', info); const dims = $('#model-dims', info); const story = $('#model-story', info);
  const km = $('#model-km', info); const link = $('#model-link', info);
  const linkLabel = link ? $('.track-label', link) : null;
  let shown = ''; let passes = 0;
  const write = (key, animate) => {
    const m = MODELS[key];
    if (!m || key === shown) return;
    shown = key;
    const dest = destinationById(m.dest);
    if (name) name.textContent = m.name;
    if (dims) dims.replaceChildren(...m.dims.map((t) => { const s = document.createElement('span'); s.className = 'tag tag-wheat lean-p'; s.textContent = t; return s; }));
    if (story) story.textContent = dest ? dest.story : '';
    if (km) km.textContent = dest ? kmLabel(dest) : '';
    if (link) link.setAttribute('href', `${ROOT}destinatii/#${m.dest}`);
    if (linkLabel) linkLabel.textContent = `Despre ${dest ? dest.name : m.name}`;
    pickPlot(row, key);
    if (animate) { passes += 1; passReveal(info, passes); }
  };
  const d = mountDioramas(stage, { keys, start: 0, auto: true });
  stage.addEventListener('model', (e) => write(e.detail && e.detail.key, true));
  row.addEventListener('pick', (e) => { const k = e.detail && e.detail.value; if (MODELS[k]) d.show(k); });
  write(d.key, false);
}

// ── 5 · the season parcels: their rows are drilled in, one pass a parcel ──
function initSeasons() {
  const grid = $('#seasons');
  if (!grid) return;
  const bands = $$('.season > .band', grid);
  onEnter(grid, () => bands.forEach((b, i) => anim(b, [{ clipPath: i % 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: PASS, delay: i * PASS, easing: 'linear', fill: 'backwards' })), { threshold: 0.2 });
}

// ── 6 · a day with us: the van drives down the track to the current stop ──
function initDay() {
  const list = $('#day-itinerary');
  if (!list) return;
  const stops = $$(':scope > li', list);
  const now = stops.findIndex((li) => li.dataset.now === 'true');
  const van = now >= 0 ? $('.van', stops[now]) : null;
  if (!van || now < 1) return;
  onEnter(list, () => {
    const dy = stops[now].offsetTop - stops[0].offsetTop;
    if (dy <= 0) return;
    anim(van, [{ transform: `translateY(${-dy}px)` }, { transform: 'translateY(0)' }], { duration: now * VAN_MS_PER_STOP, easing: 'linear', fill: 'backwards' });
  });
}

initLand();
initFacts();
initModels();
initSeasons();
initDay();
