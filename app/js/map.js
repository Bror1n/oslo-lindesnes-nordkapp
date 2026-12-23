// The map: base layers, the route with its surfaces, markers, and the clicks on them.
import { D, P, runs, FERRY } from './data.js';
import { S, save } from './state.js';
import { bus } from './bus.js';
import { addIcons, addBadge, redrawBadges, COLORS, ONE } from './icons.js';
import { decPoly } from './geo.js';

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
async function loadTile(params, abortController) {
  const url = params.url.replace(/^olnk:\/\//, '');
  const canCache = 'caches' in window;
  if (canCache) { try { const hit = await caches.match(url); if (hit) return { data: await hit.arrayBuffer() }; } catch (e) { /* fall through to the network */ } }
  const res = await fetch(url, { signal: abortController.signal });
  if (!res.ok) throw new Error('tile ' + res.status);
  const data = await res.arrayBuffer();              // read first: an aborted request must not leave half a tile in the cache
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
const GEO = ['homeline', 'ghost', 'route', 'measure', 'tunnel', 'ferry', 'poi', 'hut', 'home', 'lm', 'badge', 'cursor'];
const MAJOR = ['food', 'camp', 'bike', 'train', 'pharm', 'hosp'], MINOR = ['water', 'wc', 'shelter', 'fix'];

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
const W = m => ['interpolate', ['linear'], ['zoom'], 4, 1.8 * m, 8, 3 * m, 12, 4.6 * m, 16, 7.5 * m];
const Wsel = (cond, a, b) => ['interpolate', ['linear'], ['zoom'], 4, ['case', cond, 1.8 * a, 1.8 * b], 8, ['case', cond, 3 * a, 3 * b], 12, ['case', cond, 4.6 * a, 4.6 * b], 16, ['case', cond, 7.5 * a, 7.5 * b]];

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
    layout: Object.assign({ 'icon-image': ['get', 'c'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 9, 0.72, 13, 0.95],
      'icon-padding': 1, 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-offset': [0, 1.15], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 9 }, layout),
    paint: Object.assign({ 'text-color': '#11261f', 'text-halo-color': 'rgba(255,255,255,.92)', 'text-halo-width': 1.5 }, paint) }, extra);
  return [
    { id: 'cycle', type: 'raster', source: 'cycle', paint: { 'raster-opacity': 0.85 } },
    { id: 'home-bus-glow', type: 'line', source: 'homeline', filter: ['==', ['get', 'k'], 'bus'], layout: round, paint: { 'line-color': COLORS.home, 'line-width': 11, 'line-opacity': 0.22 } },
    { id: 'home-bus', type: 'line', source: 'homeline', filter: ['==', ['get', 'k'], 'bus'], paint: { 'line-color': COLORS.home, 'line-width': 2.4, 'line-dasharray': [3, 2.2] } },
    { id: 'home-ship', type: 'line', source: 'homeline', filter: ['==', ['get', 'k'], 'ship'], paint: { 'line-color': COLORS.home, 'line-width': 1.8, 'line-opacity': 0.75, 'line-dasharray': [0.8, 3] } },
    { id: 'ghost', type: 'line', source: 'ghost', layout: round, paint: { 'line-color': '#5b3a8c', 'line-width': W(0.62), 'line-opacity': 0.6, 'line-dasharray': [0.2, 2.2] } },
    { id: 'route-case', type: 'line', source: 'route', filter: ['!=', ['get', 'k'], 'f'], layout: round, paint: { 'line-color': '#ffffff', 'line-width': W(1.7) } },
    { id: 'route-paved', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'p'], layout: round, paint: { 'line-color': ['case', ['==', ['get', 'o'], 1], COLORS.route2, COLORS.route], 'line-width': W(1) } },
    { id: 'route-gravel-base', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'g'], layout: { 'line-join': 'round' }, paint: { 'line-color': COLORS.gravelInk, 'line-width': W(1.28) } },
    { id: 'route-gravel', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'g'], layout: { 'line-join': 'round' }, paint: { 'line-color': COLORS.gravel, 'line-width': W(0.78), 'line-dasharray': [1.5, 1.2] } },
    { id: 'route-ferry', type: 'line', source: 'route', filter: ['==', ['get', 'k'], 'f'], paint: { 'line-color': COLORS.ferry, 'line-width': 2, 'line-dasharray': [2.5, 2.5] } },
    { id: 'measure', type: 'line', source: 'measure', layout: round, paint: { 'line-color': '#00c2ff', 'line-width': W(1.9), 'line-opacity': 0.55 } },
    { id: 'ghost-hit', type: 'line', source: 'ghost', paint: { 'line-color': '#000', 'line-width': 20, 'line-opacity': 0.01 } },
    { id: 'route-hit', type: 'line', source: 'route', paint: { 'line-color': '#000', 'line-width': 22, 'line-opacity': 0.01 } },
    sym('tunnel', 'tunnel', { minzoom: 8 }, { 'icon-image': 'tunnel', 'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.5, 13, 0.85] }),
    sym('ferry', 'ferry', { minzoom: 5 }, { 'icon-image': 'ferry', 'text-field': ['step', ['zoom'], '', 9, ['get', 'n']] }),
    sym('poi-minor', 'poi', { minzoom: 10.5 }, { 'text-field': ['step', ['zoom'], '', 14, ['get', 'n']] }),
    sym('poi-major', 'poi', { minzoom: 8.5 }, { 'text-field': ['step', ['zoom'], '', 13, ['get', 'n']] }),
    sym('hut', 'hut', { minzoom: 6 }, { 'icon-image': 'hut', 'text-field': ['step', ['zoom'], '', 11, ['get', 'n']] }),
    sym('home', 'home', {}, { 'icon-image': 'home', 'text-field': ['step', ['zoom'], '', 9, ['get', 'n']] }, { 'icon-opacity': ['case', ['==', ['get', 'k'], 'alt'], 0.6, 1] }),
    sym('lm', 'lm', {}, { 'text-field': ['step', ['zoom'], '', 9.5, ['get', 'n']], 'symbol-sort-key': ['case', ['==', ['get', 'c'], 'sight'], 0, 1] }),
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
  vis('hut', S.cats.hut); vis('tunnel', S.cats.tunnel); vis('ferry', S.cats.ferry);
  ['home', 'home-bus', 'home-bus-glow', 'home-ship'].forEach(id => vis(id, S.cats.home));
  map.setFilter('poi-major', ['in', ['get', 'c'], ['literal', MAJOR.filter(c => S.cats[c])]]);
  map.setFilter('poi-minor', ['in', ['get', 'c'], ['literal', MINOR.filter(c => S.cats[c])]]);
}
function applySelection() {
  if (!map || !map.getLayer('route-paved')) return;
  const sel = (a, b) => (selected == null ? a : ['case', ['==', ['get', 'i'], selected], a, b]);
  map.setPaintProperty('route-paved', 'line-opacity', sel(1, 0.42));
  map.setPaintProperty('route-case', 'line-opacity', sel(0.92, 0.5));
  map.setPaintProperty('route-gravel-base', 'line-opacity', sel(1, 0.5));
  map.setPaintProperty('route-gravel', 'line-opacity', sel(1, 0.6));
  map.setPaintProperty('route-case', 'line-width', selected == null ? W(1.7) : Wsel(['==', ['get', 'i'], selected], 2.1, 1.5));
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
    if (animate) map.easeTo(S.terrain ? { pitch: 58, duration: 700 } : { pitch: 0, bearing: 0, duration: 500 });
  } catch (e) { console.warn('terrain', e); }
}

