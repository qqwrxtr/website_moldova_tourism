// Lina's Tour · Galerie and Despre noi. One module for both pages; the body's
// data-page says which part runs.
//   galerie: the quilt rendered from data/gallery.js, theme and season filters
//            (re-sown by passes, kept in the URL), a lightbox sheet with
//            previous / next, arrow keys, swipe and a counter.
//   despre:  a day on the road (the van drives post to post), the van's seats,
//            a van crossing its field in passes, counts, the questions.

import {
  reduced, ROOT, anim, wait, onEnter, loop, spring, clamp, $, $$, BAND, passIn, passOut, cropPass, drill,
} from '../core.js';
import { initUI, openSheet } from '../site.js';
import { GALLERY, GALLERY_THEMES, GALLERY_SEASONS, photoKey } from '../data/gallery.js';
import { THEME_TAG, destinationById } from '../data/destinations.js';
import { toursAt } from '../data/tours.js';
import { MODELS } from '../3d/models.js';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const BACK = spring({ stiffness: 320, damping: 24 });

// ══ Galerie ═════════════════════════════════════════════════════════════
const TILE_LEANS = ['lean-r', 'lean-u', 'lean-l', 'lean-t'];
const SEASON_TAG = { primavara: 'tag-sprout', vara: 'tag-sun', toamna: 'tag-wheat', iarna: 'tag-stubble' };
const ROW_MS = 420;   // one machine pass across the whole quilt width

// "1 desen", "2 desene", "20 de desene": the Romanian count.
const word = (n) => (n === 1 ? 'desen' : n >= 20 && (n % 100 === 0 || n % 100 >= 20) ? 'de desene' : 'desene');
// "„A”", "„A” și „B”", "„A”, „B” și „C”"
const quoteList = (names) => {
  const q = names.map((n) => `„${n}”`);
  return q.length < 2 ? q.join('') : `${q.slice(0, -1).join(', ')} și ${q[q.length - 1]}`;
};

// The drawing itself: a print sheet or a painted aerial tile, in a photo slot.
function artHTML(item, cls, lean) {
  const slot = `class="aerial ${cls} ${lean}" data-photo="${photoKey(item)}"`;
  const cloud = '<span class="cloud" aria-hidden="true"></span>';
  if (item.kind === 'print') {
    return `<span ${slot}><span class="print" data-print="${item.print}"><span class="print-sheet ${item.tone || ''}"><svg class="print-art" aria-hidden="true"></svg></span></span>${cloud}</span>`;
  }
  const season = GALLERY_SEASONS[item.season].paint;
  return `<span ${slot}><canvas data-tile="${item.tile}" data-seed="${item.seed}" data-season="${season}"></canvas>${cloud}</span>`;
}

function cellHTML(item, i) {
  const place = destinationById(item.place);
  const isPrint = item.kind === 'print';
  const lean = isPrint ? 'lean-t' : TILE_LEANS[i % TILE_LEANS.length];
  const label = `${item.title}. ${place ? `${place.name}, ` : ''}${GALLERY_SEASONS[item.season].when}. ${isPrint ? 'Planșă' : 'Vedere de sus'}.`;
  const mark = isPrint ? `<span class="gal-mark" aria-hidden="true">Planșă ${esc(MODELS[item.print].edition)}</span>` : '';
  return `<li class="gal-cell pass-l"${item.span ? ` data-span="${item.span}"` : ''}>`
    + `<button class="gal-item aerial-hover" type="button" aria-haspopup="dialog" aria-controls="gal-lightbox" aria-label="${esc(label)}" data-i="${i}">`
    + `${artHTML(item, 'gal-art', lean)}${mark}<span class="survey" aria-hidden="true">${esc(item.title)}</span></button></li>`;
}

