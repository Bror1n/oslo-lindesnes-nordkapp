// The map: base layers, the route with its surfaces, markers, and the clicks on them.
import { D, P, runs, FERRY, stagePois, posAt, climbBetween, startName } from './data.js';
import { S, save } from './state.js';
import { isSheet } from './app.js';
import { bus } from './bus.js';
import { addIcons, addBadge, redrawBadges, COLORS, ONE } from './icons.js';
import { decPoly } from './geo.js';
import { hoursOn, openAt, weekText, osloClock, clock } from './hours.js';
import { noteText, ferryText, kindOf } from './roadbook.js';
import { dShort, todayYmd, tunLen, seaText, num, farText } from './fmt.js';
import { A } from './app.js';
import { stretch } from './ahead.js';

const KV = 'https://cache.kartverket.no/v1/wmts/1.0.0/';
const KV_ATTR = '© <a href="https://www.kartverket.no/" target="_blank" rel="noopener">Kartverket</a>';
export const BASES = [
  { id: 'topo', name: 'Topo', tiles: KV + 'topo/default/webmercator/{z}/{y}/{x}.png', attr: KV_ATTR, max: 18 },
  { id: 'gray', name: 'Topo, grey', tiles: KV + 'topograatone/default/webmercator/{z}/{y}/{x}.png', attr: KV_ATTR, max: 18 },
  { id: 'paper', name: 'Paper map', tiles: KV + 'toporaster/default/webmercator/{z}/{y}/{x}.png', attr: KV_ATTR, max: 17 },
  { id: 'street', name: 'Streets', style: 'https://tiles.openfreemap.org/styles/liberty' },
  { id: 'sat', name: 'Satellite', tiles: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg',
    attr: '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX (modified Copernicus Sentinel data 2020)', max: 14 },
];
export function tileUrl(baseId, z, x, y) {
  const b = BASES.find(q => q.id === baseId);
  return b && b.tiles ? b.tiles.replace('{z}', z).replace('{y}', y).replace('{x}', x) : null;
}
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';

// Map tiles are loaded by this function instead of by the map library, so that every tile seen is kept on the device
// and saved tiles are found again without a connection. (The library fetches tiles from a worker, out of the service worker's reach.)
const TILE_CACHE = 'olnk-tiles', MAX_TILES = 6000;
let tilePuts = 0;
// Oldest tiles go first. Runs shortly after start-up and again for every 300 tiles added.
async function trimTiles() {
  if (!('caches' in window)) return;
  const c = await caches.open(TILE_CACHE), keys = await c.keys();
  if (keys.length > MAX_TILES) await Promise.all(keys.slice(0, keys.length - MAX_TILES + 800).map(k => c.delete(k)));
}
// Pictures of the base map that could not be fetched, and are not saved either: after a moment without any that did
// arrive, the app says so on the map ("map-miss"), instead of leaving a grey sheet that looks like the sea.
const BASE_TILE = /cache\.kartverket\.no|tiles\.maps\.eox\.at/;
let missed = 0, got = 0, missTimer = 0, missShown = false;
// Is there a picture of the base map on screen that is near the zoom asked for? Pictures that come from the phone's own
// store never pass through the counting below, so what is drawn has the last word: over a saved map there is nothing
// to say. (Read from the map library's own bookkeeping. null when that cannot be read: the count then decides alone.)
function drawn() {
  try {
    const sc = map && map.style && map.style.sourceCaches && map.style.sourceCaches.base;
    if (!sc) return null;
    const want = Math.min(Math.round(map.getZoom()) + 1, 14) - 2;
    return sc.getVisibleCoordinates().some(id => id.canonical.z >= want);
  } catch (e) { return null; }
}
function setMiss(show) { if (show !== missShown) { missShown = show; bus.emit('map-miss', show); } }
function tileMiss(miss) {
  if (miss) missed++; else got++;
  clearTimeout(missTimer);
  missTimer = setTimeout(() => {
    setMiss(missed > 0 && got === 0 && drawn() !== true);
    missed = 0; got = 0;
  }, 1200);
}
async function loadTile(params, abortController) {
  const url = params.url.replace(/^olnk:\/\//, '');
  const canCache = 'caches' in window;
  if (canCache) { try { const hit = await caches.match(url); if (hit) return { data: await hit.arrayBuffer() }; } catch (e) { /* fall through to the network */ } }
  let res;
  try { res = await fetch(url, { signal: abortController.signal }); }
  catch (e) { if (!(e && e.name === 'AbortError') && BASE_TILE.test(url)) tileMiss(true); throw e; }
  if (!res.ok) throw new Error('tile ' + res.status);
  const data = await res.arrayBuffer();              // read first: an aborted request must not leave half a tile in the cache
  if (BASE_TILE.test(url)) tileMiss(false);
  if (canCache) {
    const stored = new Response(data.slice(0), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } });
    caches.open(TILE_CACHE).then(c => c.put(url, stored)).then(() => { if (++tilePuts % 300 === 0) return trimTiles(); }).catch(() => {});
  }
  return { data };
}
const viaCache = url => 'olnk://' + url;
// Lettering for the map labels comes from the network too. When it cannot be had (offline, before it was ever cached),
// answer with "no letters" instead of an error: the symbols then still draw, only without their names.
let glyphGaps = false;
async function loadGlyphs(params, abortController) {
  const url = params.url.replace(/^olnkg:\/\//, '');
  try {
    const res = await fetch(url, { signal: abortController.signal });
    if (!res.ok) throw new Error('glyphs ' + res.status);
    return { data: await res.arrayBuffer() };
  } catch (e) {
    if (e && e.name === 'AbortError') throw e;
    glyphGaps = true;
    return { data: new ArrayBuffer(0) };
  }
}
const EMPTY = { type: 'FeatureCollection', features: [] };
const GEO = ['homeline', 'ghost', 'route', 'tunline', 'measure', 'kmark', 'tunnel', 'ferry', 'poi', 'hut', 'home', 'lm', 'town', 'badge', 'cursor'];
const MAJOR = ['food', 'camp', 'bike', 'train', 'pharm', 'hosp', 'fuel', 'eat'], MINOR = ['water', 'wc', 'shelter', 'fix'];

let map, geolocate, popup;
class Button {
  constructor(id, title, svg, onClick) { Object.assign(this, { id, title, svg, onClick }); }
  onAdd() {
    this.el = document.createElement('div'); this.el.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    this.el.innerHTML = `<button type="button" id="${this.id}" title="${this.title}" aria-label="${this.title}">${this.svg}</button>`;
    this.el.firstChild.onclick = this.onClick;
    return this.el;
  }
  onRemove() { this.el.remove(); }
}
const ICON_LAYERS = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M12 3.5 3 8.4l9 4.9 9-4.9-9-4.9Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m5.2 11.9-2.2 1.2 9 4.9 9-4.9-2.2-1.2M5.2 16.1 3 17.3l9 4.9 9-4.9-2.2-1.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const ICON_FIT = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const src = {};                     // latest GeoJSON per source, re-applied after a base map change
const reg = { lm: [], hut: [], tunnel: [], ferry: [], home: [] };
let seq = [], selected = null;
const styleCache = {};

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fc = features => ({ type: 'FeatureCollection', features });
const pt = (lon, lat, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [lon, lat] } });
// Line widths by zoom. Far out the line is a little heavier than it would be to scale: the paper maps draw their borders
// and main roads in the same reds and purples, and the route has to stand out among them.
const W = m => ['interpolate', ['linear'], ['zoom'], 4, 2.5 * m, 8, 3.4 * m, 12, 4.6 * m, 16, 7.5 * m];

