// Tradiții și gusturi: the UNESCO row, the scoarța woven in code, the altiță band,
// the dish filter, the calendar of the year and the crafts. Static content is in
// the HTML; this module only animates, weaves and switches.

import {
  reduced, anim, wait, onEnter, rand, hex, rgba, icon, press, chisinau, drill,
  BAND, PASS, passIn, passOut, $, $$,
} from '../core.js?v=cede9893';

const LINEAR = 'linear';

// An entry that plays when its trigger reaches the screen. Only blocks that start
// off screen are set back to their first frame; what is already in view stays
// complete. Reduced motion: nothing moves.
function onArrive(trigger, build, threshold = 0.2) {
  if (!trigger || reduced) return;
  const r = trigger.getBoundingClientRect();
  if (r.top < innerHeight && r.bottom > 0) return;
  const list = build().filter(Boolean);
  list.forEach((a) => a.pause());
  onEnter(trigger, () => list.forEach((a) => a.play()), { threshold });
}

// A raked parcel (lean-t) sown in one pass, its clip opening at constant speed;
// even passes run left to right, odd ones right to left.
function rakeIn(node, i, rk, delay = 0) {
  const done = `polygon(0 ${rk}px, 100% 0, 100% 100%, 0 100%)`;
  const from = i % 2
    ? `polygon(100% ${rk}px, 100% 0, 100% 100%, 100% 100%)`
    : `polygon(0 ${rk}px, 0 0, 0 100%, 0 100%)`;
  return anim(node, [{ clipPath: from }, { clipPath: done }], { duration: 420, delay, easing: LINEAR, fill: 'backwards' });
}

// The three numbers in the page head tick in at the seed-drill rate.
function headCounts() {
  $$('[data-drill]').forEach((b) => { const to = +b.dataset.drill; if (to > 0) drill(b, 0, to); });
}

// UNESCO: the six tall parcels arrive in boustrophedon passes, then each one's
// vertical rows are drawn down its long side.
function unesco() {
  const list = $('[data-unesco]');
  if (!list) return;
  const cells = $$('.un-cell', list);
  onArrive(list, () => cells.flatMap((c, i) => [
    anim(c, passIn(i), { duration: 420, delay: i * BAND, easing: LINEAR, fill: 'backwards' }),
    anim($('.un-rows', c), [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, delay: 420 + i * BAND, easing: LINEAR, fill: 'backwards' }),
  ]));
}

// Crafts: the intro parcel and the cards are sown one pass after another.
function crafts() {
  const grid = $('[data-crafts]');
  if (!grid) return;
  const more = grid.nextElementSibling;
  const items = [...$$(':scope > article', grid), ...(more ? $$(':scope > article', more) : [])];
  onArrive(grid, () => items.map((a, i) => rakeIn(a, i, a.classList.contains('craft-intro') ? 14 : 11, i * BAND)));
}

// ── the scoarța: a carpet drawn as a field of small square parcels ───────
// 51 × 37 cells on a forest ground: a border of stepped rhombi, a tree of life
// standing in a pot at the middle, two stepped roses on each side.
const CW = 51; const CH = 37;
const CX = (CW - 1) / 2; // 25