function initGallery() {
  const grid = $('#gal-grid');
  if (!grid) return;
  grid.innerHTML = GALLERY.map(cellHTML).join('');
  initUI(grid);
  const cells = $$('.gal-cell', grid);
  const countEl = $('[data-gal-count]');
  const wordEl = $('[data-gal-word]');
  const rows = $$('[data-gal-filter]');
  const state = { tema: 'toate', anotimp: 'tot' };
  const match = (it) => (state.tema === 'toate' || it.theme === state.tema) && (state.anotimp === 'tot' || it.season === state.anotimp);
  let shown = GALLERY.map((_, i) => i);
  let run = 0;

  const syncURL = () => {
    try {
      const u = new URL(location.href);
      if (state.tema === 'toate') u.searchParams.delete('tema'); else u.searchParams.set('tema', state.tema);
      if (state.anotimp === 'tot') u.searchParams.delete('anotimp'); else u.searchParams.set('anotimp', state.anotimp);
      history.replaceState(history.state, '', u);
    } catch (_) { /* a sandboxed frame may refuse; the filter still works */ }
  };

  // The quilt is sown again row by row, boustrophedon: even rows left to right,
  // odd rows right to left, each row one pass at constant speed across the width.
  const sow = (list) => {
    const g = grid.getBoundingClientRect();
    const gw = Math.max(1, g.width);
    const byRow = new Map();
    list.forEach((c) => {
      const r = c.getBoundingClientRect();
      const top = Math.round(r.top - g.top);
      if (!byRow.has(top)) byRow.set(top, []);
      byRow.get(top).push([c, r.left - g.left, r.width]);
    });
    [...byRow.keys()].sort((a, b) => a - b).forEach((top, r) => {
      byRow.get(top).forEach(([c, x, w]) => {
        const start = r % 2 ? (gw - x - w) / gw : x / gw;
        anim(c, passIn(r), { duration: Math.max(40, (ROW_MS * w) / gw), delay: r * BAND + start * ROW_MS, easing: 'linear', fill: 'backwards' });
      });
    });
  };

  const apply = async (animate) => {
    const mine = ++run;
    const next = GALLERY.map(match);
    const before = shown.length;
    if (animate && !reduced) {
      anim(grid, passOut(0), { duration: 200, easing: 'linear', fill: 'forwards' });
      await wait(200);
      if (mine !== run) return;
    }
    cells.forEach((c, i) => { c.getAnimations().forEach((a) => a.cancel()); c.hidden = !next[i]; });
    shown = GALLERY.map((_, i) => i).filter((i) => next[i]);
    if (animate) sow(cells.filter((c) => !c.hidden));
    grid.getAnimations().forEach((a) => a.cancel());
    if (countEl) { if (animate) drill(countEl, before, shown.length); else countEl.textContent = String(shown.length); }
    if (wordEl) wordEl.textContent = word(shown.length);
    syncURL();
  };

  // filters: site.js already wired the plot rows; they tell us with "pick"
  let booting = true;
  rows.forEach((row) => row.addEventListener('pick', (e) => {
    state[row.dataset.galFilter] = e.detail.value;
    if (!booting) apply(true);
  }));
  try {
    const q = new URLSearchParams(location.search);
    rows.forEach((row) => {
      const v = q.get(row.dataset.galFilter);
      const i = v ? $$('.plot', row).findIndex((b) => b.dataset.value === v) : -1;
      if (i > 0 && row.plots) row.plots.select(i);
    });
  } catch (_) { /* no query: start with everything */ }
  booting = false;
  apply(false);

  initLightbox(grid, cells, () => shown);
}

