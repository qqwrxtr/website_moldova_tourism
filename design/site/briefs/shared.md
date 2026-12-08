# Shared brief: building the Lina's Tour website

You are one of several builders writing one part of a real, deployable website. Read this file, your own brief (`design/site/briefs/<you>.md`), and the files it names, completely, before writing. The site is deployed on **Vercel as plain static files**: no build step, no server code.

## The site

**Lina’s Tour** · guided small-group tours of the Republic of Moldova from Chișinău (wine cellars cut in limestone, rock monasteries, a round stone fortress on the Nistru, villages, nature). The site is **in Romanian with full diacritics** (ă â î ș ț, „ghilimele”, en dash – for ranges, non-breaking space before units where it helps). It must look like the best work of a premium studio in 2026: editorial scale, confident type, generous space, every part alive.

The design direction is **Ogor** ("the field"): Moldova seen from above. Every block is a **parcel**: four-sided, one raked edge, surveyed corners, a flat **hedge shadow** (a forest shape offset 3 px, no blur). Rows of crop run along a parcel's long side, only ever in a band beside lettering, never behind it. Machines cross a field in straight **passes at constant speed** (linear, never eased), turning at the end and coming back (**boustrophedon**). Selection is a field going **in crop** (sown, grows sprout → vine). Numbers tick like a **seed drill**. Round **bales** roll without slipping. **Cloud shadows** drift across pictures. Two things are carried over from the sun-print direction and restyled in Ogor: **landmarks as 3D survey models** (white-on-colour line models with chalk faces on a plinth of land, on a turntable) and **prints** (a landmark drawn line by line on a parcel-shaped sheet, captioned in Lina's handwriting).

## Files you must read
- `assets/css/site.css`: every component class (the recipes below use them). Do not edit it. Prefer Tailwind utilities for layout and spacing; page-only CSS goes in your own file `assets/css/pages/<page>.css`, linked after the head block (see the skeleton), with every rule inside `@layer components { … }` so Tailwind utilities can still override it.
- `assets/js/core.js`, `assets/js/site.js`, `assets/js/stage3d.js`, `assets/js/paint.js`: the APIs below.
- `tools/partials/*.html`: the shared head, header and footer the assembler stamps into every page.
- `design/site/research.md`: **the only source of facts** (places, years, numbers, practical info, food, holidays, wine). Never invent a fact about the real world. If a fact you want is not there, leave it out.
- `assets/js/data/destinations.js`, `assets/js/data/tours.js`, `assets/js/data/moldova.js`: the site's data. Use these exact names, distances, prices, dates.

## Palette and type (the only colours and faces)

Tailwind is loaded in the browser with this theme: colours `chalk` (ground), `stubble`, `wheat`, `sun` (the one action colour, always with forest lettering), `sprout`, `vine` (in crop: selected), `forest` (main ink, dark ground), `furrow` (secondary ink), `poppy` (last seats, errors, destructive), `field` (a pale stubble for card grounds). So: `bg-sun text-forest`, `text-furrow`, `bg-forest text-chalk`, `border-forest/20`. Default Tailwind colours (white, gray, red-500…) do not exist: never use them. In CSS use `var(--c-chalk)` etc.; in canvas and WebGL use `hex('vine')`, `rgba('forest', .3)`, `mix('sun','furrow',.3)` from core.js, or `ctx.color('vine')` in a 3D stage. **No hex values anywhere** outside site.css.

Contrast you can rely on: forest on sun 8.8:1 · forest on chalk 15:1 · chalk on vine 4.8:1 (15 px semibold and up) · forest on wheat 9.6:1 · forest on sprout 7:1 · forest on stubble 10.9:1 · furrow on chalk 8.3:1 · chalk on poppy 4.5:1 (15 px semibold and up). Never chalk on sun, never vine on sprout, never furrow on vine.

Fonts: `font-display` = **Anybody** (variable width: use the classes `.display` (900, width 130), `.display-wide` (900, width 150, tabular numbers: prices, counts), `.display-mid` (800, width 115: card titles)); `font-sans` = **Wix Madefor Text** (all body and interface text); `font-hand` / `.hand` = **Playwrite RO**, Lina's handwriting, only for print captions and short personal notes, never under 15 px, never for long text. No text under 13 px anywhere (no `text-xs`).

## Page skeleton (copy exactly; the assembler fills the marked blocks)

