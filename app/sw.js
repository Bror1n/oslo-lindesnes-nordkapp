// Service worker: keeps the app, its data, the map library and the fonts on the device, so it opens without a connection.
// (Map tiles are kept by the page itself, see loadTile in js/map.js.)
// VERSION and FILES are rewritten by tools/app_stamp.py before every release.
const VERSION = '78ad988762';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'data/poi.json', 'data/route.json', 'icons/apple-touch-icon.png', 'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'js/ahead.js', 'js/app.js', 'js/boats.js', 'js/bus.js', 'js/data.js', 'js/exporters.js', 'js/ferries.js', 'js/fmt.js', 'js/geo.js', 'js/hours.js', 'js/icons.js', 'js/locate.js', 'js/main.js', 'js/map.js', 'js/measure.js', 'js/offline.js', 'js/plan.js', 'js/profile.js', 'js/ride.js', 'js/roadbook.js', 'js/search.js', 'js/stageview.js', 'js/state.js', 'js/views.js', 'js/weather.js'];
const SHELL = 'olnk-shell-' + VERSION, RUNTIME = 'olnk-runtime';
const LIB_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'tiles.openfreemap.org'];
// From other sites, and needed to start the map and letter its labels. The page loads them before this worker exists,
// so they are fetched here once more at install (normally straight from the browser's own cache). After that they are
// on the device from the very first visit on. The addresses must match index.html and js/map.js exactly.
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@500;600;700&display=swap';
const LIBS = ['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'];
const GLYPHS = ['0-255', '256-511', '8192-8447'].map(r => 'https://tiles.openfreemap.org/fonts/Noto%20Sans%20Regular/' + r + '.pbf');
const TILE = /\/\d+\/\d+\/\d+(\.\w+)?$/;            // a map tile (…/z/x/y.png): the page keeps those, with a size limit

async function keep(c, url) {
  let res = await c.match(url);
  if (!res) {
    res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error(url + ' ' + res.status);
    await c.put(url, res.clone());
  }
  return res;
}
// Best effort: none of this may stop the app itself from installing.
async function keepLibs() {
  const c = await caches.open(RUNTIME);
  const quiet = p => p.catch(() => null);
  const jobs = [...LIBS, ...GLYPHS].map(u => quiet(keep(c, u)));
  const css = await quiet(keep(c, FONT_CSS));
  if (css) {
    // the style sheet names one font file per alphabet; Latin and Latin Extended cover Norwegian and Sami names
    const text = await css.text(), re = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{[^}]*?url\((https:[^)]+)\)/g;
    let m;
    while ((m = re.exec(text))) if (m[1] === 'latin' || m[1] === 'latin-ext') jobs.push(quiet(keep(c, m[2])));
  }
  await Promise.all(jobs);
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'no-cache' }))))          // asks the server "changed?": an unchanged file is not downloaded again
    .then(() => Promise.race([keepLibs().catch(() => {}), new Promise(done => setTimeout(done, 20000))]))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('olnk-shell-') && k !== SHELL).map(k => caches.delete(k))))
    // an earlier version also stored map tiles here, without a limit
    .then(() => caches.open(RUNTIME)).then(c => c.keys().then(keys => Promise.all(keys.filter(r => TILE.test(new URL(r.url).pathname)).map(r => c.delete(r)))))
    .catch(() => {})
    .then(() => self.clients.claim()));
});

async function shell(req) {
  const c = await caches.open(SHELL);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try { return await fetch(req); }
  catch (e) { if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error(); throw e; }
}
// Addresses that name their own version, or never change: the kept copy is the answer, with no second fetch.
const FIXED = url => /^https:\/\/unpkg\.com\/maplibre-gl@\d/.test(url) || url.startsWith('https://fonts.gstatic.com/') || /\/fonts\/[^/]+\/\d+-\d+\.pbf$/.test(url);
// Kept copy first, refreshed in the background.
async function lib(req) {
  const c = await caches.open(RUNTIME);
  const hit = await c.match(req, { ignoreVary: true });
  if (hit && FIXED(req.url)) return hit;
  const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()).catch(() => {}); return res; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) { e.respondWith(shell(req)); return; }
  if (LIB_HOSTS.includes(url.hostname) && !TILE.test(url.pathname)) { e.respondWith(lib(req)); return; }
  // map tiles are handled by the page; weather and timetables always come fresh from the network
});