// Room to leave free around what the camera is asked to show: the panel on a phone covers the lower part of the map.
// Only ever handed to a single camera move. (Given to easeTo as "padding" it would stick to the map and add up.)
function padding() {
  const box = map.getContainer(), w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight;
  let p = { top: 56, bottom: 56, left: 56, right: 76 };
  if (matchMedia('(max-width:860px)').matches) {
    const sheet = document.getElementById('app').dataset.sheet;
    const vis = sheet === 'half' ? (h - 54) * 0.54 : sheet === 'full' ? 0 : 138;
    p = { top: 64, bottom: vis + 46, left: 28, right: 56 };       // clear of the scale bar and the map credits, which sit just above the panel
  }
  const fit = (a, b, size) => { const sum = p[a] + p[b], max = Math.max(0, size - 90); if (sum > max) { p[a] *= max / sum; p[b] *= max / sum; } };
  fit('top', 'bottom', h); fit('left', 'right', w);          // never more than the map has
  return p;
}

// ---------- public ----------
export async function initMap(el) {
  let style;
  try { style = await baseStyle(S.base); } catch (e) { S.base = 'topo'; style = await baseStyle('topo'); }
  maplibregl.addProtocol('olnk', loadTile);
  maplibregl.addProtocol('olnkg', loadGlyphs);
  map = new maplibregl.Map({ container: el, style, center: [15.5, 65.2], zoom: 3.7, attributionControl: false, maxPitch: 70, fadeDuration: 120,
    transformRequest: (url, type) => (type === 'Glyphs' && /^https:/.test(url) ? { url: 'olnkg://' + url }
      : type === 'Tile' && /^https:\/\/tiles\.openfreemap\.org\//.test(url) ? { url: viaCache(url) } : undefined) });
  map.on('styleimagemissing', e => addBadge(map, e.id));
  if (document.fonts && document.fonts.load) document.fonts.load('700 13px "Barlow Semi Condensed"').then(() => redrawBadges(map)).catch(() => {});
  // the names come back once there is a connection again
  window.addEventListener('online', () => { if (glyphGaps) { glyphGaps = false; setBase(S.base); } });
  setTimeout(() => trimTiles().catch(() => {}), 8000);
  map.on('error', e => { if (!/tile|Failed to fetch|aborted|AbortError/i.test(String(e && e.error && e.error.message))) console.warn('map', e && e.error); });
  map.on('style.load', overlays);
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
  // Follow at zoom 13: about 1.5 km across a phone, and close to the detail that "Save map for offline" keeps.
  geolocate = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true, maximumAge: 5000 }, trackUserLocation: true, showUserHeading: true,
    fitBoundsOptions: { maxZoom: FOLLOW_ZOOM } });
  map.addControl(geolocate, 'top-right');
  map.addControl(new Button('btn-layers', 'Map and markers', ICON_LAYERS, () => bus.emit('ui-layers')), 'top-right');
  map.addControl(new Button('btn-fit', 'Show the whole route', ICON_FIT, () => fitAll()), 'top-right');
  map.addControl(new maplibregl.ScaleControl({ maxWidth: 110, unit: 'metric' }), 'bottom-left');
  map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
  const tell = () => bus.emit('gps-state', locateState());
  geolocate.on('geolocate', e => { bus.emit('gps', { lat: e.coords.latitude, lon: e.coords.longitude, acc: e.coords.accuracy, speed: e.coords.speed, heading: e.coords.heading, time: e.timestamp }); tell(); });
  for (const ev of ['trackuserlocationstart', 'trackuserlocationend', 'userlocationfocus', 'userlocationlostfocus']) geolocate.on(ev, tell);
  geolocate.on('error', e => { bus.emit('gps-error', e); tell(); });
  popup = new maplibregl.Popup({ closeButton: true, maxWidth: '290px', offset: 14 });
  map.on('click', onClick);
  const hot = ['route-hit', 'ghost-hit', 'lm', 'hut', 'home', 'poi-major', 'poi-minor', 'tunnel', 'ferry', 'badge'];
  map.on('mousemove', e => {
    const f = map.queryRenderedFeatures(e.point, { layers: hot.filter(id => map.getLayer(id)) });
    map.getCanvas().style.cursor = f.length ? 'pointer' : '';
  });
  window.addEventListener('resize', () => map.resize());
  return map;                      // the route is drawn as soon as the style is in; nothing waits for it
}
export const getMap = () => map;
export function resize() { if (map) map.resize(); }

