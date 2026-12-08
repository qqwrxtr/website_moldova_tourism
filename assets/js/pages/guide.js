// Lina's Tour · Ghid practic. The section nav follows the reader, the four
// temperature parcels go in crop, the language shares are drilled in, the
// packing list is remembered in this browser, and the question parcels open.
// The contact page has its own, smaller copy of the question parcels.

import '../site.js?v=552e91da';
import { reduced, anim, tween, press, toggle, onEnter, cropPass, drill, chisinau, $, $$, PASS, BAND } from '../core.js?v=552e91da';

const MINUS = '−';
// tenths of a degree or a percent, written the Romanian way: −4,2
const tenth = (v) => `${v < 0 ? MINUS : ''}${(Math.abs(v) / 10).toFixed(1).replace('.', ',')}`;

// ── questions: a fallow parcel that goes in crop when open ───────────────
export function initFaq(root = document) {
  $$('[data-faq]', root).forEach((list) => {
    if (list.dataset.faqWired) return;
    list.dataset.faqWired = '1';
    const items = $$('.faq-q', list)
      .map((q) => ({ q, a: document.getElementById(q.getAttribute('aria-controls') || '') }))
      .filter((it) => it.a);
    const isOpen = (it) => it.q.getAttribute('aria-expanded') === 'true';
    const set = (it, open, quiet = false) => {
      if (isOpen(it) === open) return;
      it.q.setAttribute('aria-expanded', String(open));
      it.a.hidden = !open;
      if (!quiet) {
        cropPass(it.q.querySelector('.face'), open);
        if (open) anim(it.a, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'linear' });
      }
      list.dispatchEvent(new CustomEvent('faq', { detail: { open } }));
    };
    items.forEach((it) => press(it.q, { tap: () => set(it, !isOpen(it)) }));

    // "open all": one pass per question, top to bottom
    const all = list.id ? $(`[data-faq-all][aria-controls="${list.id}"]`, root) : null;
    if (all) {
      const label = $('.track-label', all);
      const sync = () => {
        const every = items.length > 0 && items.every(isOpen);
        if (label) label.textContent = every ? 'Închide toate' : 'Deschide toate';
        all.setAttribute('aria-expanded', String(every));
      };
      press(all, {
        tap: () => {
          const open = !items.every(isOpen);
          items.forEach((it, i) => setTimeout(() => set(it, open), reduced ? 0 : i * (BAND / 2)));
        },
      });
      list.addEventListener('faq', sync);
      sync();
    }

    // a link to one question (#q-7 or #a-7) opens it
    let hash = '';
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch (_) { hash = location.hash.slice(1); }
    const hit = items.find((it) => it.q.id === hash || it.a.id === hash);
    if (hit) set(hit, true, true);
  });
}

// ── the section nav: the section being read is in crop ───────────────────
function initNav() {
  const bar = $('[data-guide-nav]');
  if (!bar) return;
  const pairs = $$('a.plot', bar)
    .map((a) => ({ a, sec: document.getElementById((a.getAttribute('href') || '').slice(1)) }))
    .filter((p) => p.sec);
  if (!pairs.length) return;
  let cur = -1;
  const centre = (a) => {
    if (bar.scrollWidth <= bar.clientWidth + 2) return;
    const br = bar.getBoundingClientRect(); const ar = a.getBoundingClientRect();
    const left = bar.scrollLeft + (ar.left - br.left) - (br.width - ar.width) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: reduced ? 'auto' : 'smooth' });
  };
  const pick = (i) => {
    if (i === cur) return;
    const prev = cur; cur = i;
    pairs.forEach((p, k) => { if (k === i) p.a.setAttribute('aria-current', 'location'); else p.a.removeAttribute('aria-current'); });
    if (prev >= 0) cropPass(pairs[prev].a, false);
    if (i >= 0) { cropPass(pairs[i].a, true); centre(pairs[i].a); }
  };
  let queued = false;
  const measure = () => {
    queued = false;
    const line = bar.getBoundingClientRect().bottom + 40;
    let i = -1;
    pairs.forEach((p, k) => { if (p.sec.getBoundingClientRect().top <= line) i = k; });
    // at the very bottom of the page the last section is the one being read
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) i = pairs.length - 1;
    pick(i);
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(measure); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  measure();
}

// ── Chișinău temperatures, 1991–2020 (research.md, section B), in tenths ──
const MONTHS = [
  { name: 'Ianuarie', hi: 11, lo: -42, line: 'Cea mai rece lună. Zăpada vine cel mai probabil între decembrie și februarie, dar la Chișinău nu e garantată.' },
  { name: 'Aprilie', hi: 164, lo: 63, line: 'Primăvara se deschid pădurile, iar la lacul Beleu începe migrația păsărilor.' },
  { name: 'Iulie', hi: 284, lo: 179, line: 'Vara plină. Sub pământ, în galeriile de la Cricova, rămân între 10 și 14 °C: ia o haină.' },
  { name: 'Octombrie', hi: 155, lo: 71, line: 'Luna vinului: Ziua Națională a Vinului se ține în primul weekend din octombrie, după cules.' },
];
// the month on the chart closest to today in Chișinău (1 = January)
const NEAREST = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0];

