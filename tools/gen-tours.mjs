#!/usr/bin/env node
// Writes one page per tour, tururi/<slug>/index.html, from assets/js/data/tours.js
// and destinations.js. The @head/@header/@footer blocks stay empty: the assembler
// fills them. Re-runnable.   node tools/gen-tours.mjs
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';
import { TOURS, TOUR_THEMES, durationLabel } from '../assets/js/data/tours.js';
import { DESTINATIONS, THEME_TAG, destinationById, kmLabel } from '../assets/js/data/destinations.js';

const here = path.dirname(url.fileURLToPath(import.meta.url));
const SITE = path.resolve(here, '..');
const R = '../../';
const SPRITE = `${R}assets/icons/sprite.svg`;

// ── helpers ──────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The title's longest word in em of Anybody 900 at wdth 130: about .9em a letter at
// most (Moldova .88, Duruitoarea, .81). .tour-h1 sizes itself so that word fits.
const fitEm = (s) => Math.max(...String(s).split(/\s+/).map((w) => Math.ceil(w.length * 9) / 10), 5);
const use = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="${SPRITE}#${id}"/></svg>`;
const pad2 = (n) => String(n).padStart(2, '0');
const WEEKDAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
const MONTHS = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const dayOf = (iso, plus = 0) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + plus); return d; };
const longDate = (d, year = false) => `${WEEKDAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${year ? ` ${d.getUTCFullYear()}` : ''}`;
const seatsWord = (n) => (n === 1 ? 'un loc liber' : `${n} locuri libere`);
const nightsWord = (n) => (n === 1 ? 'o noapte' : `${n} nopți`);
// „sâmbăta, …” → the day as a tag („Sâmbătă”); „duminica” reads „în fiecare duminică” in a sentence.
const DAY_TAG = { 'sâmbăta': 'Sâmbătă', duminica: 'Duminică', vinerea: 'Vineri', joia: 'Joi' };
const firstPart = (s) => { const f = s.split(',')[0].trim(); return DAY_TAG[f] || f[0].toUpperCase() + f.slice(1); };
const departsText = (s) => s.replace(/^duminica\b/, 'în fiecare duminică');
const lastTime = (t) => { const items = t.dayPlan ? t.dayPlan[t.dayPlan.length - 1].items : t.itinerary; return items[items.length - 1][0]; };
const themeTag = (k) => `<span class="tag ${THEME_TAG[k] || 'tag-stubble'} lean-p">${esc(TOUR_THEMES[k])}</span>`;
const isWalk = (t) => t.stops.length === 1 && t.stops[0] === 'chisinau';
const stopsWord = (t) => (isWalk(t) ? 'pe jos' : `${t.stops.length} ${t.stops.length === 1 ? 'oprire' : 'opriri'}`);

// The fact tags a card carries: durata, ore or nopți, ziua plecării.
function factTags(t) {
  const a = t.days > 1 ? `${t.days} zile` : t.hours <= 5 ? 'Jumătate de zi' : '1 zi';
  const b = t.days > 1 ? nightsWord(t.nights) : `${t.hours} ore`;
  return [a, b, firstPart(t.departs)].map((x) => `<span class="tag tag-stubble lean-p">${esc(x)}</span>`).join('');
}

// A tour card (the same markup as tururi/index.html), paths from a tour page.
function card(t, n) {
  const id = `alt-${t.slug}`;
  return `<li class="tour-cell">
  <article class="tour-card hedge hedge-r hedge-4 aerial-hover" aria-labelledby="${id}">
    <div class="face lean-r"><span class="fallow-r"></span>
      <span class="tour-pic aerial" data-photo="${t.photo}"><span class="cloud" aria-hidden="true"></span><span class="survey">Nr. ${pad2(n)} · ${esc(stopsWord(t))}</span></span>
      <div class="tour-body">
        <span class="tags">${factTags(t)}</span>
        <h3 class="tour-name" id="${id}"><a href="../${t.slug}/">${esc(t.name)}</a></h3>
        <p class="tour-inc">${esc(t.short)}</p>
        <div class="tour-foot">
          <p class="tour-price"><span>de la</span><b>${t.price} €</b><span>de persoană</span></p>
          <a class="hedge hedge-r btn btn-sun btn-sm" href="${R}contact/?tur=${t.slug}"><span class="face lean-r"><span class="btn-label">Rezervă</span><span class="band rows-sown" aria-hidden="true"></span></span></a>
        </div>
        <a class="track" href="../${t.slug}/"><span class="track-label">${t.days > 1 ? 'Vezi zilele pas cu pas' : 'Vezi ziua pas cu pas'}</span><span class="track-run" aria-hidden="true"></span></a>
      </div>
    </div>
  </article>
</li>`;
}

// Two other tours, by shared theme first, then by nearness in the list.
function others(t) {
  const i0 = TOURS.indexOf(t);
  return TOURS.map((o, i) => ({ o, i, s: o.themes.filter((k) => t.themes.includes(k)).length }))
    .filter((x) => x.o !== t)
    .sort((a, b) => b.s - a.s || Math.abs(a.i - i0) - Math.abs(b.i - i0) || a.i - b.i)
    .slice(0, 2);
}

// One itinerary list: posts, the van at the first stop.
function itinerary(items, label) {
  const rows = items.map(([time, text], i) => `    <li${i === 0 ? ' data-now="true"' : ''}>${i === 0 ? use('van-top', 'van') : ''}${use(i === 0 ? 'post-now' : 'post', 'post')}<span class="itin-time">${esc(time)}</span><span class="itin-text">${esc(text)}</span></li>`);
  return `<ol class="itinerary" aria-label="${esc(label)}">\n${rows.join('\n')}\n  </ol>`;
}

// The departure rows: each a link to the booking form with the date filled in.
function departures(t) {
  const end = lastTime(t);
  return t.departures.map((d) => {
    const title = t.days > 1 ? `Până ${longDate(dayOf(d.iso, t.days - 1))} · ${nightsWord(t.nights)}` : isWalk(t) ? `Se termină pe la ${end}` : `Înapoi în Chișinău pe la ${end}`;
    const tag = d.free <= 3 ? 'tag-poppy' : 'tag-stubble';
    const when = `${longDate(dayOf(d.iso), true)}, ora ${d.time}`;
    return `    <a class="dep lean-r" href="${R}contact/?tur=${t.slug}&amp;data=${d.iso}" data-iso="${d.iso}" data-free="${d.free}" data-label="${esc(d.label)}" aria-label="Rezervă pentru ${esc(when)}, ${seatsWord(d.free)}">
      <span class="dep-date"><b>${esc(d.label)}</b><span>${esc(d.time)}</span></span>
      <span class="dep-title">${esc(title)}</span>
      <span class="tag ${tag} lean-p">${seatsWord(d.free)}</span>
      <span class="band rows-stubble" aria-hidden="true"></span>
    </a>`;
  }).join('\n');
}

// The seats field: one swath a place in the group, the taken ones harvested.
function seats(t, d) {
  const taken = t.group - d.free;
  const cols = t.group === 12 ? '' : ` style="grid-template-columns: repeat(${t.group}, minmax(0, 1fr))"`;
  const sw = Array.from({ length: t.group }, (_, i) => (i < taken ? '<i class="cut"></i>' : '<i></i>')).join('');
  const say = taken ? `${taken} din ${t.group} locuri ocupate` : `Toate cele ${t.group} locuri sunt libere`;
  return `<div class="seats-field lean-r" role="img" aria-label="${say}, ${esc(d.label)}" data-seats data-group="${t.group}"${cols}>${sw}</div>
      <p class="seats-label" data-seats-label>${taken ? `<b>${taken} din ${t.group}</b> locuri ocupate` : `<b>${t.group} din ${t.group}</b> locuri libere`} · ${esc(d.label)}, ${esc(d.time)}</p>`;
}

const btnSun = (href, label, extra = '') => `<a class="hedge hedge-r btn btn-sun${extra}" href="${href}"><span class="face lean-r"><span class="btn-label">${label}</span><span class="band rows-sown" aria-hidden="true"></span></span></a>`;
const toggleBtn = (ic, label, key) => `<button class="toggle hedge hedge-r" type="button" aria-pressed="false" aria-label="${label}" data-keep="${key}"><span class="face lean-r"><span class="crop"></span>${use(ic)}</span></button>`;

// ── 1. head band ─────────────────────────────────────────────────────────
function head(t) {
  const facts = [
    `<span class="fact bg-sun lean-p"><b>${t.days}</b> ${t.days === 1 ? 'zi' : 'zile'}</span>`,
    t.days > 1 ? `<span class="fact bg-sprout lean-p"><b>${t.nights}</b> ${t.nights === 1 ? 'noapte' : 'nopți'}</span>` : `<span class="fact bg-sprout lean-p"><b>${t.hours}</b> ore</span>`,
    `<span class="fact bg-stubble lean-p">grup de cel mult <b>${t.group}</b></span>`,
    `<span class="fact fact-wide bg-wheat lean-p">${use('i-calendar')}<span>pleacă ${esc(departsText(t.departs))}</span></span>`,
  ].join('\n          ');
  return `<section class="wrap page-head" aria-labelledby="tur-titlu">
    <nav class="crumbs" aria-label="Unde ești"><a href="${R}">Acasă</a><span aria-hidden="true">/</span><a href="../">Tururi</a><span aria-hidden="true">/</span><span aria-current="page">${esc(t.name)}</span></nav>
    <div class="mt-10 grid items-end gap-12 lg:grid-cols-12 lg:gap-14">
      <div class="min-w-0 lg:col-span-7">
        <span class="tags"><span class="tag tag-stubble lean-p">${esc(durationLabel(t))}</span>${t.themes.map(themeTag).join('')}</span>
        <h1 class="display tour-h1" id="tur-titlu" style="--fit: ${fitEm(t.name)}">${esc(t.name)}</h1>
        <p class="lede mt-6">${esc(t.short)}</p>
        <div class="facts mt-9">
          ${facts}
        </div>
      </div>
      <div class="min-w-0 lg:col-span-5">
        <div class="hedge hedge-t hedge-4 w-full">
          <div class="face lean-t price-face">
            <p class="price"><span>de la</span><b>${t.price} €</b><span>de persoană, cu tot ce scrie mai jos la „Ce include”</span></p>
            <div class="flex flex-wrap items-center gap-x-5 gap-y-4">
              ${btnSun(`${R}contact/?tur=${t.slug}`, 'Rezervă acest tur')}
              <span class="flex gap-4">${toggleBtn('i-heart', 'Salvează turul', 'saved')}${toggleBtn('i-bell', 'Anunță-mă la plecări noi', 'watch')}</span>
            </div>
            <p class="toggle-note" aria-live="polite" data-toggle-note></p>
          </div>
        </div>
      </div>
    </div>
  </section>`;
}

// ── 2. route map and the list of stops ──────────────────────────────────
function route(t) {
  const walk = isWalk(t);
  const ds = t.stops.map(destinationById).filter(Boolean);
  const far = ds.reduce((a, d) => (d.km > a.km ? d : a), ds[0]);
  const lede = walk
    ? 'Tot turul se face pe jos, prin centrul orașului: ne vedem la Arcul de Triumf și ne despărțim după cafea.'
    : `Plecăm din Chișinău și ne întoarcem tot acolo. Cel mai departe ajungem la ${far.name}, la ${far.km} km pe drum.`;
  const home = walk
    ? `<li><a class="stop stop-home lean-r" href="${R}destinatii/#chisinau"><span class="stop-n">${use('i-map-pin')}</span><span class="stop-name">Centrul Chișinăului</span><span class="stop-km">pe jos</span><span class="band rows-stubble" aria-hidden="true"></span></a></li>`
    : `<li><a class="stop stop-home lean-r" href="${R}destinatii/#chisinau"><span class="stop-n">${use('i-house')}</span><span class="stop-name">Chișinău: plecarea și întoarcerea</span><span class="stop-km">0 km</span><span class="band rows-stubble" aria-hidden="true"></span></a></li>`;
  const rows = walk ? [] : ds.map((d, i) => `<li><a class="stop lean-r" href="${R}destinatii/#${d.id}"><span class="stop-n">${i + 1}</span><span class="stop-name">${esc(d.name)}</span><span class="stop-km">${d.km} km</span><span class="band rows-stubble" aria-hidden="true"></span></a></li>`);
  const say = walk ? 'Harta: turul pe jos prin centrul Chișinăului' : `Harta traseului: Chișinău, ${ds.map((d) => d.name).join(', ')}, apoi înapoi în Chișinău`;
  return `<section class="section" aria-labelledby="traseu-h">
    <div class="wrap grid gap-12 lg:grid-cols-12 lg:gap-14">
      <figure class="m-0 min-w-0 lg:col-span-6 xl:col-span-7">
        <div class="route-box lean-t"><canvas data-route role="img" aria-label="${esc(say)}"></canvas></div>
        <figcaption class="mt-4 text-[14px] text-furrow">Distanțele sunt pe drum, de la Arcul de Triumf din Chișinău.</figcaption>
      </figure>
      <div class="min-w-0 lg:col-span-6 lg:pt-8 xl:col-span-5">
        <p class="eyebrow">Traseul</p>
        <h2 class="section-title relative mt-3 pb-6" id="traseu-h" data-pass>Pe hartă</h2>
        <p class="lede mt-6">${esc(lede)}</p>
        <ol class="stops mt-9" aria-label="Opririle, în ordine">
          ${[home, ...rows].join('\n          ')}
        </ol>
      </div>
    </div>
  </section>`;
}

// ── 3. the day, step by step (a row of days for the longer tours) ───────
function day(t) {
  const multi = Array.isArray(t.dayPlan) && t.dayPlan.length > 1;
  const panels = multi
    ? t.dayPlan.map((d, i) => `<div class="day-panel" id="ziua-${i + 1}" role="tabpanel" aria-labelledby="tab-ziua-${i + 1}" tabindex="0"${i ? ' hidden' : ''}>
          <div class="pass-l">
          <h3 class="day-title">${esc(d.title)}</h3>
          ${itinerary(d.items, d.title)}
          </div>
        </div>`).join('\n        ')
    : `<div class="day-panel">
          ${itinerary(t.itinerary, `Programul zilei, ${t.name}`)}
        </div>`;
  const tabs = multi
    ? `<div class="plots mt-9" role="tablist" aria-label="Zilele turului" data-plots>${t.dayPlan.map((d, i) => `<button class="plot" type="button" id="tab-ziua-${i + 1}" aria-selected="${i === 0}" aria-controls="ziua-${i + 1}" data-value="${i + 1}"><span class="crop"></span>Ziua ${i + 1}</button>`).join('')}</div>`
    : '';
  const lede = multi
    ? `${t.days} zile, ${nightsWord(t.nights)}. Alege ziua: duba pornește de la prima oprire și merge până seara. Orele sunt orientative; ritmul îl dă drumul și grupul.`
    : 'Duba pornește de la prima oprire și merge până seara. Orele sunt orientative; ritmul îl dă drumul și grupul.';
  const lede2 = isWalk(t) ? lede.replace('Duba pornește de la prima oprire și merge până seara.', 'Pe jos, de la o oprire la alta.') : lede;
  return `<section class="section pt-0" aria-labelledby="zi-h">
    <div class="wrap grid gap-12 lg:grid-cols-12 lg:gap-14">
      <div class="min-w-0 lg:col-span-5">
        <p class="eyebrow">Programul</p>
        <h2 class="section-title relative mt-3 pb-6" id="zi-h" data-pass>Ziua pas cu pas</h2>
        <p class="lede mt-6">${esc(lede2)}</p>
        ${tabs}
        <button class="track mt-9" type="button" data-drive><span class="track-label">${isWalk(t) ? 'Ia ziua de la capăt' : 'Pornește duba încă o dată'}</span><span class="track-run" aria-hidden="true"></span></button>
      </div>
      <div class="min-w-0 lg:col-span-7 lg:pt-4" data-days>
        ${panels}
      </div>
    </div>
  </section>`;
}

// ── 4. what is included and what is not ─────────────────────────────────
function includes(t) {
  const li = (s, yes) => `<li class="incl ${yes ? 'incl-yes' : 'incl-no'} lean-r">${use(yes ? 'i-check' : 'i-minus')}<span>${esc(s)}</span></li>`;
  return `<section class="section pt-0" aria-labelledby="inc-h">
    <div class="wrap">
      <p class="eyebrow">În preț</p>
      <h2 class="section-title relative mt-3 pb-6" id="inc-h" data-pass>Ce include</h2>
      <div class="mt-10 grid gap-12 md:grid-cols-2 md:gap-8 lg:gap-14">
        <div class="min-w-0">
          <h3 class="incl-h">Inclus <span>în ${t.price} €</span></h3>
          <ul class="incl-list">${t.includes.map((s) => li(s, true)).join('')}</ul>
        </div>
        <div class="min-w-0">
          <h3 class="incl-h">Ce nu include</h3>
          <ul class="incl-list">${t.excludes.map((s) => li(s, false)).join('')}</ul>
        </div>
      </div>
    </div>
  </section>`;
}

// ── 5. departures, with the seats of the first one ──────────────────────
function plecari(t) {
  return `<section class="section pt-0" id="plecari" aria-labelledby="plec-h">
    <div class="wrap grid gap-12 lg:grid-cols-12 lg:gap-14">
      <div class="min-w-0 lg:col-span-7">
        <p class="eyebrow">Calendar</p>
        <h2 class="section-title relative mt-3 pb-6" id="plec-h" data-pass>Plecări</h2>
        <p class="lede mt-6">Alege o zi și formularul de rezervare se deschide cu data deja completată. Nu plătești nimic acum: confirmăm la telefon sau pe e-mail.</p>
        <div class="deps mt-9">
${departures(t)}
        </div>
      </div>
      <div class="min-w-0 lg:col-span-5 lg:pt-28">
        <p class="filter-label">${isWalk(t) ? 'Locurile din grup' : 'Locurile din dubă'}</p>
        ${seats(t, t.departures[0])}
        <p class="mt-5 text-[15px] text-furrow">Câmpul arată prima plecare. Treci cu mouse-ul sau cu tastatura peste celelalte date ca să le vezi locurile.</p>
      </div>
    </div>
  </section>`;
}

// ── 6. good to know, then two other tours ───────────────────────────────
function notes(t) {
  const alt = others(t).map((x) => card(x.o, x.i + 1)).join('\n');
  return `<section class="section pt-0" aria-labelledby="note-h">
    <div class="wrap grid gap-10 lg:grid-cols-12 lg:gap-14">
      <div class="min-w-0 lg:col-span-5">
        <p class="eyebrow">Înainte de drum</p>
        <h2 class="section-title relative mt-3 pb-6" id="note-h" data-pass>Bine de știut</h2>
      </div>
      <ul class="note-list min-w-0 lg:col-span-7 lg:pt-10">
        ${t.notes.map((n) => `<li>${use('seed', '')}<span>${esc(n)}</span></li>`).join('\n        ')}
      </ul>
    </div>
  </section>
  <section class="section pt-0" aria-labelledby="alte-h">
    <div class="wrap">
      <div class="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <h2 class="section-title relative pb-6" id="alte-h" data-pass>Alte tururi</h2>
        <a class="track" href="../"><span class="track-label">Toate cele ${TOURS.length} tururi</span><span class="track-run" aria-hidden="true"></span></a>
      </div>
      <ul class="tour-list mt-10 xl:grid-cols-2">
${alt}
      </ul>
    </div>
  </section>`;
}

// ── 7. closing band: the next departure ─────────────────────────────────
function closing(t) {
  const d = t.departures[0];
  const when = longDate(dayOf(d.iso));
  const left = d.free === t.group ? `Sunt libere toate cele ${t.group} locuri.` : d.free === 1 ? 'Mai e un singur loc.' : `Mai sunt ${d.free} locuri.`;
  return `<section class="on-dark section" aria-labelledby="final-h">
    <div class="wrap grid items-end gap-10 lg:grid-cols-12">
      <div class="min-w-0 lg:col-span-8">
        <p class="eyebrow">Următoarea plecare</p>
        <h2 class="display mt-5 text-[clamp(34px,5.4vw,76px)]" id="final-h">${esc(when[0].toUpperCase() + when.slice(1))}, ora ${esc(d.time)}. ${esc(left)}</h2>
      </div>
      <div class="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-5 lg:col-span-4 lg:justify-end">
        <a class="hedge hedge-chalk hedge-r btn btn-sun" href="${R}contact/?tur=${t.slug}&amp;data=${d.iso}"><span class="face lean-r"><span class="btn-label">Rezervă un loc</span><span class="band rows-sown" aria-hidden="true"></span></span></a>
        <a class="hedge hedge-chalk hedge-r btn btn-fallow" href="../"><span class="face lean-r"><span class="fallow-r"></span><span class="btn-label">Toate tururile</span><span class="band rows-furrow" aria-hidden="true"></span></span></a>
      </div>
    </div>
  </section>`;
}

// ── the page ────────────────────────────────────────────────────────────
function description(t) {
  const tail = ` De la ${t.price} € de persoană, din Chișinău.`;
  return (t.short + tail).length <= 160 ? t.short + tail : t.short;
}
function page(t) {
  return `<!DOCTYPE html>
<html lang="ro" data-root="${R}">
<head>
<!-- @head -->
<!-- /@head -->
<title>${esc(t.name)} · Tururi · Lina’s Tour</title>
<meta name="description" content="${esc(description(t))}">
<link rel="stylesheet" href="${R}assets/css/pages/tururi.css">
<script type="module" src="${R}assets/js/pages/tour.js"></script>
</head>
<body data-page="tururi">
<!-- @header -->
<!-- /@header -->
<main id="main" data-tour="${t.slug}">
  ${head(t)}
  ${route(t)}
  ${day(t)}
  ${includes(t)}
  ${plecari(t)}
  ${notes(t)}
  ${closing(t)}
</main>
<!-- @footer -->
<!-- /@footer -->
</body>
</html>
`;
}

// ── write ───────────────────────────────────────────────────────────────
// A page that already exists keeps its assembled head, header and footer.
function keepBlocks(fresh, old) {
  let out = fresh;
  for (const k of ['head', 'header', 'footer']) {
    const re = new RegExp(`<!-- @${k} -->[\\s\\S]*?<!-- /@${k} -->`);
    const m = old.match(re);
    if (m) out = out.replace(re, () => m[0]);
  }
  return out;
}
const known = new Set(DESTINATIONS.map((d) => d.id));
let n = 0;
for (const t of TOURS) {
  const bad = t.stops.filter((s) => !known.has(s));
  if (bad.length) throw new Error(`${t.slug}: unknown stops ${bad.join(', ')}`);
  const dir = path.join(SITE, 'tururi', t.slug);
  const file = path.join(dir, 'index.html');
  fs.mkdirSync(dir, { recursive: true });
  const fresh = page(t);
  const html = fs.existsSync(file) ? keepBlocks(fresh, fs.readFileSync(file, 'utf8')) : fresh;
  fs.writeFileSync(file, html);
  n += 1;
  console.log(`tururi/${t.slug}/index.html  (description ${description(t).length} characters)`);
}
console.log(`wrote ${n} tour page(s)`);