// ── the lightbox: one drawing large, previous / next, keys, swipe ─────────
function initLightbox(grid, cells, visible) {
  const sheet = $('#gal-lightbox');
  if (!sheet) return;
  const L = (k) => sheet.querySelector(`[data-lb="${k}"]`);
  const stage = L('stage');
  let cur = -1;
  let art = null;

  const fill = (item) => {
    const place = destinationById(item.place);
    const season = GALLERY_SEASONS[item.season];
    L('title').textContent = item.title;
    L('tags').innerHTML = `<span class="tag ${THEME_TAG[item.theme] || 'tag-stubble'} lean-p">${GALLERY_THEMES[item.theme]}</span>`
      + `<span class="tag ${SEASON_TAG[item.season]} lean-p">${season.label}</span>`
      + `<span class="tag tag-forest lean-p">${item.kind === 'print' ? 'Planșă' : 'Vedere de sus'}</span>`;
    const m = item.kind === 'print' ? MODELS[item.print] : null;
    L('hand').textContent = m ? `${m.caption} · ${m.edition} · Lina, ${season.when}` : `Desenat de Lina, ${season.when}`;
    L('line').textContent = place ? place.line : '';
    const tours = toursAt(item.place);
    const toursEl = L('tours');
    toursEl.hidden = !tours.length;
    toursEl.innerHTML = tours.length
      ? `${tours.length === 1 ? 'Ne oprim aici în turul' : 'Ne oprim aici în tururile'} ${quoteList(tours.map((t) => `<a href="${ROOT}tururi/${t.slug}/">${esc(t.name)}</a>`))}.`
      : '';
    const link = L('link');
    link.href = `${ROOT}destinatii/#${item.place}`;
    L('link-label').textContent = place ? `Despre ${place.name}` : 'Toate destinațiile';
  };

  // dir: 1 next (the pass comes from the right), -1 previous, 0 on open
  const show = (i, dir = 0) => {
    const item = GALLERY[i];
    if (!item) return;
    cur = i;
    const list = visible();
    L('pos').textContent = String(Math.max(0, list.indexOf(i)) + 1);
    L('total').textContent = String(list.length);
    const holder = document.createElement('div');
    holder.innerHTML = artHTML(item, 'gal-lb-art', 'lean-t');
    const node = holder.firstElementChild;
    if (art) {
      // give the old canvas's bitmap back before it leaves the page
      art.querySelectorAll('canvas').forEach((cv) => { cv.width = 0; cv.height = 0; });
      art.remove();
    }
    stage.appendChild(node);
    art = node;
    initUI(stage);
    fill(item);
    if (dir) anim(stage, passIn(dir > 0 ? 1 : 0), { duration: 320, easing: 'linear' });
  };

  const step = (d) => {
    const list = visible();
    if (!list.length) return;
    const at = list.indexOf(cur);
    const n = list[((at < 0 ? 0 : at + d) + list.length) % list.length];
    show(n, d);
  };

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.gal-item');
    if (!b) return;
    show(+b.dataset.i, 0);
    openSheet(sheet);
  });
  L('prev').addEventListener('click', () => step(-1));
  L('next').addEventListener('click', () => step(1));

  // keys while open: arrows step, Tab stays inside the sheet
  document.addEventListener('keydown', (e) => {
    if (sheet.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); return; }
    if (e.key !== 'Tab') return;
    const f = $$('button, a[href]', sheet).filter((x) => !x.closest('[hidden]') && x.getClientRects().length);
    if (!f.length) return;
    const first = f[0]; const last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !sheet.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  });

  // swipe (touch, pen or a mouse drag): the drawing follows, then steps or springs back
  let pid = null; let sx = 0; let sy = 0;
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pid !== null) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY;
    try { stage.setPointerCapture(pid); } catch (_) { /* optional */ }
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !art) return;
    art.style.transform = `translateX(${((e.clientX - sx) * 0.35).toFixed(1)}px)`;
  });
  const release = (e, cancelled) => {
    if (e.pointerId !== pid) return;
    pid = null;
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    if (!art) return;
    const from = art.style.transform;
    art.style.transform = '';
    if (!cancelled && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    else if (from) anim(art, [{ transform: from }, { transform: 'translateX(0px)' }], { duration: BACK.duration, easing: BACK.easing });
  };
  stage.addEventListener('pointerup', (e) => release(e, false));
  stage.addEventListener('pointercancel', (e) => release(e, true));
  stage.addEventListener('lostpointercapture', (e) => release(e, true));

  // closed: focus the drawing the visitor ended on, and bring it into view
  new MutationObserver(() => {
    if (!sheet.hidden || cur < 0 || !cells[cur] || cells[cur].hidden) return;
    const b = cells[cur].querySelector('.gal-item');
    if (!b) return;
    b.focus({ preventScroll: true });
    b.scrollIntoView({ block: 'nearest' });
  }).observe(sheet, { attributes: true, attributeFilter: ['hidden'] });
}

// ══ Despre noi ══════════════════════════════════════════════════════════
const VAN_SPEED = 0.26;   // px per ms down the day track, constant
const VAN_TURN = 180;     // ms to turn the van round at a post
const VAN_ROAD = 90;      // px per s across the van's field
const ROAD_TURN = 0.6;    // s for the U-turn at the end of a pass
const vanAt = (y, up) => `translateY(${y.toFixed(1)}px) rotate(${up ? 180 : 0}deg)`;

