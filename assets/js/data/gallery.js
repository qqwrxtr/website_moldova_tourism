// The gallery: 36 drawings from the road, in the order the quilt shows them.
// kind 'print': a landmark's survey model drawn as lines (print: model key, tone: sheet tone).
// kind 'tile': the place seen from above, painted by paint.js (tile key, seed, season).
// Every item carries a stable photo slot, `gal-${key}`: once data/photos.js lists a
// photograph under that key, it replaces the drawing.
// span: 'mare' (2 × 2) or 'lat' (2 × 1); place: a destination id from destinations.js.

export const GALLERY_THEMES = { vin: 'Vin', manastiri: 'Mănăstiri', cetati: 'Cetăți', natura: 'Natură', sate: 'Sate', oras: 'Oraș' };
export const GALLERY_SEASONS = {
  primavara: { label: 'Primăvară', when: 'primăvara', paint: 'spring' },
  vara: { label: 'Vară', when: 'vara', paint: 'summer' },
  toamna: { label: 'Toamnă', when: 'toamna', paint: 'autumn' },
  iarna: { label: 'Iarnă', when: 'iarna', paint: 'winter' },
};

const P = (key, title, place, theme, season, print, tone, span) => ({ key, title, place, theme, season, kind: 'print', print, tone, span });
const T = (key, title, place, theme, season, tile, seed, span) => ({ key, title, place, theme, season, kind: 'tile', tile, seed, span });

export const GALLERY = [
  P('cricova-galerie', 'O galerie la Cricova', 'cricova', 'vin', 'iarna', 'cricova', '', 'mare'),
  T('orhei-raut-primavara', 'Meandrele Răutului', 'orheiul-vechi', 'cetati', 'primavara', 'orhei', 31),
  T('chisinau-iarna', 'Chișinău, iarna', 'chisinau', 'oras', 'iarna', 'city', 3, 'lat'),
  T('codrii-primavara', 'Codrii, primăvara', 'rezervatia-codrii', 'natura', 'primavara', 'forest', 38),
  T('butuceni-iarna', 'Butuceni, sub zăpadă', 'butuceni', 'sate', 'iarna', 'village', 52),
  P('capriana-biserica', 'Căpriana, biserica mare', 'capriana', 'manastiri', 'iarna', 'capriana', 'tone-forest', 'mare'),
  T('purcari-vii', 'Viile de la Purcari', 'purcari', 'vin', 'vara', 'vines', 44, 'lat'),
  T('soroca-nistru-toamna', 'Cetatea pe malul Nistrului', 'cetatea-soroca', 'cetati', 'toamna', 'soroca', 57, 'lat'),
  T('balanesti-toamna', 'Dealul Bălănești, 429,5 m', 'dealul-balanesti', 'natura', 'toamna', 'hill', 91),
  T('hancu-primavara', 'Hâncu, lângă satul Bursuc', 'hancu', 'manastiri', 'primavara', 'church', 68),
  P('lumanarea', 'Lumânarea Recunoștinței', 'lumanarea-recunostintei', 'cetati', 'primavara', 'lumanarea', 'tone-sun'),
  T('cricova-vii-vara', 'Gura galeriilor, între vii', 'cricova', 'vin', 'vara', 'cricova', 12),
  T('comrat-toamna', 'Comrat, toamna', 'comrat', 'sate', 'toamna', 'village', 95),
  P('soroca-cetatea', 'Cetatea Soroca', 'cetatea-soroca', 'cetati', 'vara', 'soroca', '', 'mare'),
  T('saharna-primavara', 'Defileul de la Saharna', 'saharna', 'manastiri', 'primavara', 'gorge', 29, 'lat'),
  T('chisinau-primavara', 'Chișinău, primăvara', 'chisinau', 'oras', 'primavara', 'city', 4),
  T('beleu-primavara', 'Lacul Beleu, în migrație', 'prutul-de-jos', 'natura', 'primavara', 'lake', 19),
  T('milestii-mici-toamna', 'Mileștii Mici, toamna', 'milestii-mici', 'vin', 'toamna', 'cricova', 22),
  T('curchi-vara', 'Mănăstirea Curchi', 'curchi', 'manastiri', 'vara', 'church', 64),
  P('orhei-clopotnita', 'Clopotnița de la Orheiul Vechi', 'orheiul-vechi', 'cetati', 'toamna', 'orhei', 'tone-chalk', 'mare'),
  T('butuceni-vara', 'Ulița din Butuceni', 'butuceni', 'sate', 'vara', 'village', 53, 'lat'),
  T('duruitoarea-vara', 'Defileul Duruitoarea', 'defileul-duruitoarea', 'natura', 'vara', 'gorge', 77),
  P('castel-mimi', 'Castel Mimi, la Bulboaca', 'castel-mimi', 'vin', 'primavara', 'mimi', 'tone-wheat'),
  T('tipova-vara', 'Țipova, deasupra Nistrului', 'tipova', 'manastiri', 'vara', 'river', 33),
  T('chisinau-vara', 'Chișinău, vara', 'chisinau', 'oras', 'vara', 'city', 5),
  P('soroca-iarna', 'Cetatea Soroca, iarna', 'cetatea-soroca', 'cetati', 'iarna', 'soroca', 'tone-furrow'),
  T('taul-toamna', 'Parcul Țaul, în octombrie', 'parcul-taul', 'natura', 'toamna', 'lake', 83, 'lat'),
  T('vartely-primavara', 'Château Vartely, primăvara', 'chateau-vartely', 'vin', 'primavara', 'vines', 51),
  T('manuc-bei-primavara', 'Conacul lui Manuc Bei', 'manuc-bei', 'sate', 'primavara', 'castle', 79),
  T('rudi-toamna', 'Pădurea de la Rudi', 'rudi', 'manastiri', 'toamna', 'forest', 41),
  T('lumanarea-nistru-vara', 'Nistrul sub Lumânare', 'lumanarea-recunostintei', 'cetati', 'vara', 'river', 58),
  T('codrii-iarna', 'Codrii, iarna', 'rezervatia-codrii', 'natura', 'iarna', 'forest', 37),
  T('castel-mimi-toamna', 'Castelul, în viile de toamnă', 'castel-mimi', 'vin', 'toamna', 'castle', 73),
  T('capriana-toamna', 'Căpriana, în pădurile Codrilor', 'capriana', 'manastiri', 'toamna', 'church', 61),
  P('orhei-iarna', 'Orheiul Vechi, iarna', 'orheiul-vechi', 'cetati', 'iarna', 'orhei', 'tone-forest'),
  T('chisinau-hram', 'Chișinău, de Hram', 'chisinau', 'oras', 'toamna', 'city', 6, 'lat'),
];

export const photoKey = (item) => `gal-${item.key}`;
