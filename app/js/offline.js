// Saving map tiles for use without a connection. Tiles go into their own cache, which the service worker reads first.
import { tileOf, hav } from './geo.js';
import { FERRY } from './data.js';
import { tileUrl } from './map.js';
import { S } from './state.js';

const SAVED = 'olnk-saved-tiles';
export const offlineBase = () => (['topo', 'gray', 'paper', 'sat'].includes(S.base) ? S.base : 'topo');

// Tiles that cover a corridor around the stage at the given zoom levels.
export function stageTiles(st, zmin, zmax, base, bufferKm = 1.2) {
  const urls = new Set();
  const add = (lat, lon, z) => {
    const dla = bufferKm / 111, dlo = dla / Math.max(0.2, Math.cos(lat * Math.PI / 180));
    const [x0, y0] = tileOf(lat + dla, lon - dlo, z), [x1, y1] = tileOf(lat - dla, lon + dlo, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) urls.add(tileUrl(base, z, x, y));
  };
  for (let z = zmin; z <= zmax; z++) {
    const stepM = Math.max(250, 40075000 * 0.5 / 2 ** z / 2.5);
    for (let i = 0; i < st.n - 1; i++) {
      // out on a crossing there is nothing to read close up: open sea is not saved, only the quay the boat leaves from
      if (z >= 11 && st.et[i] === FERRY) { if (i === 0 || st.et[i - 1] !== FERRY) add(st.lat[i], st.lon[i], z); continue; }
      const d = hav(st.lat[i], st.lon[i], st.lat[i + 1], st.lon[i + 1]), n = Math.max(1, Math.ceil(d / stepM));
      for (let q = 0; q < n; q++) add(st.lat[i] + (st.lat[i + 1] - st.lat[i]) * q / n, st.lon[i] + (st.lon[i + 1] - st.lon[i]) * q / n, z);
    }
    add(st.lat[st.n - 1], st.lon[st.n - 1], z);
  }
  return [...urls];
}
// What one press of Save keeps for a stage: every zoom out to the overview, and the closest one for a narrow strip
// along the road. The map draws its pictures one level closer than its own zoom number, so following at zoom 13 shows
// the level-14 tiles: without them a saved stage would be a blur exactly where it is ridden.
export const stageSet = (st, base) => [...new Set([...stageTiles(st, 7, 13, base), ...stageTiles(st, 14, 14, base, 0.5)])];
// Is the saved map of a stage still there? The phone may clear stored files on its own. A few tiles are looked up.
export async function stillSaved(st, base) {
  if (!('caches' in window)) return false;
  try {
    const urls = stageTiles(st, 12, 12, base, 0.3), c = await caches.open(SAVED);
    const pick = [0, 0.25, 0.5, 0.75, 1].map(f => urls[Math.min(urls.length - 1, Math.round(f * (urls.length - 1)))]);
    for (const u of pick) if (!(await c.match(u))) return false;
    return true;
  } catch (e) { return true; }                      // cannot tell: leave the mark as it is
}
export async function saveTiles(urls, onProgress) {
  if (!('caches' in window)) throw new Error('This browser cannot store maps for offline use.');
  const cache = await caches.open(SAVED);
  let done = 0, failed = 0, full = false;
  const queue = urls.slice();
  const worker = async () => {
    while (queue.length && !full) {
      const u = queue.shift();
      try {
        if (!(await cache.match(u))) {
          // a tile that was looked at earlier is on the phone already: copy it instead of fetching it again
          const seen = await caches.match(u);
          const r = seen || await fetch(u, { mode: 'cors' });
          if (r.ok) await cache.put(u, r); else failed++;
        }
      } catch (e) { failed++; if (e && e.name === 'QuotaExceededError') full = true; }
      done++;
      if (done % 5 === 0 || done === urls.length) onProgress(done, urls.length, failed);
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if (full) throw new Error('This device has no more room for saved maps. Remove saved maps in the Tools tab, or free up storage.');
  return { done, failed };
}
export async function clearSaved() {
  if (!('caches' in window)) return;
  await caches.delete(SAVED);
  await caches.delete('olnk-tiles');
}
export async function usage() {
  try {
    // counted from what was written down at each save: listing a store of twenty thousand files can fail on a phone
    let n = Object.values(S.maps || {}).reduce((a, m) => a + (m.n || 0), 0);
    if (!n && 'caches' in window) { try { n = (await (await caches.open(SAVED)).keys()).length; } catch (e2) { n = 0; } }
    const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    let kept = null;
    try { kept = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null; } catch (e2) { /* not known */ }
    const sw = 'serviceWorker' in navigator ? (navigator.serviceWorker.controller ? ' The app itself is saved for use without a connection.' : ' The app itself is not saved yet: open it once more with a connection.') : '';
    // a sum of what each save wrote down: neighbouring stages share tiles, so it is said as about
    return `${n ? 'About ' + (n >= 100 ? Math.round(n / 10) * 10 : n).toLocaleString('en-GB') + ' map tiles saved.' : 'No maps saved yet.'}${e && e.usage ? ` The app uses ${Math.round(e.usage / 1e6)} MB on this device.` : ''}${
      kept === true ? ' The phone has agreed not to clear it.' : kept === false && n ? ' The phone may clear saved maps if it runs short of space.' : ''}${sw}`;
  } catch (e) { return ''; }
}