```html
<!DOCTYPE html>
<html lang="ro" data-root="../">
<head>
<!-- @head -->
<!-- /@head -->
<title>Destinații · Lina’s Tour</title>
<meta name="description" content="One or two Romanian sentences, 120–160 characters, about this page.">
<link rel="stylesheet" href="../assets/css/pages/destinatii.css">   <!-- only if you need page CSS -->
<script type="module" src="../assets/js/pages/destinations.js"></script>  <!-- only if the page has its own module -->
</head>
<body data-page="destinatii">
<!-- @header -->
<!-- /@header -->
<main id="main">
  …
</main>
<!-- @footer -->
<!-- /@footer -->
</body>
</html>
```
`data-root` is `""` for the home page, `"../"` for `x/index.html`, `"../../"` for `x/y/index.html`; every relative path in the page uses the same prefix. `data-page` values: `acasa`, `destinatii`, `tururi`, `vin`, `traditii`, `galerie`, `despre`, `ghid`, `contact`, `termeni`, `confidentialitate`, `cookie-uri`, `404`. Leave the marker blocks empty; never paste the header or footer yourself and never run the assembler. Links between pages end in a slash (`../tururi/`, `../../contact/?tur=drumul-vinului`); the home page is `../` (or `./` from the root). Vercel redirects slash-less URLs to the slash form, so relative paths always resolve.

**Vercel and its Content-Security-Policy:** no inline `<script>` of any kind (no inline JS, no import map, no JSON-LD, no `onclick=`); scripts only as `<script type="module" src>` from the site. No external resources except the Google Fonts and Tailwind already in the head. No `fetch()` of other hosts. `localStorage` only through try/catch.

## Recipes (use these exact structures)

