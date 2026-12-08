// Rivers and towns for the stylised maps, as [latitude, longitude] (WGS84),
// from OpenStreetMap centreline nodes, north to south (research.md, section E).

export const RIVERS = {
  prut: [
    [48.2644, 26.6615], [48.2546, 26.8067], [48.0550, 27.0749], [47.8594, 27.2099], [47.6014, 27.3741],
    [47.4477, 27.5661], [47.3284, 27.6085], [47.2068, 27.7907], [47.0047, 28.0553], [46.7988, 28.1532],
    [46.4763, 28.2463], [46.2856, 28.1809], [45.8830, 28.1299], [45.7014, 28.1616], [45.4722, 28.1947],
  ],
  nistru: [
    [48.4695, 27.5884], [48.4384, 27.7975], [48.1582, 28.3057], [48.0241, 28.6974], [47.8983, 28.8332],
    [47.7475, 28.9808], [47.6073, 28.9876], [47.4498, 29.1129], [47.2574, 29.1447], [47.0933, 29.0827],
    [46.8317, 29.4915], [46.8319, 29.6147], [46.7333, 29.6894], [46.5288, 29.8951], [46.4256, 30.0940],
  ],
  // the Răut, roughed in through three places on its course (Bălți, Orhei, Orheiul Vechi);
  // it joins the Nistru about 14 km below Orheiul Vechi
  raut: [[47.7660, 27.9283], [47.3782, 28.8247], [47.3029, 28.9679]],
};

export const TOWNS = [
  { name: 'Chișinău', lat: 47.0245, lon: 28.8323, capital: true },
  { name: 'Bălți', lat: 47.7660, lon: 27.9283 },
  { name: 'Soroca', lat: 48.1543, lon: 28.2883 },
  { name: 'Orhei', lat: 47.3782, lon: 28.8247 },
  { name: 'Cahul', lat: 45.9044, lon: 28.1947 },
  { name: 'Ungheni', lat: 47.2060, lon: 27.8026 },
  { name: 'Comrat', lat: 46.3011, lon: 28.6559 },
  { name: 'Hâncești', lat: 46.8282, lon: 28.5889 },
];

// Equirectangular projection centred on Moldova: x east, y north, in km.
export const PROJ = { lat0: 47, lon0: 28.4, kx: 111.32 * Math.cos((47 * Math.PI) / 180), ky: 110.57 };
export const project = (lat, lon) => [(lon - PROJ.lon0) * PROJ.kx, (lat - PROJ.lat0) * PROJ.ky];
