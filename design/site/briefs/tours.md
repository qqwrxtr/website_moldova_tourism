# Brief: Tururi (the list and twelve tour pages)

Your files: `tururi/index.html` (`data-root="../"`, `data-page="tururi"`), `tools/gen-tours.mjs`, the twelve generated `tururi/<slug>/index.html` (`data-root="../../"`, `data-page="tururi"`), `assets/js/pages/tours.js`, `assets/js/pages/tour.js`, optionally `assets/css/pages/tururi.css`. You may run `node tools/gen-tours.mjs` (it only writes `tururi/<slug>/index.html`).

## The list (`tururi/index.html`)
Page head (crumbs, `.page-title` „Tururi”, lede: small groups, pickup from your hotel in Chișinău, what every tour includes). Filters: two `.plots` rows: „Durată” (Toate, O zi, Câteva zile) and „Temă” (Toate, Vin, Mănăstiri, Cetăți, Natură, Sate, Oraș); a count „12 tururi” that ticks with `drill` as filters change. Then the twelve `.tour-card`s (static HTML written from `tours.js`: picture side an `.aerial` with `data-tile="route"` and a per-tour `data-seed`, name, `short`, fact tags (durata, ore or nopți, ziua plecării), price „de la N €”, primary „Rezervă” → `../contact/?tur=<slug>`, track link „Vezi ziua pas cu pas” → `<slug>/`). Filtering hides cards with a pass out (`passOut`) and shows matches with a pass in. Below: „Cum arată un tur cu noi” as four small parcels (grup mic, preluare de la hotel, ghid în română, rusă sau engleză, prânz la localnici) and a closing band to `../contact/`.

## The generator (`tools/gen-tours.mjs`)
Node ESM script that imports `../assets/js/data/tours.js` and `../assets/js/data/destinations.js` and writes one page per tour from a template literal inside it, using the page skeleton from shared.md with empty @head/@header/@footer markers (the assembler fills them later). Escape HTML in data. Re-runnable.

## A tour page (`tururi/<slug>/index.html`)
1. **Head band**: crumbs (Acasă / Tururi / name), tags (theme, durata), `<h1 class="display">` name, `short` as lede, facts row (durata, ore / nopți, grup de cel mult N, plecare <zi>), the price („de la N €” `display-wide`, „de persoană”), primary „Rezervă acest tur” → `../../contact/?tur=<slug>`, two icon toggles (heart „Salvează turul”, bell „Anunță-mă la plecări noi”).
2. **Route map**: a `<canvas>` drawn by tour.js: Moldova's outline (from `data/moldova-outline.js`) filled chalk with a forest margin, the rivers from `data/moldova.js`, Chișinău as a sun dot, the tour's stops (from `stops` → destination `lat`/`lon`) as chalk rings joined by a dashed field track in order (start and end in Chișinău), labels for each stop in Wix Madefor Text 13–15 px; on enter the track is drawn by a pass at constant speed. Under it the list of stops with their km.
3. **„Ziua pas cu pas”**: the itinerary component (posts, the van at the first stop; on enter it drives down the whole day at constant speed). For multi-day tours, a `.plots` row of days (Ziua 1…4) that switches the itinerary below.
4. **Ce include / Ce nu include**: two columns of small parcels (sprout for included, stubble for not included) from the data.
5. **Plecări**: the departures as `.dep` rows (date, time, „N locuri libere”, `tag-poppy` for 3 or fewer), each a link to `../../contact/?tur=<slug>&data=<iso>`; the seats field for the first departure.
6. **Bine de știut**: the `notes` as a short list; then „Alte tururi” (two other tour cards, by shared theme).

`tour.js` reads the page's `data-tour` attribute on `<main>` to find its data.
