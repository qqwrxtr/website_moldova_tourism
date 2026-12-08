// Tururi: the twelve cards filtered by duration and theme. A card that no longer
// matches leaves in one machine pass, the matches come back in boustrophedon, and
// the count ticks over like a seed drill. The filters live in the URL
// (?durata=o-zi&tema=vin), so a filtered list can be shared or linked to.

import { $, $$, anim, wait, drill, passIn, passOut, reduced, BAND, PASS } from '../core.js?v=cede9893';

const CARD_PASS = 420; // a pass across a card, ms (constant speed)
const PASS_SHORT = PASS;
const list = $('#lista');
const cells = list ? $$('.tour-cell', list) : [];
const rows = { durata: $('[data-filter="durata"]'), tema: $('[data-filter="tema"]') };
const countEl = $('[data-count]');
const wordEl = $('[data-count-word]');
const sayEl = $('[data-count-say]');
const empty = $('[data-empty]');
const sideReset = $('.filter-side [data-reset]');
const state = { durata: 'toate', tema: 'toate' };
let shown = cells.length;
let run = 0;
let resetting = false;

const valuesOf = (row) => (row ? $$('.plot', row).map((b) => b.dataset.value) : []);
const matches = (cell) => {
  const days = Number(cell.dataset.days) || 1;
  const themes = (cell.dataset.themes || '').split(/\s+/);
  const okDays = state.durata === 'toate' || (state.durata === 'o-zi' ? days === 1 : days > 1);
  const okTheme = state.tema === 'toate' || themes.includes(state.tema);
  return okDays && okTheme;
};
const stop = (node) => { node.getAnimations().forEach((a) => a.cancel()); delete node.dataset.leaving; };

function sayCount(n) {
  if (wordEl) wordEl.textContent = n === 1 ? 'tur' : 'tururi';
  if (sayEl) sayEl.textContent = n === 0 ? 'Niciun tur nu se potrivește cu filtrele alese.' : n === 1 ? 'Un singur tur se potrivește.' : `Se potrivesc ${n} tururi.`;
}

// Show the matching cards. animated: leave in one pass, then arrive one by one.
async function apply(animated) {
  const mine = ++run;
  const want = cells.map(matches);
  const n = want.filter(Boolean).length;
  if (countEl) drill(countEl, shown, n);
  shown = n;
  sayCount(n);
  if (sideReset) sideReset.hidden = state.durata === 'toate' && state.tema === 'toate';
  const leaving = cells.filter((c, i) => !c.hidden && !want[i]);
  if (animated && !reduced && leaving.length) {
    leaving.forEach((c, k) => {
      if (c.dataset.leaving) return;
      c.getAnimations().forEach((a) => a.cancel());
      c.dataset.leaving = '1';
      anim(c, passOut(k), { duration: CARD_PASS, easing: 'linear', fill: 'forwards' });
    });
    await wait(CARD_PASS);
    if (mine !== run) return;
  }
  const arriving = [];
  cells.forEach((c, i) => {
    if (want[i] && (c.hidden || c.dataset.leaving)) arriving.push(c);
    stop(c);
    c.hidden = !want[i];
  });
  if (empty) {
    const wasHidden = empty.hidden;
    empty.hidden = n > 0;
    if (animated && !n && wasHidden) anim(empty, [{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: PASS_SHORT, easing: 'linear', fill: 'backwards' });
  }
  if (animated) arriving.forEach((c, k) => anim(c, passIn(k), { duration: CARD_PASS, delay: k * BAND, easing: 'linear', fill: 'backwards' }));
}

// The filters in the address bar, without adding history entries.
function syncURL() {
  try {
    const u = new URL(window.location.href);
    ['durata', 'tema'].forEach((k) => { if (state[k] === 'toate') u.searchParams.delete(k); else u.searchParams.set(k, state[k]); });
    window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
  } catch (_) { /* an old browser keeps the filters on screen only */ }
}

function readURL() {
  let params;
  try { params = new URLSearchParams(window.location.search); } catch (_) { return; }
  Object.keys(rows).forEach((k) => {
    const v = params.get(k);
    const vals = valuesOf(rows[k]);
    const i = v ? vals.indexOf(v) : -1;
    if (i <= 0) return;
    state[k] = v;
    if (rows[k].plots) rows[k].plots.select(i);
  });
}

function resetAll() {
  resetting = true;
  Object.values(rows).forEach((r) => { if (r && r.plots) r.plots.select(0); });
  resetting = false;
  state.durata = 'toate';
  state.tema = 'toate';
  apply(true);
  syncURL();
  const first = rows.durata && $('.plot[aria-selected="true"]', rows.durata);
  if (first) first.focus({ preventScroll: true });
}

if (list && cells.length) {
  readURL();
  apply(false);
  Object.entries(rows).forEach(([k, row]) => {
    if (!row) return;
    row.addEventListener('pick', (e) => {
      if (resetting) return;
      state[k] = e.detail.value || 'toate';
      apply(true);
      syncURL();
    });
  });
  $$('[data-reset]').forEach((b) => b.addEventListener('click', resetAll));
}
