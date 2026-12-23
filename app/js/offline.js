// Saving map tiles for use without a connection. Tiles go into their own cache, which the service worker reads first.
import { tileOf, hav } from './geo.js';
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
      const d = hav(st.lat[i], st.lon[i], st.lat[i + 1], st.lon[i + 1]), n = Math.max(1, Math.ceil(d / stepM));
      for (let q = 0; q < n; q++) add(st.lat[i] + (st.lat[i + 1] - st.lat[i]) * q / n, st.lon[i] + (st.lon[i + 1] - st.lon[i]) * q / n, z);
    }
    add(st.lat[st.n - 1], st.lon[st.n - 1], z);
  }
  return [...urls];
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
          const r = await fetch(u, { mode: 'cors' });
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
    const n = 'caches' in window ? (await (await caches.open(SAVED)).keys()).length : 0;
    const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    return `${n.toLocaleString('en-GB')} map tiles saved.${e && e.usage ? ` The app uses ${Math.round(e.usage / 1e6)} MB on this device.` : ''}`;
  } catch (e) { return ''; }
}