async function baseStyle(id) {
  const b = BASES.find(x => x.id === id) || BASES[0];
  if (b.style) {
    if (!styleCache[id]) { const r = await fetch(b.style); if (!r.ok) throw new Error('style ' + r.status); styleCache[id] = await r.json(); }
    return JSON.parse(JSON.stringify(styleCache[id]));
  }
  return { version: 8, glyphs: GLYPHS,
    sources: { base: { type: 'raster', tiles: [viaCache(b.tiles)], tileSize: 256, maxzoom: b.max, attribution: b.attr } },
    layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#dfe7ea' } }, { id: 'base', type: 'raster', source: 'base' }] };
}

function layers() {
  const round = { 'line-cap': 'round', 'line-join': 'round' };
  const sym = (id, source, extra = {}, layout = {}, paint = {}) => Object.assign({ id, type: 'symbol', source,
    layout: Object.assign({ 'icon-image': ['concat', 'o-', ['get', 'c']], 'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 9, 0.72, 13, 0.95],
      'icon-padding': 1, 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 }, layout),
    paint: Object.assign({ 'text-color': '#11261f', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.5 }, paint) }, extra);
  const town = (id, filter, anchors) => ({ id, type: 'symbol', source: 'town', minzoom: 2.5, maxzoom: 10.5, filter,
    layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11.5, 8, 13], 'text-variable-anchor': anchors, 'text-radial-offset': 1.35, 'text-justify': 'auto',
      'text-max-width': 8, 'symbol-sort-key': ['get', 'r'], 'text-padding': 2 },
    paint: { 'text-color': '#11261f', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.8 } });
  return [
    // the signed cycle routes come in a blue-violet close to the route's own: turned to teal, which nothing else uses
    { id: 'cycle', type: 'raster', source: 'cycle', paint: { 'raster-opacity': 0.7, 'raster-hue-rotate': 305 } },
    // the bus home drives the last three stages backwards: drawn beside the route, not under it
    { id: 'home-bus', type: 'line', source: 'homeline', filter: ['==', ['get', 'k'], 'bus'], minzoom: 5.5,
      paint: { 'line-color': COLORS.home, 'line-width': 2.4, 'line-dasharray': [3, 2.2], 'line-offset': ['interpolate', ['linear'], ['zoom'], 6, 5, 12, 9] } },
    { id: 'home-ship', type: 'line', source: 'homeline', filter: ['==', ['get', 'k'], 'ship'], paint: { 'line-color': COLORS.home, 'line-width': 1.8, 'line-opacity': 0.75, 'line-dasharray': [0.8, 3] } },
    { id: 'ghost-case', type: 'line', source: 'ghost', layout: round, paint: { 'line-color': '#ffffff', 'line-width': W(1.15), 'line-opacity': 0.75 } },
    // in the route's own magenta, not violet: the paper maps draw county borders as violet dashes
    { id: 'ghost', type: 'line', source: 'ghost', paint: { 'line-color': COLORS.route, 'line-width': W(0.7), 'line-opacity': 0.6, 'line-dasharray': [1.6, 1.3] } },
    { id: 'ghost-name', type: 'symbol', source: 'ghost', minzoom: 5.5, layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 't'], 'text-font': ['Noto Sans Regular'],
      'text-size': 11.5, 'text-max-angle': 35, 'text-padding': 4 }, paint: { 'text-color': '#8a1157', 'text-halo-color': 'rgba(255,255,255,.95)', 'text-halo-width': 1.8 } },
    { id: 'route-case', type: 'line', source: 'route', filter: ['!=', ['get', 'k'], 'f'], layout: round, paint: { 'line-color': '#ffffff', 'line-width': W(1.7) } },
    { id: 'route-paved', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'p'], layout: round, paint: { 'line-color': ['case', ['==', ['get', 'o'], 1], COLORS.route2, COLORS.route], 'line-width': W(1) } },
    { id: 'route-gravel-base', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'g'], layout: { 'line-join': 'round' }, paint: { 'line-color': COLORS.gravelInk, 'line-width': W(1.28) } },
    { id: 'route-gravel', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'g'], layout: { 'line-join': 'round' }, paint: { 'line-color': COLORS.gravel, 'line-width': W(0.78), 'line-dasharray': [1.5, 1.2] } },
    // a tunnel: the stretch keeps its full line, with a white dashed core that shows how far it goes
    { id: 'route-tunnel', type: 'line', source: 'tunline', minzoom: 8, paint: { 'line-color': '#ffffff', 'line-width': W(0.42), 'line-dasharray': [1.4, 1.4] } },
    // a boat: dashes in the stage's own colour on a white bed (the paper maps draw their own ferry lines and borders as dark dashes)
    { id: 'route-ferry-case', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'f'], layout: round, paint: { 'line-color': '#ffffff', 'line-width': W(1.25), 'line-opacity': 0.9 } },
    { id: 'route-ferry', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'f'], paint: { 'line-color': ['case', ['==', ['get', 'o'], 1], COLORS.route2, COLORS.route], 'line-width': W(0.7), 'line-dasharray': [1.6, 1.5] } },
    { id: 'measure', type: 'line', source: 'measure', layout: round, paint: { 'line-color': '#00c2ff', 'line-width': W(1.9), 'line-opacity': 0.55 } },
    { id: 'ghost-hit', type: 'line', source: 'ghost', paint: { 'line-color': '#000', 'line-width': 20, 'line-opacity': 0.01 } },
    { id: 'route-hit', type: 'line', source: 'route', paint: { 'line-color': '#000', 'line-width': 22, 'line-opacity': 0.01 } },
    // kilometres of the open stage, as in the road book: every 10 km, and every 5 km from zoom 11
    { id: 'kmark', type: 'symbol', source: 'kmark', minzoom: 9, filter: ['step', ['zoom'], ['==', ['get', 'm'], 1], 11, true],
      layout: { 'text-field': ['get', 't'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-padding': 2, 'text-allow-overlap': false },
      paint: { 'text-color': '#ffffff', 'text-halo-color': COLORS.ink, 'text-halo-width': 2.2 } },
    sym('poi-minor', 'poi', { minzoom: 10.5 }, { 'text-field': ['step', ['zoom'], '', 14, ['get', 'n']] }),
    sym('poi-major', 'poi', { minzoom: 8.5 }, { 'text-field': ['step', ['zoom'], '', 13, ['get', 'n']] }),
    sym('hut', 'hut', { minzoom: 6 }, { 'icon-image': 'o-hut', 'text-field': ['step', ['zoom'], '', 11, ['get', 'n']] }),
    sym('home', 'home', { minzoom: 5.5 }, { 'icon-image': 'o-home', 'icon-allow-overlap': true, 'text-field': ['step', ['zoom'], '', 7, ['get', 'n']] }, { 'icon-opacity': ['case', ['==', ['get', 'k'], 'alt'], 0.6, 1] }),
    // where the stages start: the towns the plan is known by. The few that divide the trip show from far out, the rest closer in.
    town('town', ['step', ['zoom'], ['all', ['==', ['get', 'r'], 0], ['!=', ['get', 'e'], 1]], 6.4, ['!=', ['get', 'e'], 1]], ['top', 'left', 'right', 'bottom']),
    // the name of the place where the trip ends goes above it or to its left: on a phone the map buttons stand to its right
    town('town-end', ['==', ['get', 'e'], 1], ['bottom', 'right', 'top']),
    sym('lm', 'lm', {}, { 'text-field': ['step', ['zoom'], '', 9.5, ['get', 'n']], 'symbol-sort-key': ['case', ['==', ['get', 'c'], 'sight'], 0, 1] }),
    // Tunnels and boats decide a day, so they are always drawn and placed before every other marker.
    // The long tunnels show from the zoom a stage opens at on a phone; the short ones come in closer.
    sym('tunnel', 'tunnel', { minzoom: 8, filter: ['<', ['get', 'len'], 500] }, { 'icon-image': 'o-tunnel', 'icon-allow-overlap': true, 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.55, 13, 0.85] }),
    sym('tunnel-long', 'tunnel', { minzoom: 6.5, filter: ['>=', ['get', 'len'], 500] }, { 'icon-image': 'o-tunnel', 'icon-allow-overlap': true,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 6.5, 0.5, 13, 0.85], 'text-field': ['step', ['zoom'], '', 10.5, ['get', 'l']] }),
    sym('ferry', 'ferry', { minzoom: 5 }, { 'icon-image': 'o-ferry', 'icon-allow-overlap': true, 'text-field': ['step', ['zoom'], '', 9, ['get', 'n']] }),
    { id: 'badge', type: 'symbol', source: 'badge', layout: { 'icon-image': ['concat', 'n', ['get', 'n']], 'icon-padding': 1,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 4, 0.62, 9, 0.9], 'symbol-sort-key': ['get', 'i'] } },
    { id: 'cursor', type: 'circle', source: 'cursor', paint: { 'circle-radius': 7, 'circle-color': COLORS.ink, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } },
  ];
}