// ---------- where am I ----------
// The control's own button is a toggle: pressed while it is looking or following, it switches tracking off.
// These functions say what is wanted instead, whatever state the control is in.
const FOLLOW_ZOOM = 13;
const WATCH = { OFF: 'off', WAITING_ACTIVE: 'waiting', ACTIVE_LOCK: 'lock', BACKGROUND: 'background', ACTIVE_ERROR: 'error', BACKGROUND_ERROR: 'error' };
// 'off' | 'waiting' (no position yet) | 'lock' (the map follows) | 'background' (tracking, map moved away) | 'error'
export function locateState() { return geolocate ? WATCH[geolocate._watchState] || 'off' : 'off'; }
// Start tracking, or bring the map back to the rider when it is already tracking.
export function startLocate() {
  if (!geolocate) return;
  const s = locateState();
  // follow at the zoom already on screen when that is closer than the default
  geolocate.options.fitBoundsOptions = { maxZoom: Math.max(FOLLOW_ZOOM, Math.min(16, map.getZoom())) };
  if (s === 'waiting' || s === 'lock') return;
  if (s === 'error') geolocate.trigger();                 // off first, then on again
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
  map.setStyle(style, { diff: false });
  return true;
}
export function setCycle(on) { S.cycle = on; save(); if (map && map.getLayer('cycle')) map.setLayoutProperty('cycle', 'visibility', on ? 'visible' : 'none'); }
export function setTerrain(on) { S.terrain = on; save(); applyTerrain(true); }
export function refreshCats() { applyCats(); }

