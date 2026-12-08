# Brief: Galerie and Despre noi

Your files: `galerie/index.html` (`data-page="galerie"`), `despre/index.html` (`data-page="despre"`), both `data-root="../"`; `assets/js/pages/gallery.js`, `assets/js/data/gallery.js`, optionally `assets/css/pages/galerie.css` and `assets/css/pages/despre.css`.

## Galerie
`assets/js/data/gallery.js` exports `GALLERY`: 36 items `{ key, title, place (destination id), theme, season, kind: 'print' | 'tile', print?: modelKey, tile?: tileKey, tone? }`. Today every item is drawn (prints of the six models in several tones and aerial tiles of the places in different seasons, `data-season`); each item also carries `data-photo="<key>"` so a photograph replaces it once one exists (keys like `gal-cricova-galerie`, `gal-orhei-toamna`; keep them descriptive and stable).
The page: page head (crumbs, `.page-title` „Galerie”, a lede: drawings from the road by Lina, and soon photographs). Filters: theme `.plots` (Toate, Vin, Mănăstiri, Cetăți, Natură, Sate, Oraș) and season `.plots` (Tot anul, Primăvară, Vară, Toamnă, Iarnă). A quilt grid (CSS grid with dense packing, some items 2 × 2 or 2 × 1, 3 px gaps like field margins). Each item is a `<button>` that opens a lightbox sheet: the item large, its title, place and season, previous / next buttons and left / right arrow keys and swipe (pointer events), a counter „7 din 36”, close by Escape, the scrim or the close button. Filtering animates with passes. Render the grid from data in gallery.js and call `initUI(grid)` so tiles and prints paint.

## Despre noi
1. Page head: `.page-title` „Despre noi”, lede.
2. **Lina**: her story as a short first-person text (she grew up between Chișinău and her grandparents' village, studied history, began guiding friends through the cellars, started Lina's Tour in 2016, small groups only). Keep it human and specific without inventing real-world facts; a `.hand` signature „Lina”. A portrait slot: `.aerial aerial-3x4` with `data-photo="lina-portret"` holding `<canvas data-tile="village">` until the photograph exists.
3. **Echipa**: three guides as cards (names: Andrei, ghid de vin, vorbește română, rusă și engleză; Ecaterina, istorică, mănăstiri și cetăți; Mihai, șofer și povestitor, 12 ani pe drumurile Moldovei), each with a `data-photo` slot and a drawn tile until photographs exist.
4. **Cum arată o zi**: five steps as an itinerary component (preluarea de la hotel, drumul cu povești, locul, masa la localnici, întoarcerea).
5. **Duba noastră**: a section about the van (12 locuri, aer condiționat, apă la bord, scaune de copil la cerere) with the seats field drawn full (`cut` on all 12 means a full van; show 12 standing seats as wheat).
6. **În cifre**: three stat cards (din 2016; 12 tururi; 24 de destinații); no invented counts of guests or reviews.
7. **Ce ne întreabă lumea**: six short Q&A in an accordion (each question a fallow parcel that goes in crop when open).
8. Closing band to `../contact/`.
