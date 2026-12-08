# Shared brief: Lina's Tour, website directions board

You are building ONE direction of a three-direction design board for a **website** (not an app). Your direction brief (`briefs/dN.md`) defines every part; this file defines the site, the content, the file format, the runtime and the rules. Read both fully before writing.

## The site

**Lina's Tour**: guided tours of the Republic of Moldova, run from Chișinău by a guide called Lina. The site is in Romanian. It sells day tours and short circuits: wine cellars cut in limestone, rock monasteries, a round stone fortress on the Nistru, villages. Modern, premium, built with Tailwind CSS and three.js. The board shows, for your direction: the top of the home page in a browser frame with a live three.js hero, the mobile home on a phone, and the parts.

**Language.** Everything a site visitor would read is Romanian with full diacritics (ă â î ș ț, „ghilimele”), using the content kit below word for word. Everything that explains the design to the client is English: `dir-thesis`, `dir-facts`, `grp-h`, `grp-note`, `cell-cap`, the motion table.

## Content kit (use these exact words and numbers; never invent others for the same things)

**Brand** Lina's Tour (straight or curly apostrophe, be consistent: use ’). City: Chișinău. Never write a street, an address, a phone number, an e-mail or a domain.

**Nav** Destinații · Tururi · Drumul vinului · Tradiții · Galerie · Despre noi. Button: „Rezervă un tur”.

**Hero** eyebrow „Tururi ghidate · Republica Moldova”. Headline: in your direction brief. Lede: „Crame săpate în calcar, mănăstiri în stâncă, sate cu porți deschise. Te luăm din Chișinău dimineața și te aducem înapoi seara, cu povești de dus acasă.” Buttons: „Vezi tururile” (primary), „Harta destinațiilor” (secondary). Facts row: „24 de destinații” · „12 tururi” · „din 2016”.

**Live strip** „Acum la Chișinău” + the live time + the live sun line, from `rt.clock` (see Runtime). Example at rest in the markup: „Acum la Chișinău · 14:32 · apune la 16:15”.

**Destinations** (name · distance · line · theme)
- Orheiul Vechi · 55 km · „Mănăstire săpată în stâncă, deasupra Răutului, și satul Butuceni la poale.” · Mănăstiri
- Cricova · 15 km · „Un oraș sub pământ: 120 km de galerii, cu străzi numite după vinuri.” · Vin
- Cetatea Soroca · 160 km · „Cetate rotundă de piatră pe malul Nistrului, ridicată între 1543 și 1546.” · Cetăți
- Mileștii Mici · 20 km · „Cea mai mare colecție de vinuri din lume: peste 1,5 milioane de sticle.” · Vin
- Mănăstirea Căpriana · 40 km · „Una dintre cele mai vechi mănăstiri ale Moldovei, atestată la 1429, în inima Codrilor.” · Mănăstiri
- Saharna · 110 km · „Mănăstire într-un defileu și cascade pe pârâul Saharna.” · Natură
Distances read „55 km din Chișinău”. Section title for the three cards under the hero: „Unde mergem”. Link after them: „Toate cele 24 de destinații”.

**Tours**
- „Drumul vinului: Cricova și Mileștii Mici” · 1 zi · 8 ore · de la 115 € de persoană · plecări sâmbăta · grup de cel mult 12 · include transport, ghid, două degustări, prânz.
- „Orheiul Vechi și Butuceni” · 1 zi · 9 ore · de la 85 € · plecări duminica · prânz într-o gospodărie din Butuceni.
- „Nordul cetăților: Soroca” · 1 zi · 12 ore · de la 95 €.
- „Moldova în 4 zile” · 4 zile, 3 nopți · de la 590 €.

**Departures** „Sâm, 12 dec · 08:30 · Drumul vinului · 6 locuri libere” and „Dum, 13 dec · 09:00 · Orheiul Vechi și Butuceni · 3 locuri libere”. Seats taken on the first: „6 din 12 locuri ocupate”.

