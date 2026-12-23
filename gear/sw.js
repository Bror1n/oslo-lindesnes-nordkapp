// Service worker: keeps the app, its data, the 3D library and the fonts on the device, so it opens without a connection.
// VERSION and FILES are rewritten by tools/stamp.py after every change.
const VERSION = 'a1e89fbd1d';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css', 'data/gear.json', 'icons/apple-touch-icon.png', 'icons/favicon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'js/bike.js', 'js/bus.js', 'js/data.js', 'js/fmt.js', 'js/geom.js', 'js/main.js', 'js/morph.js', 'js/scene.js', 'js/state.js', 'js/views.js'];
const SHELL = 'bikegear-shell-' + VERSION, RUNTIME = 'bikegear-runtime';
// From other sites. The addresses must match index.html (and what the 3D library loads by itself) exactly.
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600&family=Barlow+Semi+Condensed:wght@500;600;700&display=swap';
const THREE = 'https://unpkg.com/three@0.180.0/', LIBS = ['build/three.module.min.js', 'build/three.core.min.js', 'examples/jsm/controls/OrbitControls.js', 'examples/jsm/environments/RoomEnvironment.js'].map(f => THREE + f);
const LIB_HOSTS = ['unpkg.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

async function keep(c, url) {
  let res = await c.match(url);
  if (!res) { res = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (!res.ok) throw new Error(url + ' ' + res.status); await c.put(url, res.clone()); }
  return res;
}
// Best effort: none of this may stop the app itself from installing.
async function keepLibs() {
  const c = await caches.open(RUNTIME), quiet = p => p.catch(() => null), jobs = LIBS.map(u => quiet(keep(c, u))), css = await quiet(keep(c, FONT_CSS));
  if (css) {
    const text = await css.text(), re = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{[^}]*?url\((https:[^)]+)\)/g; let m;
    while ((m = re.exec(text))) if (m[1] === 'latin' || m[1] === 'latin-ext') jobs.push(quiet(keep(c, m[2])));
  }
  await Promise.all(jobs);
}
// The app's own files, fresh from the network and four at a time. A dropped connection gets two more tries, but a missing file stops the update.
async function keepShell() {
  const c = await caches.open(SHELL), left = FILES.slice();
  const one = async (u, tries = 3) => {
    let res; try { res = await fetch(new Request(u, { cache: 'reload' })); } catch (e) { if (tries < 2) throw e; await new Promise(r => setTimeout(r, 600)); return one(u, tries - 1); }
    if (!res.ok) throw new Error(u + ' ' + res.status); return c.put(u, res);
  };
  await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) await one(left.shift()); }));
}
self.addEventListener('install', e => {
  e.waitUntil(keepShell()
    .then(() => Promise.race([keepLibs().catch(() => {}), new Promise(done => setTimeout(done, 20000))])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('bikegear-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function shell(req) {
  const c = await caches.open(SHELL), hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
  try { return await fetch(req); } catch (e) { if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error(); throw e; }
}
async function lib(req) {                         // kept copy first; the library's addresses carry a version, so they never change
  const c = await caches.open(RUNTIME), hit = await c.match(req, { ignoreVary: true }); if (hit) return hit;
  const res = await fetch(req); if (res.ok) c.put(req, res.clone()).catch(() => {}); return res;
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const url = new URL(e.request.url);
  if (url.origin === location.origin) e.respondWith(/\/data\/private\.json$/.test(url.pathname) && !FILES.includes('data/private.json') ? new Response('', { status: 404 }) : shell(e.request));          // the public copy has none: say so at once, also on a weak connection
  else if (LIB_HOSTS.includes(url.hostname)) e.respondWith(lib(e.request));
});
