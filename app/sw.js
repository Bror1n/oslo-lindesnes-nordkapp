// Service worker: keeps the app, its data, the map library and the fonts on the device, so it opens without a connection.
// (Map tiles are kept by the page itself, see loadTile in js/map.js.)
// VERSION and FILES are rewritten by tools/app_stamp.py before every release.
const VERSION = '91e046bc1d';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'data/poi.json', 'data/route.json', 'icons/apple-touch-icon.png', 'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'js/app.js', 'js/bus.js', 'js/data.js', 'js/exporters.js', 'js/ferries.js', 'js/fmt.js', 'js/geo.js', 'js/icons.js', 'js/locate.js', 'js/main.js', 'js/map.js', 'js/measure.js', 'js/offline.js', 'js/plan.js', 'js/profile.js', 'js/roadbook.js', 'js/stageview.js', 'js/state.js', 'js/views.js', 'js/weather.js'];
const SHELL = 'olnk-shell-' + VERSION, RUNTIME = 'olnk-runtime';
const LIB_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'tiles.openfreemap.org'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('olnk-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function shell(req) {
  const c = await caches.open(SHELL);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  try { return await fetch(req); }
  catch (e) { if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error(); throw e; }
}
async function lib(req) {
  const c = await caches.open(RUNTIME);
  const hit = await c.match(req);
  const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) { e.respondWith(shell(req)); return; }
  if (LIB_HOSTS.includes(url.hostname)) { e.respondWith(lib(req)); return; }
  // map tiles are handled by the page; weather and timetables always come fresh from the network
});
