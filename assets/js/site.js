// Lina's Tour · site: everything every page shares, wired by data attributes.
// Page modules import { initUI, openSheet, closeSheet, sendPlay } when they need them.

import {
  reduced, ROOT, anim, wait, press, hold, toggle, radio, onEnter, clock, el, $, $$, icon,
  hex, ease, PASS, BAND, passIn, passOut, cropPass, cropRadio, drill, wobble,
} from './core.js';
import { initTiles } from './paint.js';
import { PHOTOS } from './data/photos.js';

// ── header: the current page is in crop; the menu is ploughed in band by band ──
function initHeader() {
  const page = document.body.dataset.page;
  $$('[data-nav]').forEach((a) => { if (a.dataset.nav === page) a.setAttribute('aria-current', 'page'); });
  const btn = $('.menu-btn'); const panel = $('.menu-bands');
  if (!btn || !panel) return;
  const bands = $$('.menu-band', panel);
  let open = false; let run = 0;
  const clear = () => bands.forEach((b) => b.getAnimations().forEach((a) => a.cancel()));
  const set = async (v) => {
    if (v === open) return;
    open = v; run += 1; const mine = run;
    btn.setAttribute('aria-expanded', String(v));
    btn.setAttribute('aria-label', v ? 'Închide meniul' : 'Meniu');
    clear();
    if (v) {
      panel.dataset.open = 'true';
      document.documentElement.style.overflow = 'hidden';
      bands.forEach((b, i) => anim(b, passIn(i), { duration: BAND, delay: i * BAND, easing: 'linear', fill: 'backwards' }));
      return;
    }
    bands.forEach((b, i) => anim(b, passOut(i), { duration: 60, delay: (bands.length - 1 - i) * 60, easing: 'linear', fill: 'both' }));
    await wait(bands.length * 60 + 20);
    if (mine !== run) return;
    panel.dataset.open = 'false';
    document.documentElement.style.overflow = '';
    clear();
  };
  press(btn, { tap: () => set(!open) });
  bands.forEach((b) => b.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { set(false); btn.focus(); } });
  matchMedia('(min-width: 981px)').addEventListener('change', (e) => { if (e.matches) set(false); });
}

// ── buttons ──────────────────────────────────────────────────────────────
// Loading → done: sown, grown, ripe, harvested with three bales. Resolves when done.
export async function sendPlay(btn, { done = 'Trimis · te contactăm azi', keep = false } = {}) {
  if (!btn || (btn.dataset.state && btn.dataset.state !== 'idle')) return false;
  const label = $('.btn-label', btn); const grow = $('.grow', btn); const harvest = $('.harvest', btn);
  const idle = label.textContent;
  btn.dataset.state = 'load'; btn.setAttribute('aria-busy', 'true'); label.textContent = 'Se trimite…';
  anim(grow, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: PASS, easing: 'linear' });
  anim(grow, [{ '--rw': '1px' }, { '--rw': '3px' }], { duration: 600, delay: PASS, easing: ease.out, fill: 'backwards' });
  anim(grow, [{ backgroundColor: hex('sprout') }, { backgroundColor: hex('wheat') }], { duration: 500, delay: PASS + 600, easing: 'linear', fill: 'both' });
  await wait(PASS + 1100);
  btn.dataset.state = 'done'; btn.removeAttribute('aria-busy'); label.textContent = btn.dataset.done || done;
  anim(harvest, [{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: PASS, easing: 'linear' });
  $$('.bale', harvest).forEach((b, i) => anim(b, [{ transform: 'translateX(-30px) rotate(-172deg)' }, { transform: 'translateX(0) rotate(0deg)' }], { duration: 220, delay: PASS + i * 70, easing: ease.inOut, fill: 'backwards' }));
  if (!keep) {
    wait(3600).then(() => { grow.getAnimations().forEach((a) => a.cancel()); btn.dataset.state = 'idle'; label.textContent = idle; });
  }
  return true;
}
// The inside of a send button, for markup written by script.
export const SEND_INNER = `<span class="grow" aria-hidden="true"></span><span class="harvest" aria-hidden="true"><svg class="bale" aria-hidden="true"><use href="${ROOT}assets/icons/sprite.svg#bale"/></svg><svg class="bale" aria-hidden="true"><use href="${ROOT}assets/icons/sprite.svg#bale"/></svg><svg class="bale" aria-hidden="true"><use href="${ROOT}assets/icons/sprite.svg#bale"/></svg></span>`;