Primary button (link or button):
```html
<a class="hedge hedge-r btn btn-sun" href="../contact/"><span class="face lean-r"><span class="btn-label">Rezervă un tur</span><span class="band rows-sown" aria-hidden="true"></span></span></a>
```
Secondary (fallow: forest margin, chalk inside): `class="hedge hedge-r btn btn-fallow"`, and inside the face first `<span class="fallow-r"></span>`, then the label, then `<span class="band rows-furrow" aria-hidden="true"></span>`. Small: add `btn-sm`. On a dark ground add `hedge-chalk` (chalk hedge).
Tertiary (a field track):
```html
<a class="track" href="../destinatii/"><span class="track-label">Toate destinațiile</span><span class="track-run" aria-hidden="true"></span></a>
```
Send (loading → done; used by forms and by `data-send` buttons):
```html
<button class="hedge hedge-r btn btn-sun btn-send" type="submit" data-done="Trimis · te contactăm azi">
  <span class="face lean-r">
    <span class="grow" aria-hidden="true"></span>
    <span class="harvest" aria-hidden="true"><svg class="bale"><use href="../assets/icons/sprite.svg#bale"/></svg><svg class="bale"><use href="../assets/icons/sprite.svg#bale"/></svg><svg class="bale"><use href="../assets/icons/sprite.svg#bale"/></svg></span>
    <svg class="ic btn-ok" aria-hidden="true"><use href="../assets/icons/sprite.svg#i-check"/></svg>
    <span class="btn-label">Trimite cererea</span>
    <span class="band rows-sown" aria-hidden="true"></span>
  </span>
</button>
```
Hold to cancel: `<div class="grid justify-items-start gap-2.5"><button class="hedge hedge-r btn btn-poppy" type="button" data-hold data-done="Rezervare anulată"><span class="face lean-r"><span class="btn-label">Anulează rezervarea</span></span></button><span class="hold-hint">Ține apăsat</span></div>`. It dispatches a `held` event when done.
Icon toggle: `<button class="toggle hedge hedge-r" type="button" aria-pressed="false" aria-label="Salvează turul"><span class="face lean-r"><span class="crop"></span><svg class="ic"><use href="…#i-heart"/></svg></span></button>` (dispatches `change` with `detail.on`).
Switch: `<button class="switch" type="button" role="switch" aria-checked="false" aria-labelledby="id"><span class="switch-frame lean-r"></span><span class="switch-off"></span><span class="switch-on"></span><svg class="bale" aria-hidden="true"><use href="…#bale"/></svg></button>`.
Selectable parcels (filters, seasons, tabs): `<div class="plots" role="tablist" aria-label="…" data-plots><button class="plot" type="button" aria-selected="true" data-value="toate"><span class="crop"></span>Toate</button>…</div>`; radio groups use `data-plots="radio"`, `role="radiogroup"` and `aria-checked`. The row dispatches `pick` with `detail.value` / `detail.index`.
Stepper: `<div class="stepper" data-stepper data-min="1" data-max="12"><button class="key hedge hedge-r" type="button" aria-label="Mai puține persoane"><span class="face lean-r"><svg class="ic"><use href="…#i-minus"/></svg></span></button><output class="stepper-num" aria-live="polite">2</output><button class="key hedge hedge-r" type="button" aria-label="Mai multe persoane"><span class="face lean-r"><svg class="ic"><use href="…#i-plus"/></svg></span></button><input type="hidden" name="persoane" value="2"></div>` (dispatches `change` with `detail.value`).
Tags: `<span class="tag tag-vine lean-p">Vin</span>` (tag-stubble, tag-wheat, tag-sun, tag-sprout, tag-vine, tag-forest, tag-poppy); rows of tags in `<span class="tags">`.
Destination card:
```html
<a class="dest-card lean-t" href="../destinatii/#cricova">
  <span class="aerial aerial-4x3" data-photo="cricova"><canvas data-tile="cricova"></canvas><span class="cloud" aria-hidden="true"></span></span>
  <span class="dest-body"><span class="dest-name">Cricova</span><span class="dest-km">15 km din Chișinău</span><span class="dest-line">…</span><span class="tag tag-vine lean-p">Vin</span></span>
</a>
```
Aerial tiles: any `<canvas data-tile="KEY">` inside a sized `.aerial` box is painted automatically (keys: orhei, cricova, soroca, route, river, vines, church, castle, lake, forest, hill, city, village, gorge, land; optional `data-seed`, `data-season`). `data-photo="key"` on the box lets a photograph replace the tile later.
Print (landmark drawn as lines, Lina's caption):
```html
<figure class="print" data-print="soroca">
  <div class="print-sheet lean-t"><svg class="print-art" aria-hidden="true"></svg></div>
  <figcaption class="print-cap"><span>Cetatea Soroca, 1543–1546</span><span>1/24</span><span>Lina</span></figcaption>
</figure>
```
Print keys: `soroca`, `orhei`, `cricova`, `capriana`, `mimi`, `lumanarea`. Sheet tones: default vine; add `tone-forest`, `tone-furrow`, `tone-wheat`, `tone-sun` or `tone-chalk`.
Tour card, review card, stat card, departure rows (`.deps > .dep`), itinerary (`.itinerary`, with `<svg class="post"><use href="…#post"/></svg>`, `#post-now` for the current stop and `<svg class="van"><use href="…#van-top"/></svg>`), seats field (`.seats-field` with 12 `<i>`, harvested ones `class="cut"`): read their CSS in site.css and follow it.
Form fields (`form.form[data-form]`):
```html
<div class="field" data-rule="name"><label class="field-label" for="f-name">Numele tău</label><input id="f-name" name="nume" type="text" autocomplete="name"><span class="field-line" aria-hidden="true"></span><svg class="field-ok" aria-hidden="true"><use href="…#seed"/></svg><p class="field-msg" id="f-name-err">Scrie-ți numele.</p></div>
```
Rules: `name`, `contact` (a phone or an e-mail), `date`, `required`. A custom select is `<div class="field" data-select>` with `.select-btn` (aria-expanded, `.select-value`) and `.select-list` of `.option` buttons (each with `<span class="crop"></span>`, `data-value`), plus a hidden input. A checkbox is `<div class="check-row"><button class="check" type="button" aria-pressed="false" aria-labelledby="…"><span class="check-frame lean-r"><span class="crop"></span><svg class="ic check-ok"><use href="…#i-check"/></svg></span></button><span id="…">…</span><input type="hidden" name="…" value="nu"></div>`. After a valid submit site.js plays the send and sets `form[data-sent="true"]`, which shows the form's `.form-sent` block (give it `tabindex="-1"`).
Sheets (drawers): `<aside class="sheet" id="…" hidden aria-labelledby="…">` with a close button `data-sheet-close`; open with `openSheet(el)` from site.js.
3D stage: `<div class="s3 …"> <div class="s3-fallback">a finished still</div> </div>`; give `.s3` a size. The canvas is added on top and fades in.
Decorative pass: `data-pass` on a title wrapper draws a rows band under it when it scrolls in.

## JavaScript (ES modules, plain, no framework)

Page modules live in `assets/js/pages/` and import with relative paths. Useful imports:
- `core.js`: `reduced, anim(el, kf, opts), wait(ms), tween(ms, fn, done), press(el,{down,up,tap}), hold(el,{ms,progress,done,cancel}), toggle(el, fn, initial), radio(items, fn, initial, {role}), onEnter(el, fn), loop(el, fn(dt,t)), spring({stiffness,damping}), ease, curve(fn), decay, wobble, rand(seed), el(tag, attrs, html), svg(tag, attrs), icon(name), $, $$, hex, rgba, mix, clamp, lerp, PASS, BAND, passIn(i), passOut(i), cropPass(host, on), cropRadio(items, initial, role, onPick), drill(node, from, to, fmt), passReveal(node, i, delay), chisinau(), clock(fn), ROOT` (ROOT is the page's `data-root`, prefix it to every asset path you build in script).
- `site.js`: `initUI(root)` (wire everything above inside content you create in script), `openSheet(el)`, `closeSheet()`, `sendPlay(btn)`, `SEND_INNER`.
- `stage3d.js`: `stage3d(host, setup, {fov, near, far, clipping})` → `{ redraw(), ready }`; `setup(ctx)` gets `ctx.THREE, scene, camera, renderer, pointer {x,y,inside,down,dx,dy}, color(name), texture(canvas, {repeat, nearest}), redraw()` and returns `frame(dt, t)` or `{frame, resize(w,h)}`. `frame(0,0)` must draw a complete picture (reduced motion shows only that). `loadThree()` returns the three.js module when you need it outside a stage. **Never** `import 'three'` by bare name.
- `paint.js`: `paint(g, w, h, opts)`, `paintTile(canvas)`, `initTiles(root)`, `TILE`, `CROPS`, `SEASON_KEYS`, `river(g, pts, width)`, `landOpts(season)`.
- `3d/land.js`: `mountLand(host, { still: canvas, season })` → `{ setSeason(key) }`.
- `3d/dioramas.js` (written in parallel by the landmarks builder; code against this contract): `mountDioramas(host, { keys, start, auto })` → `{ show(key), get key() }`; `host` fires a `model` event (`detail.key`) on every change. `MODELS[key] = { name, caption, edition, dims: [..], dest }` is exported from `3d/models.js`. Prints are drawn by `prints.js` automatically for every `[data-print]`.
Motion: transform, opacity, clip-path and registered properties only; passes are `linear`; durations from the numbers above (PASS 260 ms, BAND 90 ms, growth 600 ms, a page pass 420 ms). Reduced motion: everything lands at once (`anim` does it for you). Pause loops offscreen (`loop`, `stage3d` do it). **Complete at rest**: nothing waits at opacity 0 for a scroll; entries animate *from* offsets with `fill: 'backwards'`.
Accessibility: real `<a>` for navigation, `<button type="button">` for actions; aria-labels on icon-only buttons; tablist/radiogroup roles; a visible focus state (site.css gives one); every form control has a label; images get Romanian `alt`.

## Responsive

Mobile first with Tailwind breakpoints (`sm` 640, `md` 768, `lg` 1024, `xl` 1280). Check every layout mentally at 320, 390, 768, 1024, 1440 px: no sideways scroll (`min-w-0` on grid and flex children, `max-w-full`, `overflow-x:auto` only on wide tables), touch targets ≥ 44 px, headlines that wrap well (`text-wrap: balance` is on). Use `.wrap` for the page width and gutters.

## Copy

Romanian, warm and exact, written for a traveller deciding whether to come. Short paragraphs, specific details, no clichés ("perla ascunsă", "tărâm de basm" are banned), no exclamation marks in headings. Business facts that are ours (prices, departure days, group size, what a tour includes) come from `assets/js/data/tours.js`; real-world facts only from `research.md`. Never write a phone number, e-mail, street address or domain (the client has not given them yet): contact is through the booking form on `/contact/`. Never write the words demo, sample, mock, placeholder, fictional, simulated, fake, lorem.

## Rules of work

- Write only the files your brief assigns to you. Never edit site.css, core.js, site.js, stage3d.js, paint.js, the partials, the data files or another builder's files. If you truly need a change there, say so in your final message.
- **Never put more than about 150 lines into one Write or Edit call**: write a skeleton first, then fill it chunk by chunk with Edit (append by editing the end of the file). Big single writes hit the output limit and lose minutes.
- After each chunk run `node tools/check.mjs <your files>` from the site root and fix every ERROR. The only warnings allowed are "@head/@header/@footer is empty until node tools/assemble.mjs runs".
- Do not run a browser, screenshots, a test runner, the server, or any command other than `node tools/check.mjs …` (and, only for the tours builder, `node tools/gen-tours.mjs`). Do not write tests. Do not spawn agents.
- Read your JS once more before you finish, line by line, for anything that would throw: a selector that matches nothing, a listener added twice, a three.js call that is not in r187. Nobody will run it before the client does.
- Final message: at most eight lines: the files you wrote with line counts, what is in them, anything you could not finish, any change you need in a shared file.

## Corrections from research (apply everywhere)
The airport code is **RMO** (not KIV) since 18 January 2024 · 31 August is officially „Ziua Limbii Române” · Christmas holidays: 25 December, 7 and 8 January · Căpriana: write „atestată documentar în 1429” · Hâncu: „1678 (unele surse dau 1677)” · Lumânarea: „aproape 600 de trepte” · Cricova cellars: „între 10 și 14 °C”; Mileștii Mici: „12–14 °C”.