function overlays() {
  if (!map) return;
  addIcons(map);
  if (!map.getSource('cycle')) map.addSource('cycle', { type: 'raster', tiles: [viaCache('https://tile.waymarkedtrails.org/cycling/{z}/{x}/{y}.png')], tileSize: 256, maxzoom: 17,
    attribution: 'Cycle routes: <a href="https://cycling.waymarkedtrails.org" target="_blank" rel="noopener">Waymarked Trails</a>' });
  for (const id of GEO) if (!map.getSource(id)) map.addSource(id, Object.assign({ type: 'geojson', data: src[id] || EMPTY },
    id === 'poi' ? { attribution: 'Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' } : {}));
  for (const l of layers()) if (!map.getLayer(l.id)) map.addLayer(l);
  applyCats(); applySelection(); applyTerrain(false);
  map.setLayoutProperty('cycle', 'visibility', S.cycle ? 'visible' : 'none');
}
function setData(id, data) { src[id] = data; const s = map && map.getSource(id); if (s) s.setData(data); }

function applyCats() {
  if (!map || !map.getLayer('lm')) return;
  const vis = (id, on) => map.getLayer(id) && map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  const lmCats = ['sight', 'detour'].filter(c => S.cats[c]);
  map.setFilter('lm', ['in', ['get', 'c'], ['literal', lmCats]]);
  vis('lm', lmCats.length > 0);
  ['ghost', 'ghost-case', 'ghost-name', 'ghost-hit'].forEach(id => vis(id, S.cats.ghost !== false));
  vis('hut', S.cats.hut); vis('tunnel', S.cats.tunnel); vis('tunnel-long', S.cats.tunnel); vis('route-tunnel', S.cats.tunnel); vis('ferry', S.cats.ferry);
  ['home', 'home-bus', 'home-ship'].forEach(id => vis(id, S.cats.home));
  map.setFilter('poi-major', ['in', ['get', 'c'], ['literal', MAJOR.filter(c => S.cats[c])]]);
  map.setFilter('poi-minor', ['in', ['get', 'c'], ['literal', MINOR.filter(c => S.cats[c])]]);
}
function applySelection() {
  if (!map || !map.getLayer('route-paved')) return;
  // The open stage is told apart by weight, not by fading the rest: a see-through line turns muddy over the roads
  // under it and ends up the lilac of the paper map's county borders. The others stay in full colour, thinner; the
  // open stage is wider and drawn on top.
  const is = ['==', ['get', 'i'], selected];
  const two = (a, b) => ['interpolate', ['linear'], ['zoom'], 4, ['case', is, a[0], b[0]], 8, ['case', is, a[1], b[1]], 12, ['case', is, a[2], b[2]], 16, ['case', is, a[3], b[3]]];
  const width = (id, m, a, b) => map.setPaintProperty(id, 'line-width', selected == null ? W(m) : two(a, b));
  width('route-case', 1.7, [5.6, 7.6, 10.4, 16.5], [4.0, 4.2, 5.6, 9.0]);
  width('route-paved', 1, [2.8, 3.8, 5.1, 8.2], [2.0, 2.1, 2.8, 4.5]);
  width('route-gravel-base', 1.28, [3.6, 4.9, 6.5, 10.5], [2.6, 2.7, 3.6, 5.8]);
  width('route-gravel', 0.78, [2.2, 3.0, 4.0, 6.4], [1.6, 1.65, 2.2, 3.5]);
  map.setPaintProperty('route-case', 'line-opacity', selected == null ? 0.92 : ['case', is, 0.95, 0.9]);
  map.setPaintProperty('route-paved', 'line-opacity', selected == null ? 1 : ['case', is, 1, 0.92]);
  for (const id of ['route-case', 'route-paved', 'route-gravel-base', 'route-gravel']) map.setLayoutProperty(id, 'line-sort-key', selected == null ? 0 : ['case', is, 1, 0]);
  // what has been ridden is drawn in dark ink: day by day the dark part grows north
  const rode = ['in', ['get', 'i'], ['literal', seq.map((it, i) => (S.done[it.st.name] ? i : -1)).filter(i => i >= 0)]];
  for (const id of ['route-paved', 'route-ferry']) if (map.getLayer(id)) map.setPaintProperty(id, 'line-color', ['case', rode, COLORS.ink, ['==', ['get', 'o'], 1], COLORS.route2, COLORS.route]);
  // Stage numbers: the open stage as a dark disc that is always placed, ridden stages green as in the list, and
  // when they crowd each other the first stage and every fifth one win.
  if (map.getLayer('badge')) {
    const cur = selected == null ? -1 : selected;
    const done = ['in', ['get', 'n'], ['literal', seq.filter(it => S.done[it.st.name]).map(it => String(it.n))]];
    map.setLayoutProperty('badge', 'icon-image', ['concat', ['case', ['==', ['get', 'i'], cur], 's', done, 'd', 'n'], ['get', 'n']]);
    map.setLayoutProperty('badge', 'symbol-sort-key', ['case', ['==', ['get', 'i'], cur], -1, ['any', ['==', ['get', 'i'], 0], ['==', ['%', ['+', ['get', 'i'], 1], 5], 0]], 0, 1]);
  }
}
function applyTerrain(animate) {
  if (!map || !map.getLayer('route-paved')) return;      // style not in yet; overlays() calls this again
  const needDem = S.terrain || S.base === 'street';
  if (needDem && !map.getSource('dem')) map.addSource('dem', { type: 'raster-dem', tiles: [viaCache('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png')],
    encoding: 'terrarium', tileSize: 256, maxzoom: 13, attribution: 'Terrain: <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen, AWS</a>' });
  if (S.base === 'street' && !map.getLayer('hill')) {
    const first = (map.getStyle().layers.find(l => l.type === 'symbol') || {}).id;
    map.addLayer({ id: 'hill', type: 'hillshade', source: 'dem', paint: { 'hillshade-exaggeration': 0.3, 'hillshade-shadow-color': '#3b4a45' } }, first);
  }
  try {
    map.setTerrain(S.terrain ? { source: 'dem', exaggeration: 1.3 } : null);
    gestures();
    if (animate) map.easeTo(S.terrain ? { pitch: 58, duration: 700 } : { pitch: 0, bearing: 0, duration: 500 });
    else if (S.terrain && map.getPitch() < 5) map.jumpTo({ pitch: 58 });
  } catch (e) { console.warn('terrain', e); }
  night();
}

