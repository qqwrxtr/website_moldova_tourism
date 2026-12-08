// Photographs that exist on disk, by slot key. A page marks a slot with
// data-photo="key" on an .aerial box; when the key is listed here, site.js puts
// the photograph in it, otherwise the slot keeps its aerial tile or print.
//
//   key: { src: 'assets/img/…-1600.jpg', srcset: [['assets/img/…-480.jpg', 480], …], w: 1600, h: 1200, alt: 'Romanian alt text' }
//
// Paths are relative to the site root.
export const PHOTOS = {};