function initButtons(root) {
  // standalone send buttons (not inside a form)
  $$('[data-send]', root).forEach((b) => { if (!b.closest('form')) press(b, { tap: () => sendPlay(b) }); });
  // hold to cancel: the poppy parcel is ploughed under in six bands, boustrophedon
  $$('[data-hold]', root).forEach((btn) => {
    const face = $('.face', btn); const label = $('.btn-label', btn);
    const hint = btn.parentElement.querySelector('.hold-hint');
    const idle = label.textContent; let locked = false;
    const bands = [0, 1, 2, 3, 4, 5].map((k) => face.insertBefore(el('i', { class: 'plough', style: `top:${(k * 100) / 6}%`, 'aria-hidden': 'true' }), label));
    const cut = (k, a) => (k % 2 ? `inset(0 0 0 ${(100 - a * 100).toFixed(1)}%)` : `inset(0 ${(100 - a * 100).toFixed(1)}% 0 0)`);
    const plough = (p) => bands.forEach((b, k) => { b.style.clipPath = cut(k, Math.max(0, Math.min(1, p * 6 - k))); });
    const turnBack = (p) => {
      const n = Math.ceil(p * 6);
      bands.forEach((b, k) => {
        if (k >= n) return;
        const from = cut(k, Math.max(0, Math.min(1, p * 6 - k)));
        b.style.clipPath = cut(k, 0);
        anim(b, [{ clipPath: from }, { clipPath: cut(k, 0) }], { duration: 60, delay: (n - 1 - k) * 60, easing: 'linear', fill: 'backwards' });
      });
    };
    hold(btn, {
      ms: 1400,
      progress: (p) => { if (!locked) plough(p); },
      cancel: (p) => { if (!locked) turnBack(p); },
      done: async () => {
        if (locked) return;
        locked = true; label.textContent = btn.dataset.done || 'Anulat'; if (hint) hint.style.visibility = 'hidden';
        btn.dispatchEvent(new CustomEvent('held', { bubbles: true }));
        await wait(2600);
        label.textContent = idle; if (hint) hint.style.visibility = ''; turnBack(1); locked = false;
      },
    });
  });
  // icon toggles: in crop when on
  $$('.toggle', root).forEach((b) => toggle(b, (on) => { cropPass(b.querySelector('.face') || b, on, 160); b.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { on } })); }, b.getAttribute('aria-pressed') === 'true'));
  // switches: a round bale rolls to the half that is on (distance / radius = 183°)
  $$('.switch', root).forEach((s) => {
    const bale = $('.bale', s);
    const off = { transform: 'translateX(0) rotate(0deg)' }; const on = { transform: 'translateX(32px) rotate(183deg)' };
    toggle(s, (v) => { anim(bale, v ? [off, on] : [on, off], { duration: 235, easing: ease.inOut }); s.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { on: v } })); }, s.getAttribute('aria-checked') === 'true');
  });
  // generic plot rows (filters, seasons, languages) that only need the crop change
  $$('[data-plots]', root).forEach((row) => {
    const items = $$('.plot', row);
    const initial = Math.max(0, items.findIndex((b) => b.getAttribute('aria-selected') === 'true' || b.getAttribute('aria-checked') === 'true'));
    const ctl = cropRadio(items, initial, row.dataset.plots === 'radio' ? 'radio' : 'tab', (i, prev, b) => row.dispatchEvent(new CustomEvent('pick', { bubbles: true, detail: { index: i, prev, value: b.dataset.value } })));
    row.plots = ctl;
  });
  // steppers: two keys round a number that ticks at the drill rate
  $$('[data-stepper]', root).forEach((box) => {
    const keys = $$('.key', box); const out = $('.stepper-num', box);
    const min = +(box.dataset.min || 1); const max = +(box.dataset.max || 12);
    let v = +(out.textContent || min);
    const input = box.querySelector('input[type="hidden"]');
    const paint = () => { keys[0].disabled = v <= min; keys[1].disabled = v >= max; if (input) input.value = String(v); };
    const go = (d) => {
      const next = Math.min(max, Math.max(min, v + d));
      if (next === v) return;
      drill(out, v, next);
      const prev = v; v = next; paint();
      box.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: v, prev } }));
    };
    press(keys[0], { tap: () => go(-1) });
    press(keys[1], { tap: () => go(1) });
    paint();
    box.stepper = { get value() { return v; }, set(n) { go(n - v); } };
  });
}