// Draw the chosen route. seqNow = result of sequence(); ghosts = alternatives that are switched off.
export function setRoute(seqNow, ghosts) {
  seq = seqNow;
  const lines = [], badges = [], lm = [], hut = [], tun = [], fer = [];
  reg.lm = []; reg.hut = []; reg.tunnel = []; reg.ferry = [];
  seq.forEach((it, i) => {
    const st = it.st;
    for (const r of runs(st)) lines.push({ type: 'Feature', properties: { i, k: 'pgf'[r.type], o: i % 2 }, geometry: { type: 'LineString', coordinates: r.coords } });
    let b = 0; while (b < st.n - 2 && st.et[b] === FERRY) b++;
    badges.push(pt(st.lon[b], st.lat[b], { n: String(it.n), i }));      // drawn with the image "n" + number, see icons.js
    st.lm.forEach(l => { reg.lm.push({ l, i }); lm.push(pt(l.ll[1], l.ll[0], { r: reg.lm.length - 1, c: l.k === 'd' ? 'detour' : 'sight', n: l.n })); });
    st.huts.forEach(h => { reg.hut.push({ h, i }); hut.push(pt(h.ll[1], h.ll[0], { r: reg.hut.length - 1, n: h.n })); });
    st.tunnels.forEach(t => { reg.tunnel.push({ t, i }); tun.push(pt(t.ll[1], t.ll[0], { r: reg.tunnel.length - 1, n: t.n })); });
    st.ferries.forEach(f => { reg.ferry.push({ f, i }); fer.push(pt((f.a[1] + f.b[1]) / 2, (f.a[0] + f.b[0]) / 2, { r: reg.ferry.length - 1, n: f.n })); });
  });
  setData('route', fc(lines)); setData('badge', fc(badges)); setData('lm', fc(lm)); setData('hut', fc(hut)); setData('tunnel', fc(tun)); setData('ferry', fc(fer));
  setData('ghost', fc(ghosts.map(g => ({ type: 'Feature', properties: { v: g.id, t: g.title },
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
export function setSelected(i) { selected = i; applySelection(); }
export function setCursor(lat, lon) { setData('cursor', lat == null ? EMPTY : fc([pt(lon, lat, {})])); }
export function setMeasure(coords) { setData('measure', coords && coords.length > 1 ? fc([{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }]) : EMPTY); }
// Every function below does nothing when the map could not start, so the lists keep working without it.
export function fitBox(w, s, e, n, opts = {}) {
  if (map && w < e) map.fitBounds([[w, s], [e, n]], Object.assign({ padding: padding(), duration: 700 }, opts));
}
export function fitStage(st, opts = {}) {
  const b = st.bbox;
  fitBox(b[0], b[1], b[2], b[3], Object.assign({ maxZoom: 13 }, opts));
}
export function fitAll(opts = {}) {
  let w = 180, s = 90, e = -180, n = -90;
  seq.forEach(it => { const b = it.st.bbox; w = Math.min(w, b[0]); s = Math.min(s, b[1]); e = Math.max(e, b[2]); n = Math.max(n, b[3]); });
  fitBox(w, s, e, n, opts);
}
// Move to a place, putting it in the middle of the part of the map that the panel leaves free.
export function flyTo(lat, lon, zoom) {
  if (!map) return;
  const p = padding();
  map.easeTo({ center: [lon, lat], zoom: Math.max(map.getZoom(), zoom || 12), offset: [(p.left - p.right) / 2, (p.top - p.bottom) / 2], duration: 600 });
}
// Returns false when there is no map to show it on.
export function showPopupAt(lat, lon, html) {
  if (!map) return false;
  popup.setLngLat([lon, lat]).setHTML(html).addTo(map); wirePopup();
  return true;
}
export function closePopup() { if (popup) popup.remove(); }

// ---------- clicks ----------
const stageLine = i => (seq[i] ? `<span class="x">Stage ${seq[i].n}, ${esc(seq[i].st.name)}</span>` : '');
const goBtn = (i, label = 'Open this stage') => (seq[i] ? `<button class="go" data-go="${i}">${label}</button>` : '');
const mapsLink = (lat, lon) => `<a href="https://www.google.com/maps/search/?api=1&query=${lat},${lon}" target="_blank" rel="noopener">Open in Google Maps</a>`;
const km = v => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
export function poiHtml(p, cat) {
  const ex = p[4] || {};
  const rows = [];
  if (ex.note) rows.push(esc(ex.note[0].toUpperCase() + ex.note.slice(1)));
  if (ex.oh) rows.push('Hours: ' + esc(ex.oh));
  if (ex.ph) rows.push(`<a href="tel:${esc(ex.ph.replace(/[^+\d]/g, ''))}">${esc(ex.ph)}</a>`);
  if (ex.web) rows.push(`<a href="${esc(ex.web)}" target="_blank" rel="noopener noreferrer">Website</a>`);
  rows.push(mapsLink(p[0], p[1]));
  return `<h4>${esc(p[3] || ONE[cat])}</h4><span class="x">${esc(ONE[cat])}</span><p>${rows.join('<br>')}</p>`;
}
function featureHtml(f) {
  const p = f.properties, id = f.layer.id;
  if (id === 'lm') {
    const { l, i } = reg.lm[p.r];
    return `<h4>${esc(l.n)}</h4>${l.k === 'd' ? `<span class="x">Detour${l.x ? ', ' + esc(l.x[0].toLowerCase() + l.x.slice(1)) : ''}</span>` : ''}<p>${esc(l.t)}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'hut') {
    const { h, i } = reg.hut[p.r];
    const facts = [h.e ? h.e + ' m' : '', h.cap ? h.cap + ' beds' : '', h.lock ? 'DNT key' : ''].filter(Boolean).join(', ');
    return `<h4>${esc(h.n)}</h4><span class="x">${esc(h.c)}</span><p>${h.off <= 1 ? 'By the route' : `About ${h.off} km off the route in a straight line, probably on foot`}${facts ? '<br>' + esc(facts) : ''}${h.op ? '<br>' + esc(h.op) : ''}${h.w ? `<br><a href="${esc(h.w)}" target="_blank" rel="noopener noreferrer">Cabin page on ut.no</a>` : ''}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'tunnel') {
    const { t, i } = reg.tunnel[p.r];
    return `<h4>${esc(t.n)}</h4><span class="x">Tunnel, ${t.len >= 1000 ? (t.len / 1000).toFixed(1) + ' km' : t.len + ' m'}${t.lit === true ? ', lit' : t.lit === false ? ', not lit' : ''}</span><p>${t.ban ? 'Tagged as closed to bikes in OpenStreetMap. Check before you rely on it.' : t.own ? 'Bikes have their own lane or tube here.' : 'Lights on and a reflective vest.'}</p>${stageLine(i)}${goBtn(i)}`;
  }
  if (id === 'ferry') {
    const { f: fy, i } = reg.ferry[p.r];
    return `<h4>${esc(fy.n)}</h4><span class="x">${fy.bus ? 'Bus' : 'Ferry'}, ${km(fy.len)} km</span>${stageLine(i)}${fy.ea ? `<button class="go" data-ferry="${p.r}">Next departures</button>` : goBtn(i)}`;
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
}
function onClick(e) {
  const box = [[e.point.x - 9, e.point.y - 9], [e.point.x + 9, e.point.y + 9]];
  const order = ['lm', 'home', 'hut', 'poi-major', 'poi-minor', 'ferry', 'tunnel'].filter(id => map.getLayer(id));
  const hits = map.queryRenderedFeatures(box, { layers: order });
  if (hits.length) {
    hits.sort((a, b) => order.indexOf(a.layer.id) - order.indexOf(b.layer.id));
    const f = hits[0], c = f.geometry.coordinates;
    popup.setLngLat(c).setHTML(featureHtml(f)).addTo(map); wirePopup();
    return;
  }
  const ll = { lat: e.lngLat.lat, lon: e.lngLat.lng };
  const r = map.queryRenderedFeatures(box, { layers: ['route-hit', 'badge'].filter(id => map.getLayer(id)) });
  if (r.length) {
    // prefer the stage that is already selected when two stages meet under the finger
    const f = r.find(x => x.properties.i === selected) || r[0];
    bus.emit('mapclick-route', { i: f.properties.i, ...ll });
    return;
  }
  const g = map.queryRenderedFeatures(box, { layers: ['ghost-hit'].filter(id => map.getLayer(id)) });
  if (g.length) {
    const v = g[0].properties;
    popup.setLngLat(e.lngLat).setHTML(`<h4>${esc(v.t)}</h4><span class="x">Alternative route, switched off</span><button class="go" data-variant="${esc(v.v)}">Switch it on</button>`).addTo(map);
    const b = popup.getElement().querySelector('[data-variant]');
    b.onclick = () => { popup.remove(); bus.emit('variant', { id: b.dataset.variant, on: true }); };
    return;
  }
  bus.emit('mapclick', ll);
}