function carpetCells(seed) {
  const r = rand(seed);
  const g = new Array(CW * CH).fill(null);
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < CW && y < CH) g[y * CW + x] = c; };
  const [A, B] = r() < 0.5 ? ['poppy', 'sun'] : ['sun', 'poppy'];
  const period = r() < 0.5 ? 6 : 8;
  const half = period / 2;

  // the border: wheat lines at depth 1 and 5, a band of small rhombi between
  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      const ex = Math.min(x, CW - 1 - x); const ey = Math.min(y, CH - 1 - y);
      const d = Math.min(ex, ey);
      if (d === 1 || d === 5) { set(x, y, 'wheat'); continue; }
      if (d < 2 || d > 4) continue;
      if (ex <= 4 && ey <= 4) {                      // a corner square: one rhombus
        const m = Math.abs(ex - 3) + Math.abs(ey - 3);
        if (m === 0) set(x, y, 'chalk'); else if (m === 1) set(x, y, A);
        continue;
      }
      const onTop = ey === d;
      const u = onTop ? x - CX : y - (CH - 1) / 2;   // measured from the middle of the side
      const k = (((u + half) % period) + period) % period;
      const v = d - 3;
      const m = Math.abs(k - half) + Math.abs(v);
      if (m === 0) set(x, y, 'chalk');
      else if (m === 1) set(x, y, A);
      else if (k === 0 && v === 0) set(x, y, B);
    }
  }

  // the tree of life: a pot, a trunk, four pairs of stepped branches, a crown
  [[27, 4], [28, 3], [29, 2]].forEach(([y, w]) => { for (let dx = -w; dx <= w; dx++) set(CX + dx, y, 'wheat'); });
  set(CX, 28, A);
  for (let y = 12; y <= 26; y++) set(CX, y, 'vine');
  const levels = [[26, 7], [22, 6], [18, 5], [14, 3]];
  levels.forEach(([b, L0], i) => {
    const L = i < 3 && r() < 0.3 ? L0 - 1 : L0;
    const [arm, eye] = i % 2 ? [B, A] : [A, B];
    const m = Math.ceil(L / 2);
    [-1, 1].forEach((s) => {
      for (let k = 1; k <= L; k++) set(CX + s * k, b - k, 'vine');
      set(CX + s * (m + 1), b - m + 1, 'wheat');
      set(CX + s * (m - 1), b - m - 1, 'wheat');
      const fx = CX + s * L; const fy = b - L;
      set(fx - 1, fy, arm); set(fx + 1, fy, arm); set(fx, fy - 1, arm); set(fx, fy + 1, arm); set(fx, fy, eye);
    });
  });
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const m = Math.abs(dx) + Math.abs(dy);
      if (m <= 2) set(CX + dx, 9 + dy, m === 2 ? A : m === 1 ? B : 'chalk');
    }
  }

  // stepped roses: a rhombus laid over a square, petal tips and wheat shoulders
  const rose = (x0, y0, body, eye, tip) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const m = Math.abs(dx) + Math.abs(dy); const c = Math.max(Math.abs(dx), Math.abs(dy));
        let col = null;
        if (m === 0) col = 'chalk';
        else if (m === 1) col = eye;
        else if (c <= 2) col = body;
        else if (m <= 4) col = tip;
        else if (m === 5 && c === 3) col = 'wheat';
        if (col) set(x0 + dx, y0 + dy, col);
      }
    }
  };
  [11, CW - 1 - 11].forEach((x) => { rose(x, 12, A, B, 'wheat'); rose(x, 24, B, A, 'chalk'); });
  [11, CW - 1 - 11].forEach((x) => { set(x, 18, A); set(x - 1, 18, 'wheat'); set(x + 1, 18, 'wheat'); set(x, 17, 'wheat'); set(x, 19, 'wheat'); });

  // a sprinkle of single chalk stitches where the ground is empty all round
  if (r() < 0.6) {
    const free = (x, y) => !g[y * CW + x] && !g[y * CW + x - 1] && !g[y * CW + x + 1] && !g[(y - 1) * CW + x] && !g[(y + 1) * CW + x];
    for (let y = 8; y <= CH - 9; y += 4) for (let x = 9; x <= CW - 10; x += 4) if (free(x, y)) set(x, y, 'chalk');
  }
  return g;
}

// Paint the cells (or the bare loom when cells is null) at w × h device pixels.
function paintCarpet(g, w, h, cells) {
  g.fillStyle = hex('forest');
  g.fillRect(0, 0, w, h);
  const sx = w / CW; const sy = h / CH;
  if (!cells) {                                     // the warp, waiting for the weft
    g.fillStyle = rgba('chalk', 0.1);
    for (let x = 0; x < CW; x++) g.fillRect(Math.round((x + 0.5) * sx), 0, Math.max(1, Math.round(sx * 0.12)), h);
    return;
  }
  const gap = Math.max(1, Math.round(Math.min(sx, sy) * 0.14));
  const col = {};
  cells.forEach((c, i) => {
    if (!c) return;
    const x = i % CW; const y = Math.floor(i / CW);
    const x0 = Math.round(x * sx); const y0 = Math.round(y * sy);
    const x1 = Math.round((x + 1) * sx); const y1 = Math.round((y + 1) * sy);
    g.fillStyle = col[c] || (col[c] = hex(c));
    g.fillRect(x0, y0, Math.max(1, x1 - x0 - gap), Math.max(1, y1 - y0 - gap));
  });
}