// ── forms: every field a seed row; a valid field grows a seedling ─────────
const RULES = {
  name: (v) => v.trim().length >= 2,
  contact: (v) => /\S+@\S+\.\S+/.test(v) || v.replace(/\D/g, '').length >= 6,
  date: (v) => v.trim().length >= 3,
  required: (v) => v.trim().length >= 1,
};
function initForms(root) {
  $$('form[data-form]', root).forEach((form) => {
    const fields = $$('.field[data-rule]', form);
    const check = (fd, loud) => {
      const inp = fd.querySelector('input, textarea');
      const ok = RULES[fd.dataset.rule] ? RULES[fd.dataset.rule](inp.value) : true;
      const was = fd.dataset.ok === 'true';
      fd.dataset.ok = String(ok);
      if (ok && !was) anim($('.field-ok', fd), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 600, easing: ease.out });
      if (loud || ok) { fd.dataset.err = String(!ok); inp.setAttribute('aria-invalid', String(!ok)); }
      return ok;
    };
    fields.forEach((fd) => {
      const inp = fd.querySelector('input, textarea');
      inp.addEventListener('input', () => check(fd, fd.dataset.err === 'true'));
      inp.addEventListener('blur', () => { if (inp.value.trim()) check(fd, true); });
    });
    // custom select: a stack of strip parcels, the chosen one in crop
    $$('[data-select]', form).forEach((sel) => {
      const btn = $('.select-btn', sel); const list = $('.select-list', sel); const opts = $$('.option', list);
      const valueEl = $('.select-value', btn); const input = sel.querySelector('input[type="hidden"]');
      let open = false;
      const setOpen = (v) => {
        open = v; btn.setAttribute('aria-expanded', String(v)); list.dataset.open = String(v);
        if (v) opts.forEach((o, i) => anim(o, [{ clipPath: i % 2 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: BAND, delay: i * BAND, easing: 'linear', fill: 'backwards' }));
      };
      press(btn, { tap: () => setOpen(!open) });
      const initial = Math.max(0, opts.findIndex((o) => o.getAttribute('aria-checked') === 'true'));
      sel.select = cropRadio(opts, initial, 'radio', (i, prev, o) => {
        valueEl.textContent = o.dataset.label || o.textContent.trim();
        if (input) input.value = o.dataset.value || '';
        setTimeout(() => setOpen(false), reduced ? 0 : 620);
        sel.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: o.dataset.value } }));
      });
    });
    // check boxes: sown, then in crop with a check
    $$('.check', form).forEach((ck) => {
      const input = ck.parentElement.querySelector('input[type="hidden"]');
      toggle(ck, (on) => { cropPass($('.check-frame', ck), on, 160); if (input) input.value = on ? 'da' : 'nu'; }, ck.getAttribute('aria-pressed') === 'true');
    });
    const submit = form.querySelector('[type="submit"]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (submit && submit.dataset.state === 'done') return;
      const bad = fields.filter((fd) => !check(fd, true));
      if (bad.length) { bad[0].querySelector('input, textarea').focus(); return; }
      const ok = await sendPlay(submit, { keep: true, done: submit && submit.dataset.done });
      if (!ok) return;
      await wait(PASS * 2);
      form.dataset.sent = 'true';
      const sent = form.querySelector('.form-sent');
      if (sent) { anim(sent, passIn(1), { duration: 420, easing: 'linear', fill: 'backwards' }); sent.focus({ preventScroll: false }); }
    });
  });
}

// ── now in Chișinău ──────────────────────────────────────────────────────
function initLive() {
  if (!$('[data-live]')) return;
  clock((info) => {
    $$('[data-live="time"]').forEach((n) => { n.textContent = info.time; });
    $$('[data-live="sun"]').forEach((n) => { n.textContent = info.sunLine; });
    $$('[data-live="season"]').forEach((n) => { n.textContent = info.season; });
  });
}

// ── sheets: drawers and dialogs ploughed in from the right ──────────────
let sheetOpen = null; let sheetReturn = null;
export function openSheet(sheet) {
  if (!sheet) return;
  if (sheetOpen && sheetOpen !== sheet) closeSheet(true);
  const scrim = document.querySelector('.sheet-scrim') || document.body.appendChild(el('div', { class: 'sheet-scrim', hidden: '' }));
  sheetReturn = document.activeElement;
  scrim.hidden = false; sheet.hidden = false; sheetOpen = sheet;
  document.documentElement.style.overflow = 'hidden';
  anim(sheet, [{ '--cl': '100%' }, { '--cl': '0%' }], { duration: 320, easing: 'linear' });
  anim(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'linear' });
  const first = sheet.querySelector('[data-sheet-close], button, a, input');
  if (first) first.focus({ preventScroll: true });
  if (!scrim.dataset.wired) { scrim.dataset.wired = '1'; scrim.addEventListener('click', () => closeSheet()); }
}
export function closeSheet(instant = false) {
  const sheet = sheetOpen; if (!sheet) return;
  const scrim = document.querySelector('.sheet-scrim');
  sheetOpen = null;
  const finish = () => { sheet.hidden = true; if (scrim) scrim.hidden = true; document.documentElement.style.overflow = ''; if (sheetReturn && sheetReturn.focus) sheetReturn.focus({ preventScroll: true }); };
  if (instant || reduced) { finish(); return; }
  anim(sheet, [{ '--cr': '0%' }, { '--cr': '100%' }], { duration: 240, easing: 'linear', fill: 'forwards' }).finished.then(() => { sheet.getAnimations().forEach((a) => a.cancel()); finish(); }, finish);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheetOpen) closeSheet(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-sheet-close]')) closeSheet(); });