// A day: five steps, the chosen one in crop, the van drives to its post at a
// constant speed, the panel beside shows the step. Plays itself once on arrival
// until the visitor picks a step.
function initDay() {
  const box = $('[data-day]');
  if (!box) return;
  const van = $('.van', box);
  const items = $$('.itinerary > li', box);
  const steps = items.map((li) => $('.day-step', li));
  const details = $$('.day-detail');
  if (!van || !items.length || steps.some((b) => !b)) return;
  let cur = 0; let y = 0; let up = false; let touched = false;
  const yOf = (i) => items[i].offsetTop;

  const select = (i) => {
    if (i === cur || !items[i]) return;
    const prev = cur; cur = i;
    items.forEach((li, k) => {
      if (k === i) li.dataset.now = 'true'; else delete li.dataset.now;
      const use = li.querySelector('.post use');
      if (use) use.setAttribute('href', `${ROOT}assets/icons/sprite.svg#${k === i ? 'post-now' : 'post'}`);
    });
    steps.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    cropPass(steps[prev], false);
    cropPass(steps[i], true);
    details.forEach((d, k) => { d.hidden = k !== i; });
    if (details[i]) anim(details[i], passIn(i > prev ? 1 : 0), { duration: 360, easing: 'linear' });
    // the van: turn round if it changes direction, then one straight run
    const to = yOf(i);
    const goUp = to < y;
    const run = Math.abs(to - y) / VAN_SPEED;
    const turn = goUp !== up ? VAN_TURN : 0;
    const kf = turn
      ? [{ transform: vanAt(y, up) }, { transform: vanAt(y, goUp), offset: turn / (turn + run) }, { transform: vanAt(to, goUp) }]
      : [{ transform: vanAt(y, up) }, { transform: vanAt(to, goUp) }];
    van.getAnimations().forEach((a) => a.cancel());
    anim(van, kf, { duration: turn + run, easing: 'linear' });
    y = to; up = goUp;
    van.style.transform = vanAt(y, up);
  };

  steps.forEach((b, i) => b.addEventListener('click', () => { touched = true; select(i); }));
  van.style.transform = vanAt(yOf(0), false);
  y = yOf(0);
  // a new width can rewrap the steps: put the van back on its post
  let width = box.clientWidth;
  new ResizeObserver(() => {
    if (box.clientWidth === width) return;
    width = box.clientWidth;
    van.getAnimations().forEach((a) => a.cancel());
    y = yOf(cur);
    van.style.transform = vanAt(y, up);
  }).observe(box);
  onEnter(box, async () => {
    for (let i = 1; i < items.length; i++) {
      await wait(2800);
      if (touched) return;
      select(i);
    }
  });
}

// The van: twelve seats standing as wheat; the stepper harvests one seat a
// person. Above it, the van crosses its field in passes and turns at the ends.
function initVan() {
  const field = $('[data-seats]');
  const box = $('[data-van-stepper]');
  const left = $('[data-seats-left]');
  if (field && box && left) {
    const seats = $$('i', field);
    const say = (n) => {
      const free = seats.length - n;
      if (!n) left.textContent = `Toate cele ${seats.length} locuri sunt libere.`;
      else if (!free) left.textContent = `Duba e plină: sunteți ${seats.length}.`;
      else left.innerHTML = `Rămân <b>${free}</b> ${free === 1 ? 'loc liber' : 'locuri libere'} pentru alți călători.`;
    };
    box.addEventListener('change', (e) => {
      if (!e.detail) return;
      const n = clamp(+e.detail.value || 0, 0, seats.length);
      const prev = clamp(+e.detail.prev || 0, 0, seats.length);
      seats.forEach((s, k) => s.classList.toggle('cut', k < n));
      const changed = n > prev ? seats.slice(prev, n) : seats.slice(n, prev);
      changed.forEach((s, k) => anim(s, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 160, delay: k * 30, easing: 'linear', fill: 'backwards' }));
      say(n);
    });
  }
  const road = $('[data-van-road]');
  const go = road && $('.van-go', road);
  if (!go) return;
  let x = 4; let dir = 1; let a = -90; let a0 = -90; let turning = 0;
  const draw = () => { go.style.transform = `translateX(${x.toFixed(1)}px) rotate(${a.toFixed(1)}deg)`; };
  draw();
  loop(road, (dt) => {
    const max = Math.max(4, road.clientWidth - 26);
    if (turning > 0) {
      turning = Math.max(0, turning - dt);
      a = a0 + 180 * (1 - turning / ROAD_TURN);
      if (!turning) { dir = -dir; a = (a0 + 180) % 360; }
    } else {
      x = clamp(x + dir * VAN_ROAD * dt, 4, max);
      if ((dir > 0 && x >= max) || (dir < 0 && x <= 4)) { a0 = a; turning = ROAD_TURN; }
    }
    draw();
  });
}

// In numbers: each count ticks up at the seed-drill rate when it arrives.
function initStats() {
  const box = $('[data-stats]');
  if (!box) return;
  onEnter(box, () => {
    $$('[data-drill]', box).forEach((n, i) => setTimeout(() => drill(n, +n.dataset.from || 0, +n.dataset.drill), i * 160));
  });
}

// Questions: a fallow parcel that a pass sows when it opens; the answer is
// ploughed in under it.
function initFaq() {
  $$('[data-faq] .faq-q').forEach((q, i) => {
    const panel = document.getElementById(q.getAttribute('aria-controls'));
    if (!panel) return;
    q.addEventListener('click', () => {
      const open = q.getAttribute('aria-expanded') !== 'true';
      q.setAttribute('aria-expanded', String(open));
      cropPass(q, open);
      panel.hidden = !open;
      if (open) anim(panel, passIn(i), { duration: 320, easing: 'linear', fill: 'backwards' });
    });
  });
}

const PAGE = document.body.dataset.page;
if (PAGE === 'galerie') initGallery();
if (PAGE === 'despre') { initDay(); initVan(); initStats(); initFaq(); }