// Height of the panel in its lowest position (set in the style sheet as --peek).
export const peekPx = () => { const probe = document.getElementById('peekprobe'); return (probe && probe.offsetHeight) || 138; };
// Room to leave free around what the camera is asked to show: the panel on a phone covers the lower part of the map.
// Only ever handed to a single camera move. (Given to easeTo as "padding" it would stick to the map and add up.)
// Where the middle of the free part of the map lies, measured from the middle of the map (for moves that centre on a point).
function freeOffset() { const p = padding(); return [(p.left - p.right) / 2, (p.top - p.bottom) / 2]; }
// wide: for the whole route, whose two ends carry town names that must stay clear of the screen edge and the map buttons.
function padding(wide) {
  const box = map.getContainer(), w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
  let p = { top: 56, bottom: 56, left: 56, right: 76 };
  if (isSheet()) {
    const sheet = document.getElementById('app').dataset.sheet;
    const vis = sheet === 'half' ? (h - 54) * 0.54 : sheet === 'full' ? 0 : peekPx();
    p = { top: 64, bottom: vis + 46, left: wide ? 60 : 28, right: wide ? 104 : 56 };          // (left: room for the name of the westernmost town, Bergen)       // clear of the scale bar and the map credits, which sit just above the panel
  }
  const fit = (a, b, size) => { const sum = p[a] + p[b], max = Math.max(0, size - 90); if (sum > max) { p[a] *= max / sum; p[b] *= max / sum; } };
  fit('top', 'bottom', h); fit('left', 'right', w);          // never more than the map has
  return p;
}
// What the camera was last asked to show by the app itself. When the panel moves and the user has not touched the map since,
// the same view is fitted again, so that what was shown is not left under the panel.
let lastFit = null, touched = false;
export function refit() {
  if (!map) return;
  if (locateState() === 'lock') { followNow(220); return; }
  if (lastFit && !touched) fitBox(...lastFit.box, Object.assign({}, lastFit.opts, { duration: 220 }), true);
}

// ---------- public ----------
// ---------- when the phone takes the graphics away ----------
// A phone that needs memory takes the graphics context from an app in the background. The map library gets a new one
// back, but its tiles still point into the dead one and the map stays black. The cure is to build the map again:
// the route, the markers and the choices come back from what this module keeps (src, reg, selected).
let lost = false, rebuilding = false, wired = false;
async function rebuild() {
  if (rebuilding || !map) return;
  rebuilding = true;
  const el = map.getContainer(), was = locateState();
  const cam = { center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() };
  if (S.terrain) { S.terrain = false; save(); bus.emit('toast', '3D terrain was switched off, because the phone ran short of memory for the map.'); }
  try { map.remove(); } catch (e) { /* already gone */ }
  map = null; geolocate = null;
  try {
    await initMap(el);
    map.jumpTo(S.terrain ? cam : Object.assign(cam, { pitch: 0, bearing: 0 }));
    if (was !== 'off' && was !== 'error') startLocate();
    bus.emit('map-rebuilt');
  } catch (e) {
    console.error(e);
    el.innerHTML = '<div class="pad"><p>The map has stopped.</p><button type="button" class="btn">Start the app again</button></div>';
    el.querySelector('button').addEventListener('click', () => location.reload());
  }
  lost = false; rebuilding = false;
}
export const mapLost = () => lost;

