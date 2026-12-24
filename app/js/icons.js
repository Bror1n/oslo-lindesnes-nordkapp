// Map symbols, drawn on a canvas so the app needs no image files.
export const COLORS = {
  ink: '#11261f', route: '#c2187a', route2: '#7a1fa2', gravel: '#f2b705', gravelInk: '#1b1b1b', ferry: '#33475b',
  sight: '#2e7d4f', detour: '#b4690e', hut: '#1e40af', home: '#be185d', food: '#0e7490', camp: '#3f6212', water: '#0369a1',
  wc: '#52606d', bike: '#374151', fix: '#374151', shelter: '#7c4a1e', train: '#7f1d3a', pharm: '#15803d', hosp: '#b91c1c',
  tunnel: '#1b1b1b', boat: '#1e3a5f', fuel: '#9a3412', eat: '#9a3412',
};
export const LABELS = {
  sight: 'Sights on the route', detour: 'Detours', hut: 'DNT cabins', home: 'Getting home', tunnel: 'Tunnels', ferry: 'Ferries',
  food: 'Groceries', camp: 'Campsites', water: 'Drinking water', bike: 'Bike shops', wc: 'Toilets', shelter: 'Shelters',
  fix: 'Repair stands', train: 'Train stations', pharm: 'Pharmacies', hosp: 'Hospitals',
  fuel: 'Fuel stations with a kiosk', eat: 'Cafés where shops are far apart',
};
export const ONE = {
  sight: 'Sight', detour: 'Detour', hut: 'DNT cabin', home: 'Getting home', tunnel: 'Tunnel', ferry: 'Ferry',
  food: 'Groceries', camp: 'Campsite', water: 'Drinking water', bike: 'Bike shop', wc: 'Toilet', shelter: 'Shelter',
  fix: 'Bike repair stand', train: 'Train station', pharm: 'Pharmacy', hosp: 'Hospital',
  fuel: 'Fuel station', eat: 'Café',
};
export const SHAPE = { sight: 'round', detour: 'dia', hut: 'sq', home: 'tri', tunnel: 'sq', ferry: 'round', food: 'sq', camp: 'sq', water: 'round',
  bike: 'sq', wc: 'sq', shelter: 'sq', fix: 'round', train: 'sq', pharm: 'round', hosp: 'sq', fuel: 'sq', eat: 'round' };