**Itinerary** (Drumul vinului) 08:30 „Te luăm de la hotel” · 09:15 „Cricova: cu trenulețul electric prin galerii” · 11:00 „Degustare: patru vinuri și un spumant” · 13:00 „Prânz moldovenesc: zeamă, plăcinte, sarmale” · 15:00 „Mileștii Mici: Colecția de Aur” · 17:30 „Înapoi în Chișinău”.

**Review** „Am coborât la Cricova crezând că e un beci. E un oraș. Lina știe fiecare stradă pe nume.” Ioana M., Cluj-Napoca · Drumul vinului, octombrie 2026.

**Stat** „120 km” · „de galerii subterane la Cricova”.

**Controls** primary „Rezervă un tur” · secondary „Vezi traseul” · tertiary „Toate destinațiile” · destructive „Anulează rezervarea” (hold; hint „Ține apăsat”; after: „Rezervare anulată”) · loading „Se trimite…” then done „Trimis · te sunăm azi” · disabled „Complet · 0 locuri” · icon toggles: heart (aria-label „Salvează turul”), bell (aria-label „Anunță-mă la plecări noi”) · switch „Transfer de la aeroport” · tags „1 zi”, „Vin”, „Mănăstiri”, „Nou”, „Ultimele 3 locuri” · filter „Toate / Vin / Mănăstiri / Natură / Sate”.

**Booking form** title „Cere o rezervare”. Fields: „Numele tău” (text) · „Telefon sau e-mail” (text; error „Scrie un telefon sau un e-mail.”) · „Turul” (select: the four tours) · „Data” (text, value „12 decembrie 2026”) · „Persoane” (stepper 1 to 12, starts at 2) · „Limba ghidului” (radio: Română, Русский, English) · checkbox „Vreau transfer de la aeroport” · submit „Trimite cererea” → „Se trimite…” → „Trimis · te sunăm azi”.

**Mobile bottom bar** „Sună” (phone icon, secondary) and „Rezervă un tur” (primary). Footer line on the phone, if you need one: „© 2026 Lina’s Tour · Chișinău”.

Never write the words demo, sample, mock, placeholder, fictional, simulated, fake, lorem (the lint rejects them).

## Palette

The only colours you may use are your direction's tokens, listed in your brief, as `var(--c-NAME)`. Mixing only through tokens: `color-mix(in srgb, var(--c-a) 40%, var(--c-b))` or with `transparent`. No hex, rgb(), hsl(), named colours, `0x` numbers anywhere: CSS, SVG attributes, JS. In SVG use `fill="currentColor"` / `stroke="currentColor"` plus a CSS `color`, or classes styled in your CSS. In canvas 2D and three.js get colours from the runtime: `rt.hex('name')`, `rt.rgba('name', alpha)`, `rt.mix('a', 'b', t)`, `ctx.color('name')` (always called as methods, with string literals).

## The file you write: `design/directions/src/dN.html`

You write only this file. Never edit shell.html, runtime.js, shell.js, build.mjs, icons.svg, palette.json or another direction's file. Do not create other files.

Format: `<style>` blocks (no attributes), markup, `<script>` blocks (no attributes). The markup is the inside of `<section class="dN dir" id="dN">`, which the shell provides. The script is the body of `function (root, rt) { ... }`: `root` is your section, `rt` the runtime. No IIFE, no globals, no import().

### Required scaffolding (exact classes; the lint checks them)