export async function initMap(el) {
  let style;
  try { style = await baseStyle(S.base); } catch (e) { S.base = 'topo'; style = await baseStyle('topo'); }
  maplibregl.addProtocol('olnk', loadTile);
  maplibregl.addProtocol('olnkg', loadGlyphs);
  map = new maplibregl.Map({ container: el, style, center: [15.5, 65.2], zoom: 3.7, pitch: S.terrain ? 58 : 0, attributionControl: false, maxPitch: 70, fadeDuration: 120,
    transformRequest: (url, type) => (type === 'Glyphs' && /^https:/.test(url) ? { url: 'olnkg://' + url }
      : type === 'Tile' && /^https:\/\/tiles\.openfreemap\.org\//.test(url) ? { url: viaCache(url) } : undefined) });
  map.on('styleimagemissing', e => addBadge(map, e.id));
  map.on('webglcontextlost', () => { lost = true; });
  map.on('webglcontextrestored', () => { rebuild(); });
  if (document.fonts && document.fonts.load) document.fonts.load('700 13px "Barlow Semi Condensed"').then(() => redrawBadges(map)).catch(() => {});
  if (!wired) {                    // things that belong to the page, not to one map: set up once, also when the map is built again
    wired = true;
    // the names come back once there is a connection again
    window.addEventListener('online', () => { if (glyphGaps) { glyphGaps = false; setBase(S.base); } });
    window.addEventListener('resize', () => { if (map) map.resize(); });
    setTimeout(() => trimTiles().catch(() => {}), 8000);
    // back on screen with the context still gone: the phone has not given it back by itself
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && lost) setTimeout(() => { if (lost) rebuild(); }, 1500); });
    if (window.matchMedia) { const dark = matchMedia('(prefers-color-scheme: dark)'); const on = () => night(); if (dark.addEventListener) dark.addEventListener('change', on); else if (dark.addListener) dark.addListener(on); }
    // The control's own button switches tracking off when pressed while following. A rider presses it to come back to the dot:
    // here it only ever starts or re-centres. Stopping is done in the Tools tab.
    el.addEventListener('click', e => {
      if (!e.target.closest || !e.target.closest('.maplibregl-ctrl-geolocate')) return;
      e.stopPropagation(); e.preventDefault();
      if (locateState() !== 'lock') startLocate();
    }, true);
  }
  map.on('error', e => { if (!/tile|Failed to fetch|aborted|AbortError/i.test(String(e && e.error && e.error.message))) console.warn('map', e && e.error); });
  // A move made by a finger or the mouse (not by the app, not by the follow view) means the user has chosen what to look at.
  // The map library ends its follow view on any such move. A rider who only zooms wants to look closer, not to stop following:
  // when a move that started while following has changed the zoom, follow again at the zoom just chosen. A plain drag stays free.
  let gesture = null;
  map.on('movestart', e => { if (!e.originalEvent) return; touched = true; if (!gesture) gesture = { lock: locateState() === 'lock', zoom: map.getZoom() }; });
  map.on('moveend', () => {
    const g = gesture; gesture = null;
    // (zoomed out past the level of a day's ride, the rider wants the overview: following ends there)
    if (g && g.lock && fix && Math.abs(map.getZoom() - g.zoom) > 0.08 && map.getZoom() >= 9 && locateState() === 'background') startLocate();
  });
  // the note about missing map pictures goes as soon as a picture of this place is on screen, wherever it came from
  map.on('idle', () => { if (missShown && drawn() === true) setMiss(false); });
  // Flat maps stay flat and north up: two fingers zoom, they do not tilt or turn the map. (3D terrain switches both back on.)
  gestures();
  map.on('style.load', overlays);
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  // Follow at zoom 13: about 1.5 km across a phone, and close to the detail that "Save map for offline" keeps.
  // timeout: how long one position may take before the browser reports a failure. A cold start outdoors needs more than the usual 6 s.
  geolocate = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true, maximumAge: 5000, timeout: 25000 }, trackUserLocation: true,
    fitBoundsOptions: { maxZoom: FOLLOW_ZOOM } });
  map.addControl(geolocate, 'top-right');
  // With the panel all the way up nobody sees the map: the follow camera then rests (no redrawing, no map pictures
  // fetched for places that scroll past unseen) and catches up when the panel comes down, see uncover().
  libFollow = geolocate._updateCamera;
  if (typeof libFollow === 'function') geolocate._updateCamera = pos => { if (covered()) held = pos; else { held = null; follow(pos, false); } };
  else libFollow = null;
  map.addControl(new Button('btn-layers', 'Map and markers', ICON_LAYERS, () => bus.emit('ui-layers')), 'top-right');
  map.addControl(new Button('btn-fit', 'Show the whole route', ICON_FIT, () => fitAll()), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  const tell = () => bus.emit('gps-state', locateState());
  geolocate.on('geolocate', e => { fix = [e.coords.longitude, e.coords.latitude]; course(e.coords);
    bus.emit('gps', { lat: e.coords.latitude, lon: e.coords.longitude, acc: e.coords.accuracy, speed: e.coords.speed, heading: e.coords.heading, time: e.timestamp }); tell(); });
  for (const ev of ['trackuserlocationstart', 'trackuserlocationend', 'userlocationfocus', 'userlocationlostfocus']) geolocate.on(ev, tell);
  geolocate.on('error', e => { bus.emit('gps-error', e); tell(); });
  // focusAfterOpen: the keyboard stays where it was (a row in a list), it is not thrown into the popup
  popup = new maplibregl.Popup({ closeButton: true, maxWidth: popWidth(), offset: 14, focusAfterOpen: false });
  map.on('click', onClick);
  const hot = ['route-hit', 'ghost-hit', 'lm', 'hut', 'home', 'poi-major', 'poi-minor', 'tunnel', 'tunnel-long', 'ferry', 'badge'];
  map.on('mousemove', e => {
    const f = map.queryRenderedFeatures(e.point, { layers: hot.filter(id => map.getLayer(id)) });
    map.getCanvas().style.cursor = measuring ? 'crosshair' : f.length ? 'pointer' : '';
  });
  return map;                      // the route is drawn as soon as the style is in; nothing waits for it
}
export const getMap = () => map;
let held = null;                 // the last position the follow camera skipped while the map was covered
let libFollow = null;            // the map library's own "move the camera to this position"
const covered = () => isSheet() && document.getElementById('app').dataset.sheet === 'full';
// One move of the follow camera: the rider goes to the middle of the part of the map that the panel leaves free at this
// moment, and only a short hop is animated (a long glide fetches a screenful of map pictures for every step of the way).
function follow(pos, jump) {
  const o = geolocate.options.fitBoundsOptions;
  if (o) { o.padding = padding(); o.duration = !jump && hop(pos.coords.longitude, pos.coords.latitude, o.maxZoom || FOLLOW_ZOOM) ? 300 : 0; }
  lastFit = null;                // the map shows the rider now: a stage that was fitted earlier is not brought back when the panel moves
  libFollow(pos);
}
export function uncover() { if (held && geolocate && libFollow && locateState() === 'lock') follow(held, true); held = null; }
export function resize() { if (map) map.resize(); }

// ---------- where am I ----------
// The control's own button is a toggle: pressed while it is looking or following, it switches tracking off.
// These functions say what is wanted instead, whatever state the control is in.
const FOLLOW_ZOOM = 13;
let fix = null;                              // the last position as [lon, lat]
// A small arrow on the blue dot for the way the rider is moving (from the positions themselves, so it needs no compass
// and no permission). It shows only while moving: standing still, a phone has no idea which way it points.
function course(c) {
  const dot = map && map.getContainer().querySelector('.maplibregl-user-location-dot');
  if (!dot) return;
  let a = dot.querySelector('i');
  if (!a) a = dot.appendChild(document.createElement('i'));
  const ok = typeof c.heading === 'number' && !isNaN(c.heading) && c.speed > 1;
  a.hidden = !ok;
  if (ok) a.style.transform = `translate(-50%,-50%) rotate(${c.heading - map.getBearing()}deg) translateY(-15px)`;
}
// Bring the rider to the middle of the free part of the map without ending the follow view.
function followNow(duration = 0) { if (map && fix) map.easeTo({ center: fix, offset: freeOffset(), duration }, { geolocateSource: true }); }
function gestures() {
  if (!map) return;
  const flat = !S.terrain;
  try {
    if (flat) { map.touchPitch.disable(); map.touchZoomRotate.disableRotation(); map.dragRotate.disable(); if (map.getPitch() || map.getBearing()) map.jumpTo({ pitch: 0, bearing: 0 }); }
    else { map.touchPitch.enable(); map.touchZoomRotate.enableRotation(); map.dragRotate.enable(); }
  } catch (e) { /* an older library without these handlers */ }
}
// The paper maps can be dimmed for reading in a tent ("Dim the map" in the layers dialog). It is the rider's choice and
// does not follow the phone's dark mode: a phone left in dark mode would give a dim map in sunlight. The route and the symbols keep their strength.
function night() {
  if (!map) return;
  const dark = !!S.dim, sheet = dark && S.base === 'street';
  // Streets is a map of many layers, not one picture: it is dimmed by a dark sheet laid over it, under the route and the markers
  if (map.getLayer('dimmer') && !sheet) map.removeLayer('dimmer');
  else if (sheet && !map.getLayer('dimmer') && map.getLayer('cycle')) map.addLayer({ id: 'dimmer', type: 'background', paint: { 'background-color': '#10201c', 'background-opacity': 0.45 } }, 'cycle');
  if (!map.getLayer('base')) return;
  map.setPaintProperty('base', 'raster-brightness-max', dark ? 0.6 : 1);
  // Far out, Topo draws national and county borders as purple bands as heavy as the route: paler there, full colour from zoom 9.5
  const sat = dark ? -0.2 : 0;
  map.setPaintProperty('base', 'raster-saturation', S.base === 'topo' ? ['interpolate', ['linear'], ['zoom'], 5.5, Math.min(sat, -0.6), 9.5, sat] : sat);
  map.setPaintProperty('base', 'raster-brightness-min', S.base === 'topo' && !dark ? ['interpolate', ['linear'], ['zoom'], 5.5, 0.12, 9, 0] : 0);
  if (map.getLayer('bg')) map.setPaintProperty('bg', 'background-color', dark ? '#1d2a2d' : '#dfe7ea');
}
export function setDim() { night(); }
const WATCH = { OFF: 'off', WAITING_ACTIVE: 'waiting', ACTIVE_LOCK: 'lock', BACKGROUND: 'background', ACTIVE_ERROR: 'error', BACKGROUND_ERROR: 'error' };
// 'off' | 'waiting' (no position yet) | 'lock' (the map follows) | 'background' (tracking, map moved away) | 'error'
export function locateState() { return geolocate ? WATCH[geolocate._watchState] || 'off' : 'off'; }
// Start tracking, or bring the map back to the rider when it is already tracking.
export function startLocate(tries = 0) {
  if (!geolocate) return;
  // the control sets itself up a moment after the map is made; a call that comes before that waits for it
  if (!geolocate._setup) { if (tries < 20) setTimeout(() => startLocate(tries + 1), 250); return; }
  const s = locateState();
  // Follow at the zoom the rider last chose for it, or the one on screen when that is closer, with the dot in the free part of the map.
  const z = map.getZoom(), own = s === 'background' && z >= 9 ? z : Math.max(S.followZoom || FOLLOW_ZOOM, Math.min(16, z));
  // (kept for the next ride only when it is a zoom to ride by: a look at the whole day while following is not a new habit)
  if (s === 'background' && z >= 11 && Math.abs((S.followZoom || FOLLOW_ZOOM) - z) > 0.3) { S.followZoom = Math.min(17, Math.round(z * 10) / 10); save(); }
  // (as padding, not as an offset: the library applies an offset twice when it fits bounds)
  geolocate.options.fitBoundsOptions = { maxZoom: own, padding: padding(), linear: true, duration: s === 'lock' ? 300 : 0 };
  touched = false;
  if (s === 'waiting' || s === 'lock') { followNow(220); return; }
  if (s === 'error') geolocate.trigger();                 // off first, then on again
  // After one refusal the control greys out its own button for good. Location may have been allowed since.
  const b = geolocate._geolocateButton;
  if (b && b.disabled) {
    b.disabled = false; b.title = 'Find my location'; b.setAttribute('aria-label', b.title);
    // The library counts its position watches, and every watch after the first gets weaker settings (old positions, no
    // waiting for a new one). A refusal leaves that count one too high. A control that is added and taken away sets it back.
    try { const spare = new maplibregl.GeolocateControl({}); map.addControl(spare); map.removeControl(spare); } catch (e) { /* the library has changed: nothing lost */ }
  }
  geolocate.trigger();
}
export function stopLocate() {
  if (!geolocate) return;
  const s = locateState();
  if (s === 'off') return;
  if (s === 'background') { geolocate.trigger(); geolocate.trigger(); map.stop(); }     // via "follow" to "off", without the jump back to the rider
  else geolocate.trigger();
}

