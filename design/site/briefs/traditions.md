# Brief: Tradiții și gusturi

Your files: `traditii/index.html` (`data-root="../"`, `data-page="traditii"`), `assets/js/pages/traditions.js`, optionally `assets/css/pages/traditii.css`.

All facts from research.md sections C (traditions, food, holidays, crafts) and the UNESCO lines.

1. **Page head**: crumbs, `.page-title` „Tradiții și gusturi”, lede.
2. **„Ce a intrat în patrimoniul UNESCO”**: the Intangible Heritage elements with years and the World Heritage site (the Struve Geodetic Arc point at Rudi), as a row of tall parcels, each with the year in `display-wide`, the name, one line; a short note that some are shared with neighbours where research says so.
3. **Covorul (scoarța)**: a feature section. Left: text from research. Right: a carpet drawn in code on a canvas as a field of parcels: a black (forest) ground, stepped geometric roses and a tree of life built from small squares in poppy, sun, vine, wheat and chalk, with a border; it is woven in on enter by boustrophedon passes (row bands revealed alternately left-right, 90 ms a band). Seeded and responsive (one ResizeObserver).
4. **Ia cu altiță**: text, and a band of the altiță motif drawn in SVG as repeated rhombi and crosses (forest on chalk, a poppy accent), revealed by a pass.
5. **La masă**: the twelve dishes as a grid of small parcels (alternating crop colours), each with the name (display-mid) and one factual line; a filter `.plots` (Toate, Ciorbe, Plăcinte și aluat, Din lapte, De sărbătoare) only if research gives enough to sort them honestly, otherwise no filter.
6. **Calendarul anului**: twelve months as a strip of narrow parcels (a field per month, colour by season); each month that holds a holiday or a custom from research shows it; tapping a month puts it in crop and shows its details below (a radio row with keyboard support). Mărțișor (1 martie), Paștele and Paștele Blajinilor, Ziua Independenței (27 august), Ziua Limbii Române (31 august; „Limba noastră” e numele vechi), Ziua Națională a Vinului (primul sfârșit de săptămână din octombrie), Hramul Chișinăului, Crăciunul (25 decembrie, 7 și 8 ianuarie), Anul Nou and the carolling customs, exactly as research.md words them.
7. **Meșteșuguri**: pottery centres, wickerwork and the other crafts research.md confirms, each a small card with a tile (`data-tile="village"`).
8. Closing band: tours that touch traditions (Orheiul Vechi și Butuceni, and any village tour in `tours.js`), button to `../tururi/`.