// roundRect is missing in Safari before 16, so draw the rounded box by hand
function rounded(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function shape(c, kind, color) {
  c.beginPath();
  if (kind === 'round') c.arc(15, 15, 11, 0, Math.PI * 2);
  else if (kind === 'dia') { c.moveTo(15, 3); c.lineTo(27, 15); c.lineTo(15, 27); c.lineTo(3, 15); c.closePath(); }
  else if (kind === 'tri') { c.moveTo(15, 3.5); c.lineTo(27.5, 25.5); c.lineTo(2.5, 25.5); c.closePath(); }
  else rounded(c, 4.5, 4.5, 21, 21, 5);
  c.fillStyle = color; c.fill();
  c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke();
}
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const line = (c, pts, w) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const text = (c, t, size) => { c.font = `700 ${size}px "Barlow Semi Condensed", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 15, 15.6); };

const glyph = {
  sight(c) { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.9 : 6.6, a = -Math.PI / 2 + i * Math.PI / 5; p.push([15 + r * Math.cos(a), 15.3 + r * Math.sin(a)]); } poly(c, p); },
  detour(c) { line(c, [[11, 19], [19, 11]], 2.4); line(c, [[13.5, 11], [19, 11], [19, 16.5]], 2.4); },
  hut(c) { poly(c, [[15, 8.3], [21.8, 14.2], [20, 14.2], [20, 21], [10, 21], [10, 14.2], [8.2, 14.2]]); },
  home(c) { c.beginPath(); c.arc(15, 18.5, 2.6, 0, 7); c.fill(); },
  food(c) { poly(c, [[9, 13.2], [21, 13.2], [19.4, 20.8], [10.6, 20.8]]); line(c, [[11.6, 13], [15, 8.6], [18.4, 13]], 1.8); },
  camp(c, col) { poly(c, [[15, 8], [22.6, 21], [7.4, 21]]); c.fillStyle = col; poly(c, [[15, 14], [17.8, 21], [12.2, 21]]); },
  water(c) { c.beginPath(); c.moveTo(15, 7.6); c.bezierCurveTo(18.6, 12, 20.4, 14.6, 20.4, 17); c.arc(15, 17, 5.4, 0, Math.PI); c.bezierCurveTo(9.6, 14.6, 11.4, 12, 15, 7.6); c.fill(); },
  wc(c) { text(c, 'WC', 10.5); },
  bike(c) { c.lineWidth = 1.7; c.beginPath(); c.arc(10.4, 18, 3.4, 0, 7); c.stroke(); c.beginPath(); c.arc(19.6, 18, 3.4, 0, 7); c.stroke(); line(c, [[10.4, 18], [13.4, 11.6], [18, 11.6], [19.6, 18]], 1.7); line(c, [[13.4, 11.6], [15.4, 18], [18, 11.6]], 1.7); },
  fix(c) { line(c, [[10.5, 20], [17, 13.5]], 3); c.lineWidth = 2.2; c.beginPath(); c.arc(18.8, 11.6, 3.1, 0.9, 5.6); c.stroke(); },
  shelter(c) { line(c, [[8, 15.4], [15, 9.4], [22, 15.4]], 2.3); line(c, [[10.4, 15], [10.4, 21]], 2); line(c, [[19.6, 15], [19.6, 21]], 2); },
  train(c, col) { rounded(c, 10, 7.8, 10, 11.6, 2.6); c.fill(); c.fillStyle = col; c.fillRect(11.7, 9.8, 6.6, 3.9); c.fillStyle = '#fff'; c.beginPath(); c.arc(12, 22, 1.3, 0, 7); c.arc(18, 22, 1.3, 0, 7); c.fill(); },
  pharm(c) { c.fillRect(13.1, 8.6, 3.8, 12.8); c.fillRect(8.6, 13.1, 12.8, 3.8); },
  hosp(c) { text(c, 'H', 14); },
  // a pump: a box with a window, and the hose
  fuel(c, col) { c.fillRect(9.4, 9, 8, 12.4); c.fillStyle = col; c.fillRect(11, 10.8, 4.8, 3.4); c.strokeStyle = '#fff'; line(c, [[17.6, 12.6], [20.6, 12.6], [20.6, 19.2]], 1.7); },
  // a cup with a handle, on a saucer
  eat(c) { c.fillRect(9.4, 11, 9.2, 7.4); c.lineWidth = 1.7; c.beginPath(); c.arc(19.4, 14.2, 2.4, -1.4, 1.4); c.stroke(); line(c, [[8.4, 20.8], [19.6, 20.8]], 1.7); },
  ferry(c) { poly(c, [[8, 16.4], [22, 16.4], [19.6, 21], [10.4, 21]]); c.fillRect(11.6, 12.4, 6.8, 3.2); line(c, [[15, 12.4], [15, 9]], 1.6); },
  tunnel(c) { c.strokeStyle = '#f2b705'; c.lineWidth = 2.8; c.lineCap = 'butt'; c.beginPath(); c.moveTo(9.4, 21.4); c.lineTo(9.4, 16); c.arc(15, 16, 5.6, Math.PI, 0); c.lineTo(20.6, 21.4); c.stroke(); },
};

function draw(name, px) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 30 * px;
  const c = cv.getContext('2d');
  c.scale(px, px);
  const badge = /^([nsd])(\d+)$/.exec(name);
  if (badge) {                     // the numbered disc at the start of a stage: n plain, s the open stage, d ridden
    const k = badge[1];
    c.beginPath(); c.arc(15, 15, k === 'n' ? 10.5 : 11.4, 0, 7); c.fillStyle = k === 's' ? COLORS.ink : k === 'd' ? '#236b41' : '#fff'; c.fill();
    c.lineWidth = 2.2; c.strokeStyle = k === 'n' ? COLORS.ink : '#fff'; c.stroke();
    c.fillStyle = k === 'n' ? COLORS.ink : '#fff'; text(c, badge[2], badge[2].length > 2 ? 10 : 13);
  } else if (name === 'pharm') {   // a green cross on a white plate: the sight is a green disc with a white star, and the two were alike
    const col = COLORS[name];
    rounded(c, 4.5, 4.5, 21, 21, 5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = col; c.stroke();
    c.fillStyle = col; glyph.pharm(c);
  } else {
    const col = name === 'ferry' ? COLORS.boat : COLORS[name];
    shape(c, SHAPE[name], col);
    c.fillStyle = '#fff'; c.strokeStyle = '#fff';
    glyph[name](c, col);
  }
  return cv;
}

const pixels = (name, px) => { const cv = draw(name, px), img = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); return { width: img.width, height: img.height, data: img.data }; };
export function addIcons(map) {
  // under names of their own ("o-ferry"): the Streets map brings symbols called ferry, water and shelter, and would win
  for (const name of Object.keys(SHAPE)) if (!map.hasImage('o-' + name)) map.addImage('o-' + name, pixels(name, 3), { pixelRatio: 3 });
}
// Stage badges ("n12", "s12", "d12") are made when the map first asks for them.
const badges = new Set();
export function addBadge(map, id) {
  if (!/^[nsd]\d+$/.test(id)) return;
  if (!map.hasImage(id)) map.addImage(id, pixels(id, 3), { pixelRatio: 3 });
  badges.add(id);
}
// Drawn again once the app's own typeface has arrived, so the numbers match the rest of the page.
export function redrawBadges(map) { for (const id of badges) if (map.hasImage(id)) map.updateImage(id, pixels(id, 3)); }
// The same symbol as an image for lists and the road book.
const urls = {};
export function iconUrl(kind) { return urls[kind] || (urls[kind] = draw(kind, 3).toDataURL('image/png')); }
export function symbolHtml(kind) { return `<img class="ic" src="${iconUrl(kind)}" alt="" width="26" height="26">`; }