export async function setBase(id) {
  if (!map) return false;
  let style;
  try { style = await baseStyle(id); } catch (e) { bus.emit('toast', 'That map could not be loaded. Are you offline?'); return false; }
  S.base = id; save();
  clearTimeout(missTimer); missed = got = 0; setMiss(false);          // another map: what was said about the old one no longer holds
  map.setStyle(style, { diff: false });
  return true;
}
// The stage numbers on the map follow what has been marked as ridden.
let doneSig = '';
export function refreshDone() {
  const sig = seq.filter(it => S.done[it.st.name]).map(it => it.n).join();
  if (sig !== doneSig) { doneSig = sig; applySelection(); }
}
export function setCycle(on) { S.cycle = on; save(); if (map && map.getLayer('cycle')) map.setLayoutProperty('cycle', 'visibility', on ? 'visible' : 'none'); }
export function setTerrain(on) { S.terrain = on; save(); applyTerrain(true); }
export function refreshCats() { applyCats(); }

// Draw the chosen route. seqNow = result of sequence(); ghosts = alternatives that are switched off.
export function setRoute(seqNow, ghosts) {
  seq = seqNow;
  const lines = [], badges = [], lm = [], hut = [], tun = [], tunl = [], fer = [], towns = [];
  reg.lm = []; reg.hut = []; reg.tunnel = []; reg.ferry = [];
  seq.forEach((it, i) => {
    const st = it.st;
    for (const r of runs(st)) lines.push({ type: 'Feature', properties: { i, k: 'pgf'[r.type], o: i % 2 }, geometry: { type: 'LineString', coordinates: r.coords } });
    let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
    badges.push(pt(st.lon[b], st.lat[b], { n: String(it.n), i }));      // drawn with the image "n" + number, see icons.js
    st.lm.forEach(l => { reg.lm.push({ l, i }); lm.push(pt(l.ll[1], l.ll[0], { r: reg.lm.length - 1, c: l.k === 'd' ? 'detour' : 'sight', n: l.n })); });
    st.huts.forEach(h => { reg.hut.push({ h, i }); hut.push(pt(h.ll[1], h.ll[0], { r: reg.hut.length - 1, n: h.n })); });
    st.tunnels.forEach(t => { reg.tunnel.push({ t, i }); tun.push(pt(t.ll[1], t.ll[0], { r: reg.tunnel.length - 1, n: t.n, len: t.len, l: t.len >= 1000 ? (t.len / 1000).toFixed(1) + ' km' : '' }));
      const c = []; climbBetween(st, t.km, t.km + t.len / 1000, c); if (c.length > 1) tunl.push({ type: 'Feature', properties: { i }, geometry: { type: 'LineString', coordinates: c } }); });
    // the towns where stages start (and where the trip ends); r 0 = the ones that divide the trip: first, last, and where a part or a rest day begins
    const key = i === 0 || it.part !== seq[i - 1].part || seq[i - 1].rest;
    // (a stage named by the town its first boat leaves from has its name there, at the quay; one named by where the boat lands, at the landing)
    const dep = startName(st) !== st.from ? 0 : b;
    towns.push(pt(st.lon[dep], st.lat[dep], { n: st.from, r: key ? 0 : 1 }));
    if (i === seq.length - 1) towns.push(pt(st.lon[st.n - 1], st.lat[st.n - 1], { n: st.to, r: 0, e: 1 }));
    st.ferries.forEach(f => { reg.ferry.push({ f, i }); fer.push(pt((f.a[1] + f.b[1]) / 2, (f.a[0] + f.b[0]) / 2, { r: reg.ferry.length - 1, n: f.n })); });
  });
  setData('town', fc(towns)); setData('route', fc(lines)); setData('badge', fc(badges)); setData('lm', fc(lm)); setData('hut', fc(hut)); setData('tunnel', fc(tun)); setData('tunline', fc(tunl)); setData('ferry', fc(fer));
  setData('ghost', fc(ghosts.map(g => ({ type: 'Feature', properties: { v: g.id, t: g.title, back: g.back ? 1 : 0 },
    geometry: { type: 'MultiLineString', coordinates: g.stages.flatMap(st => runs(st).filter(r => r.type !== FERRY).map(r => r.coords)) } }))));
}
export function setHome() {
  const H = D.home;
  const line = (enc, k) => { const p = decPoly(enc); return { type: 'Feature', properties: { k }, geometry: { type: 'LineString', coordinates: Array.from(p.lat, (la, i) => [p.lon[i], la]) } }; };
  setData('homeline', fc([line(H.bus, 'bus'), line(H.ship, 'ship')]));
  reg.home = H.pts;
  setData('home', fc(H.pts.map((p, r) => pt(p.ll[1], p.ll[0], { r, n: p.n, k: p.k }))));
}
export function setPois() {
  setData('poi', fc(P.pois.map((p, i) => pt(p[1], p[0], { r: i, c: P.cats[p[2]], n: p[3] || '' }))));
}
export function setSelected(i) {
  selected = i; applySelection();
  // kilometre marks along the open stage
  const marks = [];
  if (i != null && seq[i]) { const st = seq[i].st; for (let k = 5; k < st.km - 2; k += 5) { const p = posAt(st, k); marks.push(pt(p.lon, p.lat, { t: String(k), m: k % 10 === 0 ? 1 : 0 })); } }
  setData('kmark', fc(marks));
}
export function setCursor(lat, lon) { setData('cursor', lat == null ? EMPTY : fc([pt(lon, lat, {})])); }
export function setMeasure(coords) { setData('measure', coords && coords.length > 1 ? fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }]) : EMPTY); }
// Every function below does nothing when the map could not start, so the lists keep working without it.
// Is this camera move a short hop: less than one zoom level, and to a place on or just beside the screen?
// Only such moves are animated. A long glide asks for a screenful of map pictures for every zoom level it passes
// (measured: 7 MB for "find me" where the final picture is 1 MB), and on the road that is mobile data.
function hop(lon, lat, z) {
  const a = map.project([lon, lat]), c = map.getContainer(), w = c.clientWidth, h = c.clientHeight;
  return Math.abs(z - map.getZoom()) < 1 && a.x > -w && a.x < 2 * w && a.y > -h && a.y < 2 * h;
}
export function fitBox(w, s, e, n, opts = {}, again = false) {
  if (!map || !(w < e)) return;
  if (!again) { lastFit = { box: [w, s, e, n], opts }; touched = false; }
  const o = Object.assign({ padding: padding(opts.wide), duration: 700 }, opts);
  let cam = null;
  try { cam = map.cameraForBounds([[w, s], [e, n]], o); } catch (err) { /* the map has no size yet */ }
  if (o.duration && cam && cam.center && !hop(cam.center.lng, cam.center.lat, cam.zoom)) o.duration = 0;
  map.fitBounds([[w, s], [e, n]], o);
}
export function fitStage(st, opts = {}) {
  const b = st.bbox;
  fitBox(b[0], b[1], b[2], b[3], Object.assign({ maxZoom: 13 }, opts));
}
export function fitAll(opts = {}) {
  let w = 180, s = 90, e = -180, n = -90;
  seq.forEach(it => { const b = it.st.bbox; w = Math.min(w, b[0]); s = Math.min(s, b[1]); e = Math.max(e, b[2]); n = Math.max(n, b[3]); });
  fitBox(w, s, e, n, Object.assign({ wide: true }, opts));
}
// Move to a place, putting it in the middle of the part of the map that the panel leaves free.
export function flyTo(lat, lon, zoom) {
  if (!map) return;
  lastFit = null;
  const z = Math.max(map.getZoom(), zoom || 12);
  map.easeTo({ center: [lon, lat], zoom: z, offset: freeOffset(), duration: hop(lon, lat, z) ? 600 : 0 });
}
// Returns false when there is no map to show it on.
export function showPopupAt(lat, lon, html) {
  if (!map) return false;
  openPopup([lon, lat], html);
  return true;
}
// A popup is put to one side of a point that lies near the edge of the map. It then has to fit in what is left on that side,
// so on a narrow screen it may be two thirds of the width at most.
function popWidth() { return Math.min(290, Math.floor(((map ? map.getContainer().clientWidth : innerWidth) - 24) * 2 / 3)) + 'px'; }
function openPopup(lngLat, html) { popup.setMaxWidth(popWidth()); popup.setLngLat(lngLat).setHTML(html).addTo(map); wirePopup(); }
export const popupOpen = () => !!(popup && popup.isOpen());
// What an alternative adds, in words, for its popup on the map. Set from outside (the Route tab knows how to work it out).
let ghostInfo = null;
export function setGhostInfo(fn) { ghostInfo = fn; }
// While measuring, every tap on the map means "this place on the route", also a tap that lands on a marker.
let measuring = false;
export function setMeasuring(on) { measuring = on; if (map) map.getCanvas().style.cursor = on ? 'crosshair' : ''; }
export function closePopup() { if (popup) popup.remove(); }