```html
<header class="dir-head">
  <span class="dir-num">01</span>
  <h2 class="dir-name" id="dN-name">Direction name</h2>
  <p class="dir-thesis">Two sentences, English: what the real thing is, what every part of the site does.</p>
  <p class="dir-facts">Type · shape · motion, one line, English.</p>
</header>
<div class="dir-pal"></div>      <!-- leave empty: the shell fills in the palette chips -->
<div class="dir-tokens"></div>   <!-- leave empty: the shell fills in the Tailwind tokens -->
<div class="dir-stage">
  <div class="site">
    <div class="site-screen"> ... nav, hero (with the .s3 stage), "Unde mergem" ... </div>
  </div>
  <div class="dir-row">
    <div class="dir-phone-col">
      <div class="phone"><div class="phone-screen">
        <div class="phone-status"></div>
        ... the mobile home ...
      </div></div>
      <button class="replay" type="button">Replay</button>
    </div>
    <div class="dir-specimen"> lockup, type specimen, photo treatment </div>
  </div>
</div>
<div class="dir-groups">
  <section class="grp" data-grp="buttons"><h3 class="grp-h">Buttons</h3><p class="grp-note">…</p><div class="grp-body"> cells </div></section>
  <section class="grp" data-grp="cards"><h3 class="grp-h">Cards</h3>…</section>
  <section class="grp" data-grp="navigation"><h3 class="grp-h">Navigation</h3>…</section>
  <section class="grp" data-grp="form"><h3 class="grp-h">Booking form</h3>…</section>
  <section class="grp" data-grp="itinerary"><h3 class="grp-h">Itinerary and numbers</h3>…</section>
  <section class="grp" data-grp="motion"><h3 class="grp-h">Motion</h3><div class="mt-wrap"><table class="mt"><thead><tr><th>Motion</th><th>Duration</th><th>Curve</th><th>Physics</th></tr></thead><tbody>…</tbody></table></div></section>
</div>
```
A cell: `<div class="cell"> the part <p class="cell-cap">what it is, what it does (English)</p></div>`.

