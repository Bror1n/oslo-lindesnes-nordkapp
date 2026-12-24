"""Test harness for the Oslo - Lindesnes - Nordkapp web app.

Serves the site from a folder on a private port, opens it in headless Chromium as a phone, tablet or desktop,
answers outside requests (map tiles, fonts, weather, ferry times) from a shared on-disk cache so that the free
services are asked only once, and can pretend that today is a day in the middle of the tour.

Use (always run with `python3 -I your_script.py`):

    import sys; sys.path.insert(0, '<this folder>')
    from olnk import App
    with App(device='phone', tour=True, out='/path/to/my/out') as app:
        app.goto()                      # opens /app/?nosw and waits for the map
        app.shot('01-start', 'First screen')
        app.tap('#tabs [data-view=plan]')
        ...

See the bottom of this file for every helper.
"""
import datetime, functools, hashlib, json, os, re, sys, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

import tempfile
# On a machine that is busy with other work the app starts slowly in the test browser. OLNK_PATIENCE=4 waits four
# times as long for it before a step counts as failed. It changes how long the rig waits, never what is checked.
PATIENCE = max(1, int(os.environ.get('OLNK_PATIENCE', '1') or 1))
HERE = os.path.dirname(os.path.abspath(__file__))
REAL = os.path.abspath(os.path.join(HERE, '..', '..'))          # the site: the folder that holds app/
ROOT = REAL
SNAP = ROOT
# answers from outside services are kept here between runs (set OLNK_CACHE to choose the place)
CACHE = os.environ.get('OLNK_CACHE') or os.path.join(tempfile.gettempdir(), 'olnk-netcache')
DAY = 86400000
# tour=True moves the page's clock so that today is Thursday 15 July 2027, stage 9 with the default dates
SHIFT = (datetime.date(2027, 7, 15) - datetime.date.today()).days * DAY