// ── cookie consent: remembered in this browser only ──────────────────────
const CONSENT_KEY = 'linas-tour-consent';
function readConsent() { try { return JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null'); } catch (_) { return null; } }
function writeConsent(v) { try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ ...v, at: new Date().toISOString() })); } catch (_) { /* storage off: ask again next visit */ } }
function initCookie() {
  const box = $('.cookie');
  if (!box) return;
  const show = () => { box.hidden = false; anim(box, passIn(0), { duration: 420, easing: 'linear', fill: 'backwards' }); };
  if (!readConsent()) setTimeout(show, reduced ? 0 : 900);
  const prefs = $('#cookie-prefs', box);
  const set = (v) => { writeConsent(v); box.hidden = true; };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-consent]'); if (!b) return;
    const kind = b.dataset.consent;
    if (kind === 'all') set({ necessary: true, preferences: true, statistics: true });
    if (kind === 'none') set({ necessary: true, preferences: false, statistics: false });
    if (kind === 'manage' && prefs) { prefs.hidden = !prefs.hidden; b.setAttribute('aria-expanded', String(!prefs.hidden)); }
    if (kind === 'save' && prefs) set({ necessary: true, preferences: $('#ck-pref', box).getAttribute('aria-checked') === 'true', statistics: $('#ck-stat', box).getAttribute('aria-checked') === 'true' });
  });
  // the cookie policy page can reopen the banner
  $$('[data-open-consent]').forEach((b) => b.addEventListener('click', show));
}

// ── decorative passes: a rows band is drawn under a title when it arrives ──
function initPasses(root) {
  $$('[data-pass]', root).forEach((node, i) => {
    const band = node.querySelector('.band') || node.appendChild(el('span', { class: 'band rows-wheat', 'aria-hidden': 'true' }));
    onEnter(node, () => { anim(band, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'linear', fill: 'forwards' }); });
    if (reduced) band.classList.add('band-on');
    void i;
  });
}

// ── photographs: a slot shows its photograph when one exists, else its aerial tile or print ──
function initPhotos(root) {
  $$('[data-photo]', root).forEach((slot) => {
    const p = PHOTOS[slot.dataset.photo];
    if (!p) return;
    const img = el('img', { src: ROOT + p.src, alt: p.alt || '', loading: slot.dataset.eager ? 'eager' : 'lazy', decoding: 'async', width: String(p.w || 1600), height: String(p.h || 1200) });
    if (p.srcset) { img.setAttribute('srcset', p.srcset.map(([f, w]) => `${ROOT}${f} ${w}w`).join(', ')); img.setAttribute('sizes', slot.dataset.sizes || '(min-width: 1024px) 33vw, 100vw'); }
    slot.querySelectorAll('canvas').forEach((c) => c.remove());
    slot.prepend(img);
    slot.dataset.hasPhoto = 'true';
  });
}

// ── public: everything above for a root (pages call it for content they build) ──
export function initUI(root = document) {
  initTiles(root);
  initPhotos(root);
  initButtons(root);
  initForms(root);
  initPasses(root);
  if (root.querySelector('[data-print]')) import('./prints.js').then((m) => m.initPrints(root)).catch((err) => console.warn('[prints]', err));
}

initHeader();
initUI(document);
initLive();
initCookie();
$$('[data-year]').forEach((n) => { n.textContent = String(new Date().getFullYear()); });
// a little life in the lockup: the sun gives way when pressed
$$('.lockup').forEach((l) => l.addEventListener('pointerdown', () => { const s = l.querySelector('.lockup-sun'); if (s) wobble(s, { fn: 'rotate', amp: 14, hz: 2.4, zeta: 0.2, ms: 700 }); }));
void icon; void onEnter; void radio;
