# Brief: landmarks (3D survey models, dioramas, prints)

Your files: `assets/js/3d/models.js`, `assets/js/3d/dioramas.js`, `assets/js/prints.js`. Nothing else. Other builders use them through the contract below while you write them, so keep the contract exactly.

## What they are

Six Moldovan landmarks as **survey models**: low-poly buildings with flat chalk and stubble faces lit by a fixed sun baked into vertex colours, every edge drawn as a thin forest line (the line-model look carried over from the sun-print direction), standing on a **plinth of land**: a square slab whose top is an aerial tile from the parcel painter and whose sides are a soil section (furrow with a stubble stratum and a forest topsoil line). Shown two ways:
1. **Dioramas**: one WebGL stage, the plinth on a turntable that turns once in 40 s, drag left or right to spin it with inertia; every 9 s (when `auto`) or on `show(key)` the next model arrives by a **machine pass**: a clipping plane sweeps across at constant speed (900 ms, linear), the old model cut away on one side while the new one is revealed behind the same line; the direction alternates each change (boustrophedon).
2. **Prints**: the same model's edges projected to 2D and drawn as an SVG on a parcel-shaped sheet (`figure.print[data-print]`), chalk lines on vine by default, the plinth top drawn as a ground parallelogram with rows (Ogor rows, 1 px, along its long side). When a print scrolls into view the lines are drawn by a pass: stroke-dashoffset at constant speed, about 900 px of line a second, rows drawn first, then the building.

## Facts (from the fact-check; use exactly)

| key | name | caption (Lina's hand) | edition | dims chips | dest id |
|---|---|---|---|---|---|
| soroca | Cetatea Soroca | Cetatea Soroca, 1543–1546 | 1/24 | Ø 37,5 m · 5 turnuri · ziduri de 3 m | cetatea-soroca |
| orhei | Clopotnița de la Orheiul Vechi | Orheiul Vechi, clopotnița | 2/24 | Deasupra Răutului · clopotniță din 1890 | orheiul-vechi |
| cricova | O galerie la Cricova | Cricova, galerie | 3/24 | 120 km de galerii · până la 80 m adâncime · 12–14 °C | cricova |
| capriana | Mănăstirea Căpriana | Căpriana, biserica mare | 4/24 | Atestată la 1429 · în Codri | capriana |
| mimi | Castel Mimi | Castel Mimi, Bulboaca | 5/24 | Fondat în 1893 · Constantin Mimi | castel-mimi |
| lumanarea | Lumânarea Recunoștinței | Soroca, Lumânarea | 6/24 | 29,5 m · 2004 | lumanarea-recunostintei |

## Geometry (world units, the plinth is 2.6 × 2.6, its top at y = 0)

- **soroca**: an open ring wall, outer radius 0.95, height 0.55, wall 0.12 thick (two open cylinders and a ring on top); merlons as small boxes round the top except near the towers; four round towers (radius 0.24, height 0.8, cone roofs) and one square gate tower (box 0.44 × 0.85 × 0.44 with a four-sided roof), the five set evenly round the ring. The Nistru is the plinth's tile (`soroca`).
- **orhei**: a stepped limestone ridge (an extruded profile, the long side along x) carrying a square bell tower of two stacked boxes, a four-sided roof and a cross of two thin boxes; a small church on the ridge behind it (box with a pitched roof). Tile `orhei`.
- **cricova**: a gallery cut open in section: six arches receding along z (half-tube shells, the open side facing the camera), a floor, five barrels on their sides along the left wall (short cylinders), a rail line along the floor (two thin boxes), the tunnel mouth face. Tile `cricova`.
- **capriana**: a cross-in-square church: the cross plan as boxes, an apse (half cylinder) to the east, a central drum and dome (cylinder plus hemisphere), a small bell tower box west; a low ring wall. Tile `church`.
- **mimi**: Castel Mimi: a long two-storey house (box), a pitched roof, four corner towers (cylinders with cone roofs), a front terrace (thin box) and a row of window recesses drawn as edges only. Tile `castle`.
- **lumanarea**: the candle: a tall slim column (cylinder, height 2.1, radius 0.16) on a stepped square base of three boxes, a flame (a stretched octahedron) on top. Tile `land`.

Faces: base colour by part (walls `mix('chalk','stubble',.35)`, roofs `furrow`, domes and flame `sun`, barrels `wheat`, ridge `stubble`), shade = 0.72 + 0.28 × max(0, n·sun) with sun = normalize(-0.5, 0.85, 0.45), unlit `MeshBasicMaterial({vertexColors:true})`. Edges: `EdgesGeometry(geo, 20)` → `LineSegments` with `LineBasicMaterial({color: forest})`. Keep each model under 6 000 triangles.

## Contract (other builders rely on this)

`assets/js/3d/models.js`
```js
export const MODELS = { soroca: { name, caption, edition, dims: ['Ø 37,5 m', …], dest: 'cetatea-soroca', tile: 'soroca' }, … };   // plain data, no three.js needed to read it
export async function buildModel(key, THREE, ctx?)   // → { group, edges: Float32Array /* xyz pairs for prints */, height }
```
`assets/js/3d/dioramas.js`
```js
export function mountDioramas(host, { keys = Object.keys(MODELS), start = 0, auto = true } = {})
// host: a sized .s3 element with a .s3-fallback still inside. Returns { show(key), get key() }.
// host dispatches new CustomEvent('model', { detail: { key } }) on every change (auto or show).
// Pause auto when the pointer is down on the stage or the page is hidden; drag spins the turntable.
```
Use `stage3d(host, setup, { fov: 30, clipping: true })` from `../stage3d.js`. `frame(0,0)` shows the first model complete, facing three-quarter. Budget: one stage, two plinth textures of 512 px at most (build the tile canvases with `paint()` from `../paint.js`, `TILE` keys, `season: 'summer'`).

`assets/js/prints.js`
```js
export function initPrints(root = document)   // draws every figure.print[data-print] under root, once
```
Load three.js with `loadThree()` from `./stage3d.js` (geometry only, no renderer). Project with a fixed view per model (elevation 24°, azimuth chosen per model so it reads best), orthographic, fit into `viewBox="0 0 400 300"` with 6% padding, write `<path class="ground">` for the plinth top and its rows and one `<path>` for the building edges (merge segments into one `d`, round to 0.1). Animate with `onEnter` from `./core.js` (reduced motion: drawn at once). If three.js fails to load, draw only the ground rows so the sheet is not bare.

## Notes
- Read `assets/js/stage3d.js`, `assets/js/3d/land.js` (the style of a stage module), `assets/js/paint.js`, `assets/js/core.js`. three.js is 0.187: `EdgesGeometry`, `CylinderGeometry(rTop, rBottom, h, radial, hSeg, openEnded)`, `ConeGeometry`, `BoxGeometry`, `SphereGeometry(r, w, h, phiStart, phiLength, thetaStart, thetaLength)`, `OctahedronGeometry`, `ExtrudeGeometry(shape, {depth, bevelEnabled:false})`, `Shape`, `BufferGeometry.applyMatrix4/translate/rotateX/Y/Z`, `mergeVertices` is in addons (not available: don't use), `Plane(normal, constant)`, `material.clippingPlanes = [plane]`, `renderer.localClippingEnabled` (stage3d sets it when `clipping: true`). Bake vertex colours with `geo.toNonIndexed()` first if you need flat faces, then `computeVertexNormals()`.
- No page markup is yours; the home and destinations builders put the stages in their pages.