// The loom: the finished carpet waits in an offscreen canvas and is revealed one
// row band at a time, bottom to top, each band in a pass of BAND ms, left to
// right then right to left (boustrophedon), a sun shuttle at the leading edge.
function mountCarpet(cv) {
  const btn = $('[data-weave]');
  const off = document.createElement('canvas');
  const g = cv.getContext('2d'); const og = off.getContext('2d');
  if (!g || !og) return;
  let seed = 1; let cells = carpetCells(seed);
  let state = reduced ? 'done' : 'loom';
  let want = false; let raf = 0; let t0 = 0; let w = 0; let h = 0;

  const full = () => { g.drawImage(off, 0, 0); };
  const busy = (on) => { if (btn) { if (on) btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy'); } };
  const frame = (now) => {
    raf = 0;
    const t = Math.max(0, now - t0);
    const k = Math.floor(t / BAND); const p = (t % BAND) / BAND;
    if (k >= CH) { state = 'done'; full(); busy(false); return; }
    paintCarpet(g, w, h, null);
    const rowH = h / CH;
    const top = Math.round((CH - k) * rowH);        // rows below this are woven
    if (top < h) g.drawImage(off, 0, top, w, h - top, 0, top, w, h - top);
    const y0 = Math.round((CH - 1 - k) * rowH); const bh = top - y0;
    const xe = Math.round(p * w); const ltr = k % 2 === 0;
    const sx = ltr ? 0 : w - xe;
    if (xe > 0 && bh > 0) g.drawImage(off, sx, y0, xe, bh, sx, y0, xe, bh);
    const sw = Math.max(3, Math.round((w / CW) * 0.9));
    g.fillStyle = hex('sun');
    g.fillRect(ltr ? Math.min(w - sw, xe) : Math.max(0, w - xe - sw), y0 - 1, sw, bh + 2);
    raf = requestAnimationFrame(frame);
  };
  const weave = () => {
    want = true;
    if (!w || !h) return;                            // sized later: the observer starts it
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (reduced) { state = 'done'; full(); return; }
    state = 'weaving'; busy(true);
    t0 = performance.now();
    raf = requestAnimationFrame(frame);
  };

  // one ResizeObserver: canvas pixels follow the box, the carpet is repainted to fit
  new ResizeObserver(() => {
    const r = cv.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = Math.round(r.width * dpr); const nh = Math.round(r.height * dpr);
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    cv.width = w; cv.height = h; off.width = w; off.height = h;
    paintCarpet(og, w, h, cells);
    if (state === 'done') full();
    else if (state === 'loom') { if (want) weave(); else paintCarpet(g, w, h, null); }
  }).observe(cv);

  if (!reduced) onEnter(cv, weave, { threshold: 0.3 });
  if (btn) {
    press(btn, {
      tap: () => {
        seed += 1;
        cells = carpetCells(seed * 7919 + 13);
        if (w && h) paintCarpet(og, w, h, cells);
        if (reduced) { if (w && h) full(); return; }
        weave();
      },
    });
  }
}

// ── the altiță: one 18 × 19 stitch repeat written into the SVG pattern ──
// Rows 0 and 18 are solid margins, 1 and 17 a checker, 3–15 the motif: a stepped
// rhombus with a second one inside and a poppy cross at its heart, then a cross
// with a small rhombus above and below it.
function altita() {
  const host = $('[data-altita]');
  if (!host) return;
  const [pf, pp] = $$('pattern path', host);
  if (!pf || !pp) return;
  const st = (x, y) => `M${x + 0.09} ${y + 0.09}h.82v.82h-.82z`;
  let df = ''; let dp = '';
  for (let x = 0; x < 18; x++) {
    df += st(x, 0) + st(x, 18);
    if (x % 2 === 0) df += st(x, 1) + st(x, 17);
  }
  for (let y = 0; y < 13; y++) {
    for (let x = 0; x < 18; x++) {
      const dx = x - 6; const dy = y - 6; const m = Math.abs(dx) + Math.abs(dy);
      const ex = x - 15; const ad = Math.abs(dy);
      if ((dx === 0 && Math.abs(dy) <= 1) || (dy === 0 && Math.abs(dx) <= 1)) dp += st(x, y + 3);
      else if (m === 6 || m === 3) df += st(x, y + 3);
      else if ((ex === 0 && ad <= 2) || (dy === 0 && Math.abs(ex) <= 2)) df += st(x, y + 3);
      else if (ad >= 4 && Math.abs(ex) + Math.abs(ad - 5) === 1) df += st(x, y + 3);
    }
  }
  pf.setAttribute('d', df);
  pp.setAttribute('d', dp);
  onArrive(host, () => [anim(host, passIn(0), { duration: 900, easing: LINEAR, fill: 'backwards' })]);
}

// ── la masă: the filter harvests the dishes that leave and sows the ones that come ──
function dishes() {
  const row = $('[data-dish-filter]'); const grid = $('#dish-grid');
  if (!row || !grid) return;
  const cells = $$('.dish-cell', grid); const count = $('[data-dish-count]');
  const match = (c, v) => v === 'toate' || (c.dataset.kind || '').split(' ').includes(v);
  let shown = cells.length; let run = 0;

  onArrive(grid, () => cells.flatMap((c, i) => [
    anim(c, passIn(i), { duration: PASS, delay: i * BAND, easing: LINEAR, fill: 'backwards' }),
    anim($('.band', c), [{ clipPath: i % 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, delay: PASS + i * BAND, easing: LINEAR, fill: 'backwards' }),
  ]), 0.1);

  row.addEventListener('pick', async (e) => {
    const v = e.detail.value;
    const mine = ++run;
    const leaving = cells.filter((c) => !c.hidden && !match(c, v));
    const coming = cells.filter((c) => c.hidden && match(c, v));
    const next = cells.filter((c) => match(c, v)).length;
    if (count) drill(count, shown, next);
    shown = next;
    leaving.forEach((c, i) => anim(c, passOut(i), { duration: PASS, easing: LINEAR, fill: 'forwards' }));
    if (leaving.length) await wait(PASS + 20);
    if (mine !== run) return;
    cells.forEach((c) => {
      c.getAnimations().forEach((a) => a.cancel());
      $$('.band', c).forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
      c.hidden = !match(c, v);
    });
    coming.forEach((c, i) => anim(c, passIn(i), { duration: PASS, delay: Math.min(i, 6) * BAND, easing: LINEAR, fill: 'backwards' }));
  });
}

// ── calendarul anului: what each month holds (research.md, section C) ────
// d: the day(s) shown in the date column, or ic: an icon when the date moves.
const SEASON = ['Iarnă', 'Iarnă', 'Primăvară', 'Primăvară', 'Primăvară', 'Vară', 'Vară', 'Vară', 'Toamnă', 'Toamnă', 'Toamnă', 'Iarnă'];
const LIBER = 'Zi liberă oficială.';
const MONTHS = [
  { name: 'Ianuarie', items: [
    { d: '1', t: 'Anul Nou', p: `${LIBER} Copiii și tinerii umblă cu Semănatul, urarea de Anul Nou, iar mai ales în sud-vest, cu Sorcova.` },
    { d: '7–8', t: 'Crăciunul pe stil vechi', p: 'Nașterea lui Isus Hristos. Ambele zile sunt libere oficial, iar colindele se cântă din nou, ca în decembrie.' },
    { d: '14', t: 'Anul Nou pe stil vechi', p: 'Obiceiurile de iarnă se țin pe ambele calendare, așa că urările de Anul Nou se mai fac o dată.' },
  ], note: ['snow', 'Cea mai rece lună: la Chișinău, în medie −1,8 °C. Maximele trec doar puțin de zero, în jur de 1,1 °C.'] },
  { name: 'Februarie', items: [], note: ['snow', 'Nicio sărbătoare mare în calendar. Zăpada e cel mai probabilă din decembrie până în februarie, dar la Chișinău nu e garantată.'] },
  { name: 'Martie', items: [
    { d: '1', t: 'Mărțișorul', p: 'Nu e zi liberă. Oamenii fac, dăruiesc și poartă un șnur roșu și alb, pe care îl dezleagă când văd primul pom înflorit, o rândunică sau o barză.', tag: 'UNESCO 2017' },
    { d: '8', t: 'Ziua internațională a femeii', p: LIBER },
  ] },
  { name: 'Aprilie', items: [
    { d: '16–17', t: 'Paștele, în 2028', p: 'Paștele ortodox își schimbă data de la un an la altul. În 2028, duminica și lunea de Paști cad pe 16 și 17 aprilie, ambele zile libere.' },
    { d: '24', t: 'Paștele Blajinilor, în 2028', p: 'Lunea de la o săptămână după Paști, zi liberă. Se mănâncă și atunci pască.' },
  ], note: ['leaf', 'Din aprilie până în octombrie e sezonul bun pentru Orheiul Vechi și satul Butuceni.'] },
  { name: 'Mai', items: [
    { d: '1', t: 'Ziua solidarității oamenilor muncii', p: LIBER },
    { d: '2–3', t: 'Paștele, în 2027', p: 'Duminica și lunea de Paști sunt zile libere. Pasca se sfințește în noaptea Învierii și se mănâncă în primele zile de Paști.' },
    { d: '9', t: 'Ziua Victoriei și a comemorării eroilor · Ziua Europei', p: LIBER },
    { d: '10', t: 'Paștele Blajinilor, în 2027', p: 'Lunea de la o săptămână după Paști, zi liberă. Se mănâncă și atunci pască.' },
  ], note: ['leaf', 'Mai și iunie sunt cele mai bune luni pentru natură; primăvara, la lacul Beleu e migrația păsărilor.'] },
  { name: 'Iunie', items: [
    { d: '1', t: 'Ziua Internațională a Copilului', p: LIBER },
  ] },
  { name: 'Iulie', items: [], note: ['sun', 'Nicio sărbătoare mare în calendar. E cea mai caldă lună: la Chișinău, maximele sunt în medie de 28,4 °C.'] },
  { name: 'August', items: [
    { d: '27', t: 'Ziua Independenței', p: `${LIBER} Amintește Declarația de Independență din 27 august 1991.` },
    { d: '31', t: 'Ziua Limbii Române', p: `${LIBER} Amintește 31 august 1989, când limba a devenit prin lege limbă de stat și a revenit la grafia latină. Sărbătoare națională din 23 iunie 1990, s-a numit „Limba noastră” până la legea din 2023.` },
  ] },
  { name: 'Septembrie', items: [], note: ['grapes', 'Nicio sărbătoare mare în calendar, dar e luna culesului: septembrie și octombrie sunt cele mai bune pentru vin, iar la lacul Beleu e migrația de toamnă.'] },
  { name: 'Octombrie', items: [
    { ic: 'wine', t: 'Ziua Națională a Vinului', p: 'În prima sâmbătă și duminică din octombrie, după cules, în Piața Marii Adunări Naționale din Chișinău și la crame din toată țara. Nu e zi liberă, e o sărbătoare, ținută din 2002. În 2026 a fost pe 3–4 octombrie; după aceeași regulă, în 2027 ar cădea pe 2–3 octombrie.' },
    { d: '14', t: 'Hramul Chișinăului', p: 'Zi nelucrătoare doar în municipiul Chișinău, stabilită printr-o decizie a Primăriei din 2002. Data coincide cu Acoperământul Maicii Domnului.' },
  ] },
  { name: 'Noiembrie', items: [], note: ['barrel', 'Nicio sărbătoare mare în calendar. Cramele te primesc tot anul: la Cricova, sub pământ, sunt între 10 și 14 °C.'] },
  { name: 'Decembrie', items: [
    { d: '24', t: 'Ajunul Crăciunului: colindatul', p: 'Cete de flăcăi merg din casă în casă cu colinde; gazdele le dau daruri rituale și bani, iar pentru fetele nemăritate se cântă colinde anume. Colindătorii primesc colaci mari, împodobiți cu lână roșie. Copiii umblă cu „Colindeț” și cu „Steaua”.', tag: 'UNESCO 2013' },
    { d: '25', t: 'Crăciunul pe stil nou', p: 'Zi liberă oficială, prin legea din 2013.' },
    { d: '31', t: 'Ajunul Anului Nou, de Sfântul Vasile', p: 'Copiii umblă cu Plugușorul, bărbații cu Plugul mare. Cetele de flăcăi joacă Capra și Ursul la casele gazdelor; mai sunt Căluțul și Malanca.' },
  ], note: ['snow', 'Zăpada e cel mai probabilă din decembrie până în februarie, dar la Chișinău nu e garantată.'] },
];

function monthHTML(i, isNow) {
  const m = MONTHS[i];
  const items = m.items.map((it) => `<li class="cal-item"><span class="cal-date display-wide">${it.d || icon(it.ic)}</span><div class="cal-text"><h4 class="cal-title">${it.t}</h4><p>${it.p}</p>${it.tag ? `<span class="tags"><span class="tag tag-vine lean-p">${it.tag}</span></span>` : ''}</div></li>`).join('');
  const now = isNow ? '<span class="tags cal-now"><span class="tag tag-sun lean-p">Luna aceasta</span></span>' : '';
  return `<div class="cal-head"><p class="eyebrow m-0">${SEASON[i]}</p><h3 class="cal-month display">${m.name}</h3>${now}</div>`
    + (items ? `<ul class="cal-list" role="list">${items}</ul>` : '')
    + (m.note ? `<p class="cal-note">${icon(m.note[0])}<span>${m.note[1]}</span></p>` : '');
}

// The strip is a radio row (site.js wires it from data-plots="radio": arrows,
// roving tabindex, the crop pass). Here: the current month gets the sun dot and
// opens first; a pick lays the month's details in with a pass in its direction.
function calendar() {
  const row = $('[data-cal]'); const panel = $('[data-cal-panel]');
  if (!row || !panel) return;
  const months = $$('.month', row);
  if (months.length !== 12) return;
  const now = chisinau().month - 1;
  const cur = months[now];
  cur.insertAdjacentHTML('beforeend', '<span class="month-now" aria-hidden="true"></span>');
  const sr = $('.sr-only', cur);
  if (sr) sr.textContent += ', luna aceasta';

  const show = (i, dir) => {
    panel.innerHTML = monthHTML(i, i === now);
    if (dir !== null) anim(panel, passIn(dir), { duration: 420, easing: LINEAR, fill: 'backwards' });
  };
  row.addEventListener('pick', (e) => {
    const { index, prev } = e.detail;
    if (index < 0 || index > 11) return;
    show(index, index > prev ? 0 : 1);
  });
  const ctl = row.plots;
  if (ctl && ctl.index !== now) ctl.select(now);      // fires pick, which fills the panel
  else show(now, null);

  onArrive(row, () => months.map((m, i) => {
    m.classList.add('pass-l');
    const a = anim(m, passIn(i), { duration: PASS, delay: i * BAND, easing: LINEAR, fill: 'backwards' });
    if (a) a.finished.then(() => m.classList.remove('pass-l'), () => m.classList.remove('pass-l'));
    return a;
  }));
}

headCounts();
unesco();
const carpet = $('[data-carpet]');
if (carpet) mountCarpet(carpet);
altita();
dishes();
calendar();
crafts();