DEVICES = {
    'phone':      dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'phone-small': dict(viewport={'width': 320, 'height': 568}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'phone-land': dict(viewport={'width': 844, 'height': 390}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'tablet':     dict(viewport={'width': 820, 'height': 1180}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'tablet-land': dict(viewport={'width': 1180, 'height': 820}, device_scale_factor=2, is_mobile=True, has_touch=True),
    'desktop':    dict(viewport={'width': 1280, 'height': 800}, device_scale_factor=1),
    'desktop-wide': dict(viewport={'width': 1680, 'height': 1000}, device_scale_factor=1),
}
IPHONE_UA = ('Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) '
             'Version/18.5 Mobile/15E148 Safari/604.1')

CLOCK_JS = """(() => { const D = Date, delta = %d;
  class Shifted extends D { constructor(...a) { if (a.length === 0) super(D.now() + delta); else super(...a); } static now() { return D.now() + delta; } }
  window.Date = Shifted; window.__clockShift = delta; })();"""


GEO_JS = """(() => {
  const watchers = new Map(); let id = 0, last = null, denied = %s;
  const mk = p => ({ coords: { latitude: p.lat, longitude: p.lon, accuracy: p.acc == null ? 12 : p.acc, altitude: null, altitudeAccuracy: null,
    heading: p.heading == null ? null : p.heading, speed: p.speed == null ? null : p.speed }, timestamp: Date.now() });
  const err = code => ({ code, message: ['', 'User denied Geolocation', 'Position unavailable', 'Timeout'][code], PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  const geo = {
    getCurrentPosition(ok, fail) { setTimeout(() => { if (denied) fail && fail(err(1)); else if (last) ok(mk(last)); else fail && fail(err(2)); }, 30); },
    watchPosition(ok, fail) { const k = ++id; watchers.set(k, { ok, fail }); setTimeout(() => { if (!watchers.has(k)) return; if (denied) fail && fail(err(1)); else if (last) ok(mk(last)); }, 30); return k; },
    clearWatch(k) { watchers.delete(k); },
  };
  try { Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true }); } catch (e) {}
  window.__gps = p => { last = p; for (const w of [...watchers.values()]) w.ok(mk(p)); return watchers.size; };
  window.__gpsError = code => { for (const w of [...watchers.values()]) w.fail && w.fail(err(code)); return watchers.size; };
  window.__gpsDeny = v => { denied = v; };
  window.__gpsWatchers = () => watchers.size;
})();"""


class _Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


def serve(root=ROOT):
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d' % srv.server_address[1]


def _shift_iso(text, ms):
    """Move every ISO time in a text by ms milliseconds."""
    def rep(m):
        s = m.group(0)
        try:
            d = datetime.datetime.fromisoformat(s.replace('Z', '+00:00'))
        except ValueError:
            return s
        d = d + datetime.timedelta(milliseconds=ms)
        out = d.isoformat(timespec='milliseconds' if '.' in s else 'seconds')
        return out.replace('+00:00', 'Z') if s.endswith('Z') else out
    return re.sub(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)', rep, text)


def _summer(body):
    """The real forecast is a winter one. Make it read like July: 14 degrees warmer, snow and sleet become rain."""
    try:
        d = json.loads(body)
        for e in d['properties']['timeseries']:
            det = e['data']['instant']['details']
            for k in ('air_temperature', 'apparent_air_temperature'):
                if k in det:
                    det[k] = round(det[k] + 14, 1)
            for k in ('next_1_hours', 'next_6_hours', 'next_12_hours'):
                s = e['data'].get(k, {}).get('summary')
                if s and 'symbol_code' in s:
                    s['symbol_code'] = s['symbol_code'].replace('snow', 'rain').replace('sleet', 'rain')
        return json.dumps(d).encode()
    except Exception:
        return body


class App:
    """One browser with the app open. Use as a context manager."""

    def __init__(self, device='phone', tour=False, dark=False, reduced_motion=False, out=None, root=ROOT, offline=False,
                 gps=None, gps_denied=False, ios_ua=None, sw=False, state=None, log=True, headless=True, extra_days=0, init_js=None):
        self.device, self.tour, self.out, self.offline, self.sw = device, tour, out, offline, sw
        self.shift = (SHIFT + extra_days * DAY) if tour else 0          # extra_days=3 makes today a Sunday, and so on
        self.console, self.failed, self.requests, self.shots = [], [], [], []
        self._log = log
        if out:
            os.makedirs(out, exist_ok=True)
        os.makedirs(CACHE, exist_ok=True)
        self.srv, self.base = serve(root)
        self.pw = sync_playwright().start()
        self.browser = self.pw.chromium.launch(headless=headless, args=['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-angle=swiftshader'])
        opts = dict(DEVICES[device])
        if ios_ua is None:
            ios_ua = device.startswith('phone')
        if ios_ua:
            opts['user_agent'] = IPHONE_UA
        opts.update(color_scheme='dark' if dark else 'light', reduced_motion='reduce' if reduced_motion else 'no-preference',
                    locale='en-GB', timezone_id='Europe/Oslo', permissions=['geolocation', 'clipboard-read', 'clipboard-write'],
                    accept_downloads=True, service_workers='allow' if sw else 'block')
        self.context = self.browser.new_context(**opts)
        if tour:
            self.context.add_init_script(CLOCK_JS % self.shift)
        self.context.add_init_script(GEO_JS % ('true' if gps_denied else 'false'))
        self._gps0 = gps
        if init_js:                      # your own script, run in the page before the app starts (to break things on purpose)
            self.context.add_init_script(init_js)
        if state is not None:            # start with saved choices: a dict for localStorage key olnk.v1
            self.context.add_init_script('try { if (!sessionStorage.__seeded) { localStorage.setItem("olnk.v1", %s); sessionStorage.__seeded = 1; } } catch (e) {}' % json.dumps(json.dumps(state)))
        self.context.route('**/*', self._route)
        self.page = self.context.new_page()
        self.page.on('console', lambda m: self.console.append((m.type, m.text)) if m.type in ('error', 'warning') else None)
        self.page.on('pageerror', lambda e: self.console.append(('pageerror', str(e))))
        self.page.on('requestfailed', lambda r: self.failed.append((r.url, r.failure)))

    # ---------- outside requests ----------
    def _route(self, route, request):
        url = request.url
        if url.startswith(self.base) or url.startswith('data:') or url.startswith('blob:'):
            return route.continue_()
        self.requests.append(url)
        if self.offline == 'hard':        # no network at all, not even what the rig has cached
            return route.abort('internetdisconnected')
        body = request.post_data
        send = body
        is_met, is_entur = 'api.met.no' in url, 'api.entur.io' in url
        if is_entur and body and self.shift:
            send = _shift_iso(body, -self.shift)            # ask about the real present
        # weather and departures are kept for six hours, everything else for good
        stamp = str(int(time.time() // 21600)) if (is_met or is_entur) else ''
        if is_entur and send:
            send_key = re.sub(r'(T\d\d:\d)\d:\d\d(?:\.\d+)?', r'\g<1>0:00', send)      # to the ten minutes
        else:
            send_key = send or ''
        key = hashlib.sha1((request.method + ' ' + url + ' ' + send_key + ' ' + stamp).encode()).hexdigest()
        meta_p, body_p = os.path.join(CACHE, key + '.json'), os.path.join(CACHE, key + '.bin')
        status = headers = data = None
        if os.path.exists(meta_p) and os.path.exists(body_p):
            try:
                meta = json.load(open(meta_p))
                data = open(body_p, 'rb').read()
                status, headers = meta['status'], meta['headers']
            except Exception:
                data = None
        if data is None:
            if self.offline:
                return route.abort('internetdisconnected')
            try:
                kw = {'post_data': send} if (send is not None and send != body) else {}
                resp = route.fetch(timeout=30000, **kw)
                status, data = resp.status, resp.body()
                headers = {k: v for k, v in resp.headers.items() if k.lower() in ('content-type', 'content-encoding-x', 'etag', 'last-modified')}
            except Exception as e:
                self.failed.append((url, 'fetch: ' + str(e).splitlines()[0][:120]))
                return route.abort('failed')
            if status == 200:
                tmp = body_p + '.%d.tmp' % os.getpid()
                open(tmp, 'wb').write(data); os.replace(tmp, body_p)
                tmp = meta_p + '.%d.tmp' % os.getpid()
                json.dump({'status': status, 'headers': headers, 'url': url}, open(tmp, 'w')); os.replace(tmp, meta_p)
        if self.shift and status == 200:
            if is_met:
                data = _summer(_shift_iso(data.decode('utf-8', 'replace'), self.shift).encode())
            elif is_entur:
                data = _shift_iso(data.decode('utf-8', 'replace'), self.shift).encode()
        headers = dict(headers or {})
        headers['access-control-allow-origin'] = '*'
        return route.fulfill(status=status, headers=headers, body=data)

    # ---------- driving the app ----------
    def goto(self, hash='', path='/app/', wait_map=True):
        """Open the app. hash like '#v=main&g=0&s=12'. The service worker is skipped unless App(sw=True)."""
        q = '' if self.sw else '?nosw'
        self.page.goto(self.base + path + q + hash, wait_until='load')
        self.page.wait_for_function("document.querySelector('#view') && !document.querySelector('#view .loading')", timeout=20000 * PATIENCE)
        if self._gps0:
            self.set_gps(*self._gps0, wait=0)
        if wait_map:
            self.settle()
        return self

    def reload(self):
        self.page.reload(wait_until='load'); self.settle(); return self

    def settle(self, ms=250, timeout=12000):
        """Wait until the map has stopped moving and loading, then a little more for the panel."""
        try:
            self.page.evaluate("""async (timeout) => { const M = await import('/app/js/map.js'); const m = M.getMap(); if (!m) return;
              await new Promise(r => { let n = 0; const t = setInterval(() => { n += 100;
                if ((m.loaded() && !m.isMoving() && m.areTilesLoaded()) || n >= timeout) { clearInterval(t); r(); } }, 100); }); }""", timeout)
        except Exception as e:
            self.console.append(('harness', 'settle: ' + str(e).splitlines()[0][:150]))
        self.page.wait_for_timeout(ms)
        return self

    def js(self, code, arg=None):
        """Run JavaScript in the page; `code` is a function body source like '() => document.title' or 'async () => ...'."""
        return self.page.evaluate(code, arg)

    def app_state(self):
        """What the app thinks: view, sheet position, open stage, route choices, saved settings."""
        return self.page.evaluate("""async () => { const { A } = await import('/app/js/app.js'); const { S } = await import('/app/js/state.js');
          return { view: A.view, sheet: document.getElementById('app').dataset.sheet, sel: A.sel, stages: A.seq.length,
            stage: A.sel != null ? { n: A.seq[A.sel].n, name: A.seq[A.sel].st.name, date: A.seq[A.sel].date, km: A.seq[A.sel].st.km } : null,
            track: A.track, gps: A.gps ? { i: A.gps.i, km: A.gps.km, off: A.gps.off, next: A.gps.next } : null, saved: JSON.parse(JSON.stringify(S)), hash: location.hash }; }""")

    def stages(self):
        """The stages of the chosen route: [{i, n, name, date, km, asc, ferries, tunnels}]"""
        return self.page.evaluate("""async () => { const { A } = await import('/app/js/app.js');
          return A.seq.map((it, i) => ({ i, n: it.n, name: it.st.name, date: it.date, km: Math.round(it.st.km), asc: it.st.asc, ferries: it.st.ferries.length, tunnels: it.st.tunnels.length })); }""")

    def tap(self, selector, settle=True, **kw):
        """Tap (phone) or click (desktop) the first element that matches a CSS or Playwright selector."""
        loc = self.page.locator(selector).first
        loc.scroll_into_view_if_needed(timeout=5000 * PATIENCE)
        if DEVICES[self.device].get('has_touch'):
            loc.tap(timeout=5000 * PATIENCE, **kw)
        else:
            loc.click(timeout=5000 * PATIENCE, **kw)
        if settle:
            self.settle()
        return self

    def tap_xy(self, x, y, settle=True):
        """Tap a point of the viewport, in CSS pixels."""
        if DEVICES[self.device].get('has_touch'):
            self.page.touchscreen.tap(x, y)
        else:
            self.page.mouse.click(x, y)
        if settle:
            self.settle()
        return self

    def tap_map_at(self, lat, lon, settle=True):
        """Tap the map where a coordinate is drawn. Returns the viewport point, or None when it is off screen or under the panel."""
        p = self.page.evaluate("""async ([lat, lon]) => { const m = (await import('/app/js/map.js')).getMap(); const q = m.project([lon, lat]); const r = m.getContainer().getBoundingClientRect();
          return { x: r.left + q.x, y: r.top + q.y, w: innerWidth, h: innerHeight }; }""", [lat, lon])
        if not (0 <= p['x'] <= p['w'] and 0 <= p['y'] <= p['h']):
            return None
        self.tap_xy(p['x'], p['y'], settle)
        return p

    def touch_drag(self, x0, y0, x1, y1, steps=12, hold_ms=0):
        """Drag one finger from (x0, y0) to (x1, y1), in CSS pixels. Works on the sheet handle, the lists and the map."""
        cdp = self.context.new_cdp_session(self.page)
        pt = lambda x, y: [{'x': x, 'y': y, 'id': 1, 'radiusX': 6, 'radiusY': 6, 'force': 1}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pt(x0, y0)})
        if hold_ms:
            self.page.wait_for_timeout(hold_ms)
        for i in range(1, steps + 1):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pt(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps)})
            self.page.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        cdp.detach()
        self.settle()
        return self

    def pinch(self, cx, cy, start=60, end=160, steps=10):
        """Two fingers moving apart (end > start zooms in) or together around (cx, cy)."""
        cdp = self.context.new_cdp_session(self.page)
        pts = lambda d: [{'x': cx - d, 'y': cy, 'id': 1}, {'x': cx + d, 'y': cy, 'id': 2}]
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': pts(start)})
        for i in range(1, steps + 1):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': pts(start + (end - start) * i / steps)})
            self.page.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        cdp.detach()
        self.settle()
        return self

    def sheet(self, pos):
        """Put the phone panel at 'peek', 'half' or 'full' directly (to test dragging, use touch_drag on #grab)."""
        self.page.evaluate("async p => { const { bus } = await import('/app/js/bus.js'); bus.emit('sheet', p); }", pos)
        self.page.wait_for_timeout(350)
        return self

    def scroll_view(self, y):
        """Scroll the panel's content to y pixels from its top (or 'end')."""
        self.page.evaluate("y => { const v = document.getElementById('view'); v.scrollTop = y === 'end' ? v.scrollHeight : y; }", y)
        self.page.wait_for_timeout(150)
        return self

    def pos_on_route(self, i, km):
        """Coordinates of a place: stage index i (0-based, in the chosen route) and km into that stage."""
        return self.page.evaluate("""async ([i, km]) => { const { A } = await import('/app/js/app.js'); const { posAt } = await import('/app/js/data.js');
          const p = posAt(A.seq[i].st, km); return [p.lat, p.lon]; }""", [i, km])

    def set_gps(self, lat, lon, accuracy=12, speed=None, heading=None, wait=500):
        """Give the pretend GPS a new position (speed in m/s and heading in degrees are optional, as on a real phone that stands still).
        The app only listens after tracking was started (Tools > Find me on the route, or the map's locate button);
        a position given before that is delivered as the first fix. Returns how many listeners got it."""
        n = self.page.evaluate("p => window.__gps(p)", {'lat': lat, 'lon': lon, 'acc': accuracy, 'speed': speed, 'heading': heading})
        if wait:
            self.page.wait_for_timeout(wait)
        return n

    def ride_to(self, i, km, accuracy=12, off_m=0, speed=None, heading=None, wait=500):
        """Put the pretend GPS on the route: stage index i (0-based), km into it, optionally off_m metres north of the road."""
        lat, lon = self.pos_on_route(i, km)
        return self.set_gps(lat + off_m / 111195.0, lon, accuracy, speed, heading, wait)

    def gps_error(self, code=2, wait=300):
        """Make the pretend GPS fail once: 1 = permission refused, 2 = position unavailable (a tunnel), 3 = timeout."""
        n = self.page.evaluate("c => window.__gpsError(c)", code)
        self.page.wait_for_timeout(wait)
        return n

    def today(self):
        """The date the app believes it is (differs from the real date when tour=True)."""
        return self.page.evaluate("async () => (await import('/app/js/fmt.js')).todayYmd()")

    def shot(self, name, caption='', full_page=False, clip=None, selector=None):
        """Save a screenshot as JPEG into the out folder and note its caption. Returns the file path. Look at it with the Read tool."""
        if not self.out:
            raise RuntimeError('App(out=...) is needed for screenshots')
        self.settle(150)
        path = os.path.join(self.out, name + '.jpg')
        if selector:
            self.page.locator(selector).first.screenshot(path=path, type='jpeg', quality=78)
        else:
            self.page.screenshot(path=path, type='jpeg', quality=78, full_page=full_page, clip=clip)
        self.shots.append((path, caption))
        with open(os.path.join(self.out, 'index.txt'), 'a') as f:
            f.write('%s\t%s\n' % (os.path.basename(path), caption))
        if self._log:
            print('shot', path, '|', caption)
        return path

    def text(self, selector='#view'):
        """Visible text of an element, whitespace squeezed."""
        return re.sub(r'\s+', ' ', self.page.locator(selector).first.inner_text()).strip()

    def errors(self):
        """Console errors and warnings and failed requests seen so far (map tile aborts are normal while moving)."""
        return {'console': self.console[-40:], 'failed': [f for f in self.failed if 'ERR_ABORTED' not in str(f[1])][-40:]}

    def close(self):
        for f in (self.context.close, self.browser.close, self.pw.stop, self.srv.shutdown):
            try:
                f()
            except Exception:
                pass

    def __enter__(self):
        return self

    def __exit__(self, *a):
        self.close()


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'olnk-smoke')
    t = time.time()
    with App(device='phone', tour=True, out=out) as app:
        app.goto()
        print('today in the app:', app.today(), '| loaded in', round(time.time() - t, 1), 's')
        print(json.dumps(app.app_state()['stage']))
        app.shot('smoke-1', 'start')
        print(app.errors())