Set your canvas on the section: `.dN.dir{--dir-bg:…;--dir-ink:…;--dir-ink-soft:…;--dir-line:…;--dir-accent:…}` (the shell's scaffolding reads these). Style `.dN .dir-name` in your display face.

### The browser frame (`.site-screen`): the top of the real home page

The shell draws the frame and its bar (with Desktop / Tablet / Phone width buttons). `.site-screen` is a size container between about 296 and 1240 px wide: lay it out with **container queries** (`@container (max-width: 760px)`), never media queries, never `vw`. Fixed px type sizes or `clamp()` with a px minimum of 13 or more. Content, top to bottom:
1. **Nav** (about 68 px): lockup at the left, the six links, „Rezervă un tur” at the right. The links are live (`rt.radio`, role tab): the active one changes your direction's way. Under 760 px: lockup and a menu button only.
2. **Hero** (about 520 to 600 px tall at desktop width): text column (eyebrow, headline, lede, two buttons, facts row, the live strip) beside or over the **3D stage** `<div class="s3"> <div class="s3-fallback">…still…</div> </div>`. Give `.s3` an explicit height (or aspect-ratio) at every width. The headline must stay readable: never put lettering over a busy part of the stage. Under 760 px: text first, stage below it about 300 px tall.
3. **„Unde mergem”**: the three destination cards (Orheiul Vechi, Cricova, Cetatea Soroca) in a row, then the link „Toate cele 24 de destinații”. Under 760 px the cards stack.
Everything is live: buttons, links, cards respond in your direction's way.

### The 3D stage

Exactly one `rt.stage3d` per direction, in the hero of the browser frame. `.s3-fallback` is a still of the same subject built with CSS/SVG/canvas 2D: it shows until the first WebGL frame and stays if WebGL fails, so it must look finished. The canvas is added by the runtime, transparent, on top. What the scene is: in your brief.

### The phone

`.phone-screen` is 780 px tall and between 272 and 360 px wide (fluid). It is a size container: use `cqw` or %, never `vw`. The shell draws the status bar into `.phone-status` (set its `color`) and an island at the top: keep the top 52 px free of content. The mobile home, top to bottom, with a height budget you must respect at every width (count real line boxes, not min-heights):
1. top bar 52 px: lockup + menu button (aria-label „Meniu”). The menu opens over the screen in your direction's way and closes again; it lists the six links and „Rezervă un tur”.
2. hero about 250 px: eyebrow, headline (two or three lines), the live strip, „Vezi tururile”.
3. one destination card about 150 px: Orheiul Vechi.
4. one tour row about 96 px: Drumul vinului, 1 zi, de la 115 €.
5. two departure rows about 104 px total.
6. bottom bar 64 px, flush with the bottom: „Sună” and „Rezervă un tur”.
No WebGL on the phone: its hero picture is CSS/SVG/canvas 2D. The entry choreography runs on first view and on Replay (`rt.onEnter(phoneScreenEl, fn)`).

### Specimen (`.dir-specimen`, beside the phone)

Three blocks, stacked: (a) the **lockup**: „Lina’s Tour” set large in your display face, with its mark, on your ground (a one-line English note under it: the logo itself is generated after the pick; this lockup sets its voice); (b) **type**: headline, subhead, a two-sentence body paragraph and a label, in Romanian, with every diacritic visible („Ștefan”, „țară”, „mănăstire”, „în”, „câmp”); (c) **photo treatment**: one frame the way photographs will sit on the real site (your brief says how), holding drawn art, with an English caption saying what the treatment is.

### Groups (all six, every cell live)

- **Buttons**: primary, secondary, tertiary, destructive (hold to confirm), loading → done (a button that plays it on tap), disabled, two icon toggles, a switch, five tags.
- **Cards**: destination (Orheiul Vechi), tour (Drumul vinului, with price and „Rezervă un tur”), review, stat (120 km), departure row.
- **Navigation**: the desktop header on its own (live, about 720 px wide, scrolls sideways in its own `overflow-x:auto` box on narrow screens), the filter (Toate / Vin / Mănăstiri / Natură / Sate).
- **Booking form**: the whole form, live, with focus, error, filled and sent states. `<form novalidate>`; handle submit in script with `preventDefault()`. Every control has an id starting `dN-` and a `<label for>`.
- **Itinerary and numbers**: the six-stop itinerary; seats taken (6 din 12); a number that changes (a price that goes 115 € → 230 € → 345 € with the stepper or on tap).
- **Motion**: the table, 6 to 9 rows, real numbers from your physics.
Each group gets a one or two sentence `.grp-note`.

## Runtime (`rt`)

- `rt.press(el, {down(e), up(e, committed), tap(e)})`: the only pointer/keyboard plumbing you need for a pressable. One activation path per input, no double fires. Do not add your own click or pointer listeners to an element you pass to rt.press.
- `rt.hold(el, {ms, start(), progress(p), done(), cancel(p)})`: press and hold (pointer, or Space/Enter held).
- `rt.toggle(el, onChange(on, el), initial)`: two-state; el is a `<button>` (aria-pressed) or `role="switch"` (aria-checked).
- `rt.radio(items, onSelect(i, prev, el), initial, {role:'tab'|'radio'})`: nav links and filters (`role="tablist"` on the container) or radio groups (`role="radiogroup"`). Arrow keys and roving tabindex included.
- `rt.spring({stiffness, damping, mass, velocity})` → `{easing, duration, at(t)}`: a real damped spring sampled into `linear()`. Use its duration.
- `rt.curve(fn, n)` → `linear()` easing from any f(t) on [0,1]. `rt.ease.out | inOut | in | sqrt | linear`.
- `rt.decay({amp, hz, zeta, ms, steps})` → damped oscillation samples; `rt.wobble(el, {fn:'rotate', unit:'deg', base, amp, hz, zeta, ms})` plays one.
- `rt.anim(el, keyframes, opts)`: element.animate that collapses to 1 ms under reduced motion. Use it for every animation. WAAPI can animate registered custom properties (`@property --dN-x`).
- `rt.onEnter(el, fn({replay}))`: entry choreography; first view (not under reduced motion) and every Replay.
- `rt.loop(el, fn(dt, t))`: continuous 2D motion, paused offscreen, on hidden tabs and under reduced motion; returns stop().
- `rt.clock(fn(info))`: calls fn now and on every new minute with Chișinău's `info.time` ("14:32"), `info.sunLine` ("apune la 16:15", "răsare la 07:37" or "a apus la 16:15"), `info.sunrise`, `info.sunset`, `info.isDay`, `info.dayFrac` (0 at sunrise to 1 at sunset), `info.season` ("iarnă"…), `info.seasonKey` ("winter" | "spring" | "summer" | "autumn"). Fill every live strip from it.
- `rt.hex(name)`, `rt.rgba(name, a)`, `rt.mix(a, b, t)`: palette colours as strings for canvas 2D.
- `rt.wait(ms)`, `rt.rand(seed)` (seeded 0..1), `rt.icon(name, cls)` → svg string, `rt.el(tag, attrs, html)`, `rt.svg(tag, attrs)`, `rt.clamp`, `rt.lerp`, `rt.reduced`.
- `rt.stage3d(host, setup, {fov, near, far})`: see below.

Icons (drawn for this board; 24 px grid, 1.75 stroke): `<svg class="ic" aria-hidden="true"><use href="#i-NAME"/></svg>`, sized with font-size or width/height. Available: arrow-right arrow-left arrow-up-right chevron-down chevron-right chevron-left menu x check plus minus heart bell share phone mail message map-pin route calendar clock users user wine grapes barrel church tower tree house van star globe sun sunset search filter camera play pause replay leaf mountain waves utensils bed info send shield-check euro compass copy. Anything else you need, draw yourself in your direction's language.

### `rt.stage3d(host, setup, opts)` and three.js r187

`setup(ctx)` runs once, after three.js has loaded (lazily, when the stage nears the screen). Build the scene and return `frame(dt, t)` (dt seconds, 0 on a still; t seconds since start) or `{frame, resize(w, h)}`. The runtime owns the renderer, the loop (paused offscreen), the size, the pixel ratio and the fallback. **`frame(0, 0)` must already draw a complete picture**: under reduced motion it is the only frame, so start any scene that builds over time in a representative mid state.

`ctx`: `THREE` (the namespace), `scene`, `camera` (PerspectiveCamera; set position and `lookAt`), `renderer`, `host`, `pointer` (`x`, `y` in −1..1, `inside`, `down`, `dx`, `dy` in px while dragging), `reduced`, `color(name)` → `THREE.Color`, `texture(canvas, {repeat, nearest})` → an sRGB `CanvasTexture`, `hex`, `rgba`, `mix`.

Facts about three.js 0.187 you can rely on (checked against the docs); for anything else look it up with Context7 (`/mrdoob/three.js`) before using it:
- Geometries: `PlaneGeometry(w, h, segW, segH)` lies in XY facing +Z; it is indexed, 6 indices per cell, rows ordered from the top edge (y = +h/2, v = 1) downward, so `geometry.setDrawRange(0, rows * segW * 6)` reveals rows from the top. `BoxGeometry`, `CylinderGeometry(rTop, rBottom, h, radial, heightSegs, openEnded)`, `ConeGeometry(r, h, radial)`, `SphereGeometry`, `IcosahedronGeometry(r, detail)`, `TorusGeometry`, `EdgesGeometry(geometry, thresholdAngleDeg)`, `new THREE.BufferGeometry().setFromPoints(arrayOfVector3)`, `geometry.setAttribute('position', new THREE.Float32BufferAttribute(array, 3))`. After editing an attribute: `attr.needsUpdate = true`.
- Objects: `Mesh`, `Line` (a strip), `LineSegments` (pairs), `InstancedMesh(geometry, material, count)` with `setMatrixAt(i, matrix)` + `instanceMatrix.needsUpdate = true` (use a dummy `Object3D`: set position/rotation/scale, `updateMatrix()`, pass `dummy.matrix`), `Group`. Lines are always 1 px wide.
- Materials: prefer **unlit** `MeshBasicMaterial({color, map, vertexColors, transparent, opacity, side: THREE.DoubleSide, depthWrite})` and `LineBasicMaterial({color, transparent, opacity})`: they show the palette colours exactly. Bake shading into vertex colours (`geometry.setAttribute('color', …)`, `vertexColors: true`; multiply a `ctx.color()` by a shade factor). If you do use lit materials, intensities are physical since r155: `DirectionalLight(color, 3)`, `AmbientLight(color, 1.5)`.
- Colour: `ctx.color('name')` is already in the working space; `c.clone().lerp(other, t)`, `c.multiplyScalar(s)`. A canvas used as a colour map must come from `ctx.texture(canvas)`; after redrawing the canvas set `texture.needsUpdate = true`.
- A 3D point to CSS pixels (for HTML labels): `v.clone().project(camera)` gives x, y in −1..1; px = `(x * 0.5 + 0.5) * w`, `(−y * 0.5 + 0.5) * h`.
- Not available: addons (OrbitControls, loaders, post-processing, Line2), external textures or models, shadow maps. Budget: under 60 000 triangles, under 20 000 line segments, at most two canvas textures of 1024 px.
- `.s3` gets `touch-action: pan-y` from the shell: a drag left or right is yours, vertical scrolling stays the page's.

## Rules (the lint enforces the first group; you enforce the rest)

Lint: every selector starts with `.dN`; `@keyframes dN-…`, `@property --dN-…`; your tokens only (never another direction's, never the shell's); only your fonts; no text under 13 px (CSS, SVG `font-size`, `cqw` measured at a 272 px screen, `clamp()` minimums); every `var()` defined; ids start with `dN-` and every `#ref` resolves; icons exist; tags balance; script parses; every class or data attribute your script selects exists; exactly one `rt.stage3d`; no img/iframe/link/external URLs, no `position:fixed`, no `href="#"`, no globals, no import()/fetch.

You:
- **The medium is the design.** Every part behaves like the real thing in your brief. No stock rounded cards, no frosted glass, no glow, no bevelled 3D buttons, no gradients the material would not have, no default transitions, no pills unless the object is a pill, no perfectly straight plain rectangles standing in for design.
- **It is a website.** Editorial scale, generous space, a clear grid, big confident type. It must look like something a real agency would ship in 2026, not a toy and not a phone app.
- **Less before more.** Nothing positioned over lettering. One place in the flow for every label. A title alone on its line. One signature ornament per card. Patterns never behind text. Never shrink the direction's object below about 20 px inside another control. A builder told to make it rich fills every corner: don't.
- **Motion** on transform and opacity (plus masks / clip-path through registered properties, and SVG stroke where the brief says). Durations and curves come from the physics in your brief. Reduced motion: `rt.anim`, `rt.loop` and the 3D stage already comply; never leave the page dependent on an animation.
- **Complete at rest.** The static HTML and CSS show the finished state. Entries animate *from* offsets with `fill:'backwards'` and delays, so nothing waits at opacity 0 for a scroll.
- **Accessibility.** `<button type="button">` for everything pressable; aria-label on icon-only buttons; a visible `:focus-visible` in your language; nav and filter `role="tablist"`; switch `role="switch"`; form labels. To tell a keyboard press from a pointer press test `e.pointerType`, never `e.detail`.
- **No sideways scroll at 320 px.** The board column can be 296 px wide: wrap cells (`flex-wrap`, `minmax(0,1fr)`, `max-width:100%`, `min-width:0`). Parts that need width get `width:min(100%, …px)`. Never `overflow-x:hidden` on a wrapper that holds something sticky; use `clip`.
- **Canvases** start at `width:100%` with an explicit `aspect-ratio` or height in CSS, and are sized in script by one ResizeObserver. Repeated geometry is built once in script from a seed, not pasted 40 times.
- A custom property that holds another `var()` resolves where it is declared: declare it on the element or pseudo-element that draws with it.

## How to work (time box: about 35 minutes)

1. Write a small skeleton first: the scaffolding with empty groups, a `<style>` with the canvas, a `<script>` with a one-line `rt.stage3d` that returns nothing. Run `node build.mjs dN` from `design/directions`. It must pass.
2. Fill it in chunks: nav and hero, the 3D scene and its fallback, „Unde mergem”, the phone, the specimen, then each group. **Never put more than about 150 lines into one Write or Edit call**: split long files across several Edits (append by editing the end of the file). Large single writes hit the output limit and lose minutes.
3. Run `node build.mjs dN` after every chunk; fix every ERROR. Warnings are allowed only when you can say why.
4. Read your three.js code once more against the facts above before you finish: nobody will run it for you.
5. Finish with zero errors. Your final message, five lines at most: line count, what is in it, anything you could not finish.

Do not run browsers, test runners, screenshots or any script other than `node build.mjs dN`. The lint is the check.