function initTemps() {
  const chart = $('[data-temps]'); const row = $('[data-temps-pick]');
  if (!chart || !row || !row.plots) return;
  const cols = $$('.tc', chart);
  // one clip rectangle per column, in the same order: the vine layer is sown through it
  const rects = $$('defs rect', chart);
  if (rects.length !== cols.length) return;
  const X = rects.map((r) => +r.getAttribute('x'));
  const W = 46;
  const runs = rects.map(() => 0);
  const sow = (k) => {
    const run = ++runs[k];
    rects[k].setAttribute('x', String(X[k]));
    tween(PASS, (p) => { if (runs[k] === run) rects[k].setAttribute('width', (W * p).toFixed(2)); });
  };
  const reap = (k) => {
    const run = ++runs[k];
    tween(PASS, (p) => {
      if (runs[k] !== run) return;
      rects[k].setAttribute('x', (X[k] + W * p).toFixed(2));
      rects[k].setAttribute('width', (W * (1 - p)).toFixed(2));
    });
  };
  const hi = $('#t-hi'); const lo = $('#t-lo'); const month = $('#t-month'); const line = $('#t-line'); const say = $('#t-say');
  const show = (i, prev) => {
    const m = MONTHS[i]; const p = MONTHS[prev] || m;
    if (!m) return;
    cols.forEach((c, k) => { c.dataset.on = String(k === i); });
    if (prev !== i && prev >= 0) reap(prev);
    sow(i);
    drill(hi, p.hi, m.hi, tenth);
    drill(lo, p.lo, m.lo, tenth);
    if (month) month.textContent = m.name;
    if (line) line.textContent = m.line;
    if (say) say.textContent = `${m.name}: maxima medie ${tenth(m.hi)} °C, minima medie ${tenth(m.lo)} °C.`;
  };
  row.addEventListener('pick', (e) => show(e.detail.index, e.detail.prev));
  // the parcels themselves can be picked with a pointer; the keyboard uses the row
  cols.forEach((c, i) => c.addEventListener('click', () => row.plots.select(i)));
  const now = NEAREST[chisinau().month] ?? 0;
  if (now !== row.plots.index) row.plots.select(now);
}

// ── languages: each share is sown at the same speed, its number drilled ──
function initLangs() {
  const box = $('[data-lang-bars]');
  if (!box) return;
  onEnter(box, () => {
    $$('.lang-bar', box).forEach((bar, i) => {
      const fill = $('.lang-fill', bar); const num = $('b[data-to]', bar);
      if (!fill || !num) return;
      const share = parseFloat(fill.style.getPropertyValue('--w')) || 50;
      anim(fill, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: Math.round(share * 9), delay: i * BAND, easing: 'linear', fill: 'backwards' });
      drill(num, 0, +num.dataset.to, (v) => `${tenth(v)}%`);
    });
  });
}

// ── the packing list, remembered in this browser ─────────────────────────
const BAG_KEY = 'linas-tour-bagaj';
// the list is a preference: it is not kept when the visitor turned preferences off
function prefsRefused() {
  try { const c = JSON.parse(localStorage.getItem('linas-tour-consent') || 'null'); return !!c && c.preferences === false; } catch (_) { return false; }
}
function loadBag() {
  if (prefsRefused()) return [];
  try { const v = JSON.parse(localStorage.getItem(BAG_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; }
}
function saveBag(keys) {
  try {
    if (prefsRefused() || !keys.length) localStorage.removeItem(BAG_KEY);
    else localStorage.setItem(BAG_KEY, JSON.stringify(keys));
  } catch (_) { /* storage off: the list lives for this visit only */ }
}

function initBag() {
  const list = $('[data-bag]');
  if (!list) return;
  const checks = $$('.check', list);
  const n = $('#bag-n'); const total = $('#bag-total');
  if (total) total.textContent = String(checks.length);
  const saved = new Set(loadBag());
  let count = 0;
  const packed = () => checks.filter((ck) => ck.getAttribute('aria-pressed') === 'true').map((ck) => ck.dataset.key);
  const update = () => {
    const keys = packed();
    if (n) drill(n, count, keys.length);
    count = keys.length;
    saveBag(keys);
  };
  const ctl = checks.map((ck) => toggle(ck, (on) => { cropPass($('.check-frame', ck), on, 160); update(); }, saved.has(ck.dataset.key)));
  count = packed().length;
  if (n) n.textContent = String(count);
  const reset = $('[data-bag-reset]');
  if (reset) {
    press(reset, {
      tap: () => {
        ctl.forEach((c, i) => { if (c && c.on) { c.set(false); cropPass($('.check-frame', checks[i]), false, 160); } });
        update();
      },
    });
  }
}

initNav();
initTemps();
initLangs();
initBag();
initFaq(document);
