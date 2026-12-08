// Lina's Tour · Contact și rezervare. The price parcel follows the tour and the
// number of people (seed-drill counts); the chosen tour's departures can fill the
// date; ?tur=, ?loc= and &data= preset the form; the answer block repeats what was
// asked. The form itself (rules, select, stepper, send) is wired by site.js.

import '../site.js?v=cede9893';
import { $, $$, el, anim, drill, press, cropPass } from '../core.js?v=cede9893';
import { tourBySlug, durationLabel } from '../data/tours.js?v=cede9893';
import { destinationById } from '../data/destinations.js?v=cede9893';

// The questions under the form: a fallow parcel that goes in crop when open
// (the same parcels as the 20 questions of the guide, styled by ghid.css).
function initFaq() {
  $$('[data-faq]').forEach((list) => {
    $$('.faq-q', list).forEach((q) => {
      const a = document.getElementById(q.getAttribute('aria-controls') || '');
      if (!a) return;
      press(q, {
        tap: () => {
          const open = q.getAttribute('aria-expanded') !== 'true';
          q.setAttribute('aria-expanded', String(open));
          a.hidden = !open;
          cropPass(q.querySelector('.face'), open);
          if (open) anim(a, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'linear' });
        },
      });
    });
  });
}

const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
// 2026-12-12 → "12 decembrie 2026"; anything else → ''
function fmtIso(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  const y = +m[1]; const mo = +m[2]; const d = +m[3];
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCMonth() !== mo - 1) return '';
  return `${d} ${MONTHS[mo - 1]} ${y}`;
}
const eur = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const persons = (n) => (n === 1 ? 'o persoană' : n < 20 ? `${n} persoane` : `${n} de persoane`);
const seatsLabel = (n) => (n === 1 ? '1 loc' : `${n} locuri`);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function initBooking() {
  const form = $('form[data-form]');
  if (!form) return;
  const sel = $('[data-tour-select]', form);
  const tourInput = sel && sel.querySelector('input[type="hidden"]');
  const opts = sel ? $$('.option', sel) : [];
  const stepBox = $('[data-persons]', form);
  const dateInput = $('#f-date', form);
  const depPick = $('[data-dep-pick]', form); const depList = $('[data-dep-list]', form); const seatNote = $('[data-seat-note]', form);
  const msg = $('#f-msg', form);
  const langRow = $('[data-lang]', form);
  const langInput = langRow && langRow.parentElement.querySelector('input[name="limba"]');
  if (!sel || !tourInput || !stepBox || !dateInput) return;

  const state = { slug: tourInput.value, n: stepBox.stepper ? stepBox.stepper.value : 2, dep: null };

  // every option shows the tour's length and price straight from the data
  opts.forEach((o) => {
    const t = tourBySlug(o.dataset.value); const small = $('small', o);
    if (t && small) small.textContent = `${durationLabel(t)} · ${eur(t.price)} € de persoană`;
  });

  // ── the price parcel ──
  const P = {
    top: $('.price-top'), name: $('[data-price-name]'), meta: $('[data-price-meta]'),
    n: $('[data-price-n]'), each: $('[data-price-each]'), total: $('[data-price-total]'),
    say: $('[data-price-say]'), inc: $('[data-price-inc]'), incList: $('[data-price-inc-list]'),
  };
  const first = tourBySlug(state.slug);
  const shown = { n: state.n, each: first ? first.price : 0, total: first ? first.price * state.n : 0 };
  const renderPrice = (animate) => {
    const t = tourBySlug(state.slug);
    if (P.top) P.top.classList.toggle('is-custom', !t);
    if (!t) {
      if (P.name) P.name.textContent = 'Un tur doar pentru voi';
      if (P.meta) P.meta.textContent = 'Ne spui ce vreți să vedeți și câte zile aveți; traseul și prețul le stabilim împreună.';
      if (P.inc) P.inc.hidden = true;
      if (P.say) P.say.textContent = 'Un tur doar pentru voi: prețul îl stabilim împreună.';
      return;
    }
    const total = t.price * state.n;
    if (P.name) P.name.textContent = t.name;
    if (P.meta) P.meta.textContent = `${cap(durationLabel(t))} · pleacă ${t.departs} · cel mult ${t.group} persoane`;
    if (animate) {
      drill(P.n, shown.n, state.n);
      drill(P.each, shown.each, t.price, eur);
      drill(P.total, shown.total, total, eur);
    } else {
      if (P.n) P.n.textContent = String(state.n);
      if (P.each) P.each.textContent = eur(t.price);
      if (P.total) P.total.textContent = eur(total);
    }
    shown.n = state.n; shown.each = t.price; shown.total = total;
    if (P.incList) P.incList.replaceChildren(...t.includes.map((x) => { const li = el('li'); li.textContent = x; return li; }));
    if (P.inc) P.inc.hidden = false;
    if (P.say) P.say.textContent = `${persons(state.n)} × ${eur(t.price)} € = ${eur(total)} €.`;
  };

  // ── departures of the chosen tour ──
  const syncDeps = () => {
    if (depList) $$('.plot', depList).forEach((b) => {
      const on = b.dataset.iso === state.dep;
      if ((b.getAttribute('aria-pressed') === 'true') !== on) { b.setAttribute('aria-pressed', String(on)); cropPass(b, on); }
    });
    const t = tourBySlug(state.slug);
    const d = t && t.departures.find((x) => x.iso === state.dep);
    if (!seatNote) return;
    if (d && state.n > d.free) {
      seatNote.textContent = `Pe ${fmtIso(d.iso)} ${d.free === 1 ? 'mai e un singur loc' : `mai sunt ${d.free} locuri`}. Alege altă dată sau scrie-ne în mesaj și găsim o soluție.`;
      seatNote.hidden = false;
    } else seatNote.hidden = true;
  };
  const chooseDep = (d) => {
    state.dep = d.iso;
    dateInput.value = fmtIso(d.iso);
    dateInput.dispatchEvent(new Event('input', { bubbles: true }));
    syncDeps();
  };
  const renderDeps = () => {
    if (!depList || !depPick) return;
    const t = tourBySlug(state.slug);
    depList.replaceChildren();
    if (!t || !t.departures.length) { depPick.hidden = true; return; }
    t.departures.forEach((d) => {
      const b = el('button', { class: d.free <= 3 ? 'plot few' : 'plot', type: 'button', 'aria-pressed': 'false', 'data-iso': d.iso });
      b.append(el('span', { class: 'crop' }), document.createTextNode(d.label));
      const seats = el('b'); seats.textContent = seatsLabel(d.free);
      b.append(seats);
      b.setAttribute('aria-label', `${fmtIso(d.iso)}, ora ${d.time}, ${seatsLabel(d.free)} libere`);
      press(b, { tap: () => chooseDep(d) });
      depList.append(b);
    });
    depPick.hidden = false;
    syncDeps();
  };

  // ── listeners ──
  let booting = true;   // presets from the link land at once, without a count
  sel.addEventListener('change', (e) => {
    if (!e.detail || !e.detail.value) return;
    state.slug = e.detail.value;
    renderPrice(!booting);
    renderDeps();
  });
  stepBox.addEventListener('change', (e) => {
    if (!e.detail || typeof e.detail.value !== 'number') return;
    state.n = e.detail.value;
    renderPrice(true);
    syncDeps();
  });
  dateInput.addEventListener('input', () => {
    if (state.dep && dateInput.value.trim() !== fmtIso(state.dep)) { state.dep = null; syncDeps(); }
  });
  if (langRow && langInput) langRow.addEventListener('pick', (e) => { if (e.detail && e.detail.value) langInput.value = e.detail.value; });

  // the tour list closes with Escape or a tap outside it
  const selBtn = $('.select-btn', sel);
  const isOpen = () => selBtn && selBtn.getAttribute('aria-expanded') === 'true';
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { selBtn.click(); selBtn.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !sel.contains(e.target)) selBtn.click(); });

  // ── presets from the link: ?tur=<slug>&loc=<id>&data=<iso> ──
  const q = new URLSearchParams(location.search);
  const wanted = q.get('tur');
  if (wanted && sel.select) {
    const i = opts.findIndex((o) => o.dataset.value === wanted);
    if (i >= 0) sel.select.select(i);
  }
  const place = destinationById(q.get('loc') || '');
  if (place && msg && !msg.value.trim()) msg.value = `Aș vrea să ajungem și la ${place.name}.`;
  const iso = q.get('data') || '';
  if (fmtIso(iso)) {
    state.dep = iso;
    dateInput.value = fmtIso(iso);
    dateInput.dispatchEvent(new Event('input', { bubbles: true }));
  }
  renderPrice(false);
  renderDeps();
  booting = false;

  // ── the answer: what was asked, filled when the form is sent ──
  const sum = $('[data-sent-sum]', form);
  const fill = () => {
    if (!sum) return;
    const val = (name) => { const f = form.elements.namedItem(name); return f && 'value' in f ? String(f.value).trim() : ''; };
    const t = tourBySlug(state.slug);
    const lang = langRow && $('.plot[aria-checked="true"]', langRow);
    const rows = [
      ['Nume', val('nume')],
      ['Contact', val('contact')],
      ['Turul', t ? t.name : 'Un tur doar pentru voi'],
      ['Data', val('data')],
      ['Persoane', persons(state.n)],
      ['Limba', lang ? lang.textContent.trim() : val('limba')],
      ['Transfer', val('transfer') === 'da' ? 'Da, de la aeroport' : 'Nu'],
      ['Preț estimat', t ? `${state.n} × ${eur(t.price)} € = ${eur(t.price * state.n)} €` : 'Îl stabilim împreună'],
      ['Mesaj', val('mesaj')],
    ];
    sum.replaceChildren(...rows.filter((r) => r[1]).map(([k, v]) => {
      const row = el('div'); const dt = el('dt'); const dd = el('dd');
      dt.textContent = k; dd.textContent = v;
      if (k === 'Limba' && lang && lang.lang) dd.lang = lang.lang;
      row.append(dt, dd);
      return row;
    }));
  };
  form.addEventListener('submit', fill);

  // ── another request: the form comes back, with the details kept ──
  const again = $('[data-again]', form);
  if (again) {
    press(again, {
      tap: () => {
        const btn = form.querySelector('[type="submit"]');
        if (btn) {
          $$('.grow, .harvest, .bale', btn).forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
          btn.dataset.state = 'idle';
          const label = $('.btn-label', btn);
          if (label) label.textContent = 'Trimite cererea';
        }
        if (msg) msg.value = '';
        form.dataset.sent = 'false';
        const name = $('#f-name', form);
        if (name) { name.focus({ preventScroll: true }); form.scrollIntoView({ block: 'start' }); }
      },
    });
  }
}

initBooking();
initFaq();