// ---------- clicks ----------
const stageLine = i => (seq[i] ? `<span class="x">Stage ${seq[i].n}, ${esc(seq[i].st.name)}</span>` : '');
const goBtn = (i, label = 'Open this stage') => (seq[i] ? `<button class="go" data-go="${i}">${label}</button>` : '');
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const act = (href, label, out) => `<a class="pact" href="${href}"${out ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`;
// A place in the phone's own map app, for directions off the route. An iPhone gets Apple Maps first.
const mapsLinks = (lat, lon, name) => (IOS ? act(`https://maps.apple.com/?ll=${lat},${lon}&q=${encodeURIComponent(name || 'Place')}`, 'Apple Maps', 1) : '')
  + act(`https://www.google.com/maps/search/?api=1&query=${lat},${lon}`, 'Google Maps', 1)
  + (fix ? act(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=bicycling`, 'Ride there', 1) : '');          // from where you are, once the app knows where that is
const km = v => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
// Where a place lies on the chosen route: the open stage when the place is on it, else the first stage that has it.
// -> { i, q: { km, off (metres) } } or null
function poiPlace(p) {
  const on = i => (seq[i] ? stagePois(seq[i].st).find(q => q.p === p) : null);
  if (selected != null && on(selected)) return { i: selected, q: on(selected) };
  for (let i = 0; i < seq.length; i++) { const q = on(i); if (q) return { i, q }; }
  return null;
}
// One line that says where something is: "Stage 12, km 27.4, 200 m off the route", and for a rider on the way how far it still is.
function whereLine(i, kmAt, offM) {
  if (i == null || !seq[i]) return '';
  let s = `Stage ${seq[i].n}, km ${kmAt < 100 ? kmAt.toFixed(1) : Math.round(kmAt)}${offM >= 150 ? `, ${farText(offM)} off the route` : ''}`;
  const g = A.gps;
  if (g && g.i != null && (A.track === 'lock' || A.track === 'background') && (i > g.i || (i === g.i && kmAt > g.km + 0.2))) {
    // (on a boat, or just ashore: from the far quay, and on board with what is left of the crossing, see locate.js)
    const d = stretch(g.i, g.fromKm != null ? g.fromKm : g.km, i, kmAt), t = d.t + Math.max(0, (g.landAt || 0) - Date.now()) / 3600000;
    if (d.km < 300) s += `. From you: ${d.km < 10 ? d.km.toFixed(1) : Math.round(d.km)} km, ${Math.round(d.up / 10) * 10} m up, about ${Math.floor(t)} h ${String(Math.round(t % 1 * 60)).padStart(2, '0')}`;
  }
  return `<span class="x">${esc(s)}</span>`;
}
// ymd: the day the rider is there, when known. Then the popup also says what the hours are on that day.
export function poiHtml(p, cat, ymd) {
  const ex = p[4] || {};
  const rows = [];
  const place = poiPlace(p);
  if (!ymd && place) ymd = seq[place.i].date;
  const note = noteText(ex.note);
  if (note) rows.push(esc(note[0].toUpperCase() + note.slice(1)));
  if (ex.oh) {
    const week = weekText(ex.oh, ymd || undefined);
    rows.push(week ? esc(week) : 'Hours: ' + esc(ex.oh));
    const day = ymd && hoursOn(ex.oh, ymd);
    if (day) {
      let line = `${dShort(ymd)}: ${day.closed ? 'closed' : day.text}`;
      if (ymd === todayYmd()) {
        const c = osloClock(new Date()), s = openAt(ex.oh, c.ymd, c.min);
        if (s) line = s.open ? `Open now, until ${clock(s.closes)}` : s.opens != null ? `Closed now, opens ${clock(s.opens)}` : 'Closed for today';
      }
      rows.push(`<b${day.closed ? ' class="warn"' : ''}>${esc(line)}</b>`);
    }
  }
  // the map data sometimes holds two numbers in one field: the first one is the one to call
  const ph = ex.ph ? ex.ph.split(/[;,/]/)[0].trim() : '', dial = ph.replace(/[^+\d]/g, '');
  if (ph) rows.push(esc(ph));
  const acts = (dial.replace(/\D/g, '').length >= 8 ? act(`tel:${esc(dial)}`, 'Call') : '') + (ex.web ? act(esc(ex.web), 'Website', 1) : '') + mapsLinks(p[0], p[1], p[3] || ONE[cat]);
  return `<h4>${esc(p[3] || kindOf(p, cat))}</h4>${p[3] && p[3] !== ONE[cat] ? `<span class="x">${esc(kindOf(p, cat))}</span>` : ''}${place ? whereLine(place.i, place.q.km, place.q.off) : ''}${
    rows.length ? `<p>${rows.join('<br>')}</p>` : ''}<div class="pacts">${acts}</div>${place && !(place.i === selected && A.view === 'stage') ? goBtn(place.i) : ''}`;
}
function featureHtml(f) {
  const p = f.properties, id = f.layer.id;
  if (id === 'lm') {
    const { l, i } = reg.lm[p.r];
    return `<h4>${esc(l.n)}</h4>${l.k === 'd' ? `<span class="x">Detour${l.x ? ', ' + esc(l.x[0].toLowerCase() + l.x.slice(1)) : ''}</span>` : ''}<p>${esc(l.t)}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'hut') {
    const { h, i } = reg.hut[p.r];
    const facts = [h.e ? num(h.e) + ' m' : '', h.cap ? h.cap + ' beds' : '', h.lock ? 'DNT key' : ''].filter(Boolean).join(', ');
    return `<h4>${esc(h.n)}</h4><span class="x">${esc(h.c)}</span><p>${h.off <= 1 ? 'By the route' : `About ${h.off} km off the route in a straight line, probably on foot`}${facts ? '<br>' + esc(facts) : ''}${h.op ? '<br>' + esc(h.op) : ''}${h.w ? `<br><a href="${esc(h.w)}" target="_blank" rel="noopener noreferrer">Cabin page on ut.no</a>` : ''}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'tunnel' || id === 'tunnel-long') {
    const { t, i } = reg.tunnel[p.r];
    return `<h4>${esc(t.n)}</h4><span class="x">Tunnel, ${tunLen(t.len)}${t.lit === true ? ', lit' : t.lit === false ? ', not lit' : ''}</span><p>${t.sea ? `It goes ${seaText(t)}.<br>` : ''}${t.note ? `<b>${esc(t.note)}</b>` : t.ban ? 'Tagged as closed to bikes in OpenStreetMap. Check before you rely on it.' : t.own ? 'Bikes have their own lane or tube here.' : 'Lights on and a reflective vest.'}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'ferry') {
    const { f: fy, i } = reg.ferry[p.r];
    return `<h4>${esc(fy.n)}</h4><span class="x">${esc(ferryText(fy))}</span>${stageLine(i)}${fy.ea ? `<button class="go" data-ferry="${p.r}">Next departures</button>` : goBtn(i)}`;
  }
  if (id === 'home') {
    const h = reg.home[p.r];
    return `<h4>${esc(h.n)}</h4><span class="x">${esc(h.x)}</span><p>${esc(h.t)}</p><button class="go" data-view="info">Getting home</button>`;
  }
  if (id === 'poi-major' || id === 'poi-minor') return poiHtml(P.pois[p.r], p.c);
  return '';
}
function wirePopup() {
  const el = popup.getElement();
  if (!el) return;
  el.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => { popup.remove(); bus.emit('select', { i: +b.dataset.go, fly: false, open: true }); }));
  el.querySelectorAll('[data-view]').forEach(b => (b.onclick = () => { popup.remove(); bus.emit('view', b.dataset.view); }));
  el.querySelectorAll('[data-ferry]').forEach(b => (b.onclick = () => { const r = reg.ferry[+b.dataset.ferry]; popup.remove(); bus.emit('ferry', r); }));
  el.querySelectorAll('[data-variant]').forEach(b => (b.onclick = () => { popup.remove(); bus.emit('variant', { id: b.dataset.variant, on: !b.dataset.off, say: true }); }));
}
function onClick(e) {
  const box = [[e.point.x - 9, e.point.y - 9], [e.point.x + 9, e.point.y + 9]];
  const order = ['ferry', 'tunnel-long', 'tunnel', 'lm', 'home', 'hut', 'poi-major', 'poi-minor'].filter(id => map.getLayer(id));
  const hits = measuring ? [] : map.queryRenderedFeatures(box, { layers: order });
  if (hits.length) {
    hits.sort((a, b) => order.indexOf(a.layer.id) - order.indexOf(b.layer.id));
    const f = hits[0], c = f.geometry.coordinates;
    openPopup(c, featureHtml(f));
    return;
  }
  const ll = { lat: e.lngLat.lat, lon: e.lngLat.lng };
  const r = map.queryRenderedFeatures(box, { layers: ['route-hit', 'badge'].filter(id => map.getLayer(id)) });
  if (r.length) {
    // prefer the stage that is already selected when two stages meet under the finger
    const f = r.find(x => x.layer.id === 'badge') || r.find(x => x.properties.i === selected) || r[0];
    bus.emit('mapclick-route', { i: f.properties.i, ...ll });
    return;
  }
  const g = map.queryRenderedFeatures(box, { layers: ['ghost-hit'].filter(id => map.getLayer(id)) });
  if (g.length) {
    // (where two grey lines lie under the finger, the stretch that was replaced comes first: the way back)
    const v = (g.find(x => x.properties.back) || g[0]).properties;
    if (measuring) { bus.emit('mapclick', ll); return; }
    openPopup(e.lngLat, v.back ? `<h4>${esc(v.t)}</h4><span class="x">Replaced here by an alternative that is switched on</span><button class="go" data-variant="${esc(v.v)}" data-off="1">Switch back to it</button>`
      : `<h4>${esc(v.t)}</h4><span class="x">Alternative route, switched off${ghostInfo ? '. ' + esc(ghostInfo(v.v)) : ''}</span><button class="go" data-variant="${esc(v.v)}">Switch it on</button>`);
    return;
  }
  bus.emit('mapclick', ll);
}
