"""Regression checks for the app: the flows that must keep working. Run: python3 -I check.py [real|snap] [names...]"""
import sys, os, json, time, traceback
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import olnk
from olnk import App
ROOT = olnk.SNAP if False else None
args = sys.argv[1:]
root = olnk.ROOT if (args and args[0] == 'snap') else olnk.REAL
only = [a for a in args if a not in ('real', 'snap')]
import tempfile
OUT = os.path.join(tempfile.gettempdir(), 'olnk-check-out')
os.makedirs(OUT, exist_ok=True)
results = []
def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('  ok   ' if cond else '  FAIL ') + name + ((' :: ' + str(detail)[:300]) if (detail and not cond) else ''))
def block(name):
    def deco(fn):
        if only and not any(o in name for o in only): return fn
        print(name); t = time.time()
        try: fn()
        except Exception as e:
            results.append((name + ' (crashed)', False, str(e)))
            print('  FAIL crashed:', str(e).splitlines()[0][:300]); traceback.print_exc(limit=2)
        print('  %.1f s' % (time.time() - t))
        return fn
    return deco
EMIT = "async ([t, d]) => { const { bus } = await import('/app/js/bus.js'); bus.emit(t, d); }"
errs = lambda a: [c for c in a.console if c[0] in ('error', 'pageerror') and 'GL Driver' not in c[1] and 'WebGL' not in c[1]]

@block('boot and route (phone, at home)')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto()
        s = a.app_state()
        check('opens on the Route tab', s['view'] == 'route', s['view'])
        check('nothing selected before the tour', s['sel'] is None, s['sel'])
        a.sheet('full'); t = a.text('#view')
        check('totals shown', '3,594' in t and '34,610' in t, t[:200])
        check('39 stage rows', a.page.locator('#view button.row').count() == 39, a.page.locator('#view button.row').count())
        a.tap('details.alts summary'); a.tap('[data-act=variant][data-id=coast]')
        check('coast alternative gives 43 stages', a.app_state()['stages'] == 43, a.app_state()['stages'])
        check('link carries the choice', 'v=coast' in a.app_state()['hash'], a.app_state()['hash'])
        a.tap('[data-act=variant][data-id=coast]'); a.tap('[data-act=gravel]')
        check('gravel mode gives 40 stages', a.app_state()['stages'] == 40, a.app_state()['stages'])
        a.tap('[data-act=gravel]')
        check('back to 39', a.app_state()['stages'] == 39)
        a.page.locator('#view button.row').nth(11).tap(); a.settle()
        s = a.app_state()
        check('tapping a stage row opens the stage', s['view'] == 'stage' and s['stage'] and s['stage']['n'] == 12, s['stage'])
        check('no script errors', not errs(a), errs(a)[:3])

@block('stage view')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto('#v=main&g=0&s=12'); a.sheet('full')
        t = a.text('#view')
        check('stage heading', 'Haugastøl – Flåm' in t and 'Stage 12 of 39' in t, t[:160])
        check('profile is drawn', a.js("() => { const c = document.querySelector('.profile canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 400) if (d[i]) n++; return n; }") > 50)
        n0 = a.page.locator('#book > li').count()
        check('road book has rows', n0 >= 15, n0)
        a.tap('[data-act=book][data-g=sight]', settle=False); n1 = a.page.locator('#book > li').count()
        check('a filter changes the road book', n1 != n0, (n0, n1))
        a.tap('[data-act=book][data-g=sight]', settle=False)
        a.page.locator('.profile canvas').tap(position={'x': 200, 'y': 90})
        check('profile readout', 'km' in a.text('.profile .read'), a.text('.profile .read'))
        a.tap('[aria-label="Next stage"]'); check('next stage', a.app_state()['stage']['n'] == 13)
        a.tap('[aria-label="Previous stage"]'); check('previous stage', a.app_state()['stage']['n'] == 12)
        a.tap('[data-act=wx]', settle=False)
        a.page.wait_for_function("document.querySelector('#wx table') || /No forecast|could not|offline/.test((document.querySelector('#wx') || {}).textContent || '')", timeout=20000)
        w = a.text('#wx'); check('weather shows a table or says why not', ('°C' in w) or ('No forecast' in w), w[:160])
        txt = 'Book a cabin at Finse'
        a.page.locator('#note').fill(txt); a.page.wait_for_timeout(900)
        a.reload(); a.sheet('full')
        check('a note survives a reload', a.js("() => document.querySelector('#note').value") == txt)
        a.tap('[data-act=done]', settle=False); check('mark as ridden', 'Ridden' in a.text('#view') or 'ridden' in a.text('#view'))
        a.tap('[data-act=done]', settle=False)
        r = a.page.locator('#book li button.body:not([aria-expanded])').nth(3); r.scroll_into_view_if_needed(); r.tap(); a.settle(500)
        s = a.app_state(); check('a road book row drops the sheet and shows a popup', s['sheet'] == 'peek' and a.page.locator('.maplibregl-popup').count() == 1, s['sheet'])
        check('no script errors', not errs(a), errs(a)[:3])

@block('ferry departures')
def _():
    with App(device='phone', root=root, out=OUT, tour=True, state={'start': '2027-07-13'}) as a:
        a.goto(); s = a.app_state()
        check('on tour the app opens on today\'s stage', s['stage'] and s['stage']['n'] == 3, s['stage'])
        a.tap('#tabs [data-view=stage]'); a.sheet('full')
        b = a.page.locator('#book li.boat button.body').first; b.scroll_into_view_if_needed(); b.tap()
        a.page.wait_for_function("(document.querySelector('.depbox') || {}).textContent && !/Looking up/.test(document.querySelector('.depbox').textContent)", timeout=25000)
        d = a.text('.depbox'); check('departures listed', 'Departures' in d and a.page.locator('.deps li').count() >= 1, d[:200])

@block('plan')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto(); a.tap('#tabs [data-view=plan]'); a.sheet('full')
        check('43 days by default', '43 days' in a.text('#planaside'), a.text('#planaside'))
        a.page.locator('#pl-start').fill('2027-07-01'); a.page.wait_for_timeout(300)
        check('start date changes the table', '1 Jul' in a.text('#planbody table.plan')[:400] and a.app_state()['saved']['start'] == '2027-07-01', a.text('#planbody table.plan')[:120])
        check('an early start is flagged', 'Rallarvegen' in a.text('#planbody ul.note'), a.text('#planbody')[:200])
        a.page.locator('.restbtn').first.tap(); a.page.wait_for_timeout(200)
        check('adding a rest day', '44 days' in a.text('#planaside'), a.text('#planaside'))
        a.tap('[data-act=rest-reset]', settle=False); check('suggested rest days again', '43 days' in a.text('#planaside'), a.text('#planaside'))
        a.page.evaluate("() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); }")
        with a.page.expect_download() as dl: a.tap('[data-act=ics]', settle=False)
        p = os.path.join(OUT, 'plan.ics'); dl.value.save_as(p); ics = open(p, encoding='utf-8').read()
        check('calendar file: 43 days, the way home and two phone calls', ics.startswith('BEGIN:VCALENDAR') and ics.count('BEGIN:VEVENT') == 47 and 'UID:stage-1@' in ics and 'UID:home-flight@' in ics, ics.count('BEGIN:VEVENT'))
        with a.page.expect_download() as dl: a.tap('[data-act=csv]', settle=False)
        p = os.path.join(OUT, 'plan.csv'); dl.value.save_as(p); csv = open(p, encoding='utf-8-sig').read()
        check('table file', csv.startswith('"Date","Stage"') and csv.count('\n') >= 43, csv[:60])

@block('where am I (GPS)')
def _():
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        a.goto(); i = a.app_state()['sel']; a.ride_to(i, 14.0, wait=0)
        a.tap('#tabs [data-view=tools]'); a.tap('[data-act=locate]'); a.page.wait_for_timeout(800)
        s = a.app_state(); check('tracking locks on', s['track'] == 'lock' and s['gps'] and abs(s['gps']['km'] - 14.0) < 0.3, (s['track'], s['gps']))
        check('the sheet makes room for the map', s['sheet'] == 'peek', s['sheet'])
        a.ride_to(i, 19.0, speed=5.5); s = a.app_state()
        check('position follows', abs(s['gps']['km'] - 19.0) < 0.3 and len(s['gps']['next']) >= 1, s['gps'])
        check('bar under the tabs', 'km to' in (a.text('#gpsbar') if a.page.locator('#gpsbar').count() else ''), '')
        a.gps_error(2); s = a.app_state(); check('signal loss does not stop tracking for good', s['track'] in ('error', 'lock', 'background', 'lost'), s['track'])
        a.ride_to(i, 20.0, speed=5.5); check('tracking recovers', a.app_state()['track'] == 'lock', a.app_state()['track'])
        a.sheet('full'); a.tap('[data-act=locate-stop]', settle=False); a.page.wait_for_timeout(400)
        check('stop tracking', a.app_state()['track'] == 'off' and a.js('() => window.__gpsWatchers()') == 0, a.app_state()['track'])

@block('measure')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto('#v=main&g=0&s=4'); lat, lon = a.pos_on_route(3, 60)
        a.js("async ([lat, lon]) => { const m = (await import('/app/js/map.js')).getMap(); m.jumpTo({ center: [lon, lat], zoom: 11 }); }", [lat, lon]); a.settle(600)
        a.js(EMIT, ['measure-toggle', None]); a.page.wait_for_timeout(200)
        a.tap_map_at(*a.pos_on_route(3, 58.6)); a.tap_map_at(*a.pos_on_route(3, 61.6))
        r = a.js("async () => { const { Mz } = await import('/app/js/measure.js'); return Mz.result && { km: Mz.result.km, up: Mz.result.up }; }")
        check('measuring between two taps', r and abs(r['km'] - 3.0) < 0.4, r)

@block('info, layers, sheet')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto(); a.tap('#tabs [data-view=info]'); a.sheet('full'); a.page.wait_for_timeout(600)
        t = a.text('#view'); check('info lists', 'Getting home' in t and 'Long tunnels' in t and 'Ferries on your route' in t)
        check('17 ferries listed', a.page.locator('[data-act=ferry]').count() == 17, a.page.locator('[data-act=ferry]').count())
        check('shop gaps computed', a.page.locator('#view table.plan').count() >= 3, a.page.locator('#view table.plan').count())
        a.sheet('peek'); a.tap('#btn-layers', settle=False); check('layers dialog opens', a.page.locator('#layers').is_visible())
        a.tap('#layers [data-base=gray]'); a.settle(800); check('base map choice is saved', a.app_state()['saved']['base'] == 'gray')
        a.page.keyboard.press('Escape'); check('escape closes the layers dialog', not a.page.locator('#layers').is_visible())
        a.tap('#tabs [data-view=route]', settle=False); a.sheet('peek')
        g = a.page.locator('#grab').bounding_box()
        a.touch_drag(g['x'] + g['width'] / 2, g['y'] + 10, g['x'] + g['width'] / 2, g['y'] - 300); check('dragging the handle up opens the sheet', a.app_state()['sheet'] in ('half', 'full'), a.app_state()['sheet'])
        check('no script errors', not errs(a), errs(a)[:3])

@block('links and backup')
def _():
    with App(device='phone', root=root, out=OUT) as a:
        a.goto('#v=coast&g=1&s=9'); s = a.app_state()
        check('a link opens route choices and stage', s['saved']['variants'] == ['coast'] and s['saved']['gravel'] is True and s['stage']['n'] == 9, (s['saved']['variants'], s['stage']))
        a.page.goto('about:blank'); a.goto('#v=nonsense&g=7&s=999'); s = a.app_state(); check('a broken link is cleaned', s['saved']['variants'] == [] and s['sel'] is None, s['hash'])
        a.page.evaluate("() => { Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); }")
        a.tap('#tabs [data-view=tools]'); a.sheet('full')
        with a.page.expect_download() as dl: a.tap('[data-act=backup]', settle=False)
        p = os.path.join(OUT, 'backup.json'); dl.value.save_as(p); d = json.load(open(p))
        check('backup file', d.get('app') == 'oslo-lindesnes-nordkapp' and 'state' in d)
        with a.page.expect_download() as dl: a.tap('[data-act=gpx-all]', settle=False)
        p2 = os.path.join(OUT, 'route.gpx'); dl.value.save_as(p2); g = open(p2, encoding='utf-8').read()
        check('GPX of the route', g.count('<trk>') == 39 and '<trkpt' in g, g.count('<trk>'))
        d['state']['notes'] = {'Oslo – Tønsberg': 'restored note'}; json.dump(d, open(p, 'w'))
        a.page.locator('#restorefile').set_input_files(p); a.page.wait_for_timeout(500)
        check('restore asks first', a.app_state()['saved']['notes'].get('Oslo – Tønsberg') != 'restored note' and 'In the file' in a.text('.restore'), a.text('.restore')[:160])
        a.tap('[data-act=restore-merge]', settle=False); a.page.wait_for_timeout(400)
        check('restore a backup (add what is missing)', a.app_state()['saved']['notes'].get('Oslo – Tønsberg') == 'restored note')
        a.page.locator('#toast button').tap(); a.page.wait_for_timeout(400)
        check('restore can be undone', a.app_state()['saved']['notes'].get('Oslo – Tønsberg') != 'restored note', a.app_state()['saved']['notes'])

@block('desktop')
def _():
    with App(device='desktop', root=root, out=OUT) as a:
        a.goto('#v=main&g=0&s=28')
        w = a.js("() => document.getElementById('panel').getBoundingClientRect().width")
        check('panel is a column on the left', 400 < w < 470, w)
        t = a.text('#view'); check('stage 28 starts with the boat', t.find('Bodø – Moskenes') < t.find('Moskenes', t.find('Along the way')) + 40 and 'Bodø – Moskenes' in t)
        check('no script errors', not errs(a), errs(a)[:3])

@block('offline start (service worker)')
def _():
    with App(device='phone', root=root, out=OUT, sw=True) as a:
        a.goto()
        a.page.evaluate("async () => { await navigator.serviceWorker.ready; }")
        a.page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=40000)
        a.page.wait_for_timeout(1500)
        a.offline = 'hard'
        a.page.reload(wait_until='load'); a.page.wait_for_function("document.querySelector('#view') && !document.querySelector('#view .loading')", timeout=20000)
        a.sheet('full'); check('starts with no network', a.page.locator('#view button.row').count() == 39, a.text('#view')[:120])
        a.page.locator('#view button.row').nth(4).tap(); a.page.wait_for_timeout(600)
        check('stage and road book offline', a.page.locator('#book > li').count() > 5 and a.app_state()['stage']['n'] == 5)

@block('what the review round added (phone)')
def _():
    JM = "async () => (await import('/app/js/map.js'))"
    with App(device='phone', root=root, out=OUT) as a:
        a.goto(); a.tap('#tabs [data-view=plan]'); a.sheet('full')
        txt = a.text('#planbody')
        check('date check names the Sunday in Alta', 'Check the dates' in txt and 'reach Alta on a Sunday' in txt, txt[:200])
        check('things to arrange', a.page.locator('.todo').count() >= 6, a.page.locator('.todo').count())
        a.page.locator('.todo').first.tap(); a.page.wait_for_timeout(300)
        check('an errand can be ticked off', a.app_state()['saved'].get('todo') == {'dnt': True}, a.app_state()['saved'].get('todo'))
        a.js("() => document.querySelector('.restbtn.more[data-more=\"1\"]').click()"); a.page.wait_for_timeout(400)
        check('a second rest day in a town', '(1 of 2)' in a.text('#planbody') and '44 days' in a.text('#planaside'), a.text('#planaside'))
        a.js("() => { const i = document.getElementById('pl-flight'); i.value = '2027-08-25'; i.dispatchEvent(new Event('change', { bubbles: true })); }"); a.page.wait_for_timeout(400)
        check('flight date gives spare days', 'days to spare' in a.text('#planbody'), a.text('#planbody')[-200:])
        a.tap('#tabs [data-view=tools]'); a.tap('[data-act=sos]', settle=False); a.page.wait_for_timeout(300)
        check('emergency card', a.page.locator('.sosnum').count() == 4 and a.page.locator('.sosnum').first.get_attribute('href') == 'tel:113')
        a.js("() => document.querySelector('.tsize [data-v=\"1.15\"]').click()"); a.page.wait_for_timeout(300)
        check('text size', a.app_state()['saved'].get('text') == 1.15 and a.js("() => getComputedStyle(document.documentElement).getPropertyValue('--ts').trim()") == '1.15')
        a.tap('#tabs [data-view=info]'); a.page.wait_for_timeout(400); info = a.text('#view')
        check('info: bike shops and time on board', 'Bike shops on your route' in info and '3 h 15' in info, info[:120])
    with App(device='phone', root=root, out=OUT) as a:
        a.goto('#v=main&g=0&s=39'); a.sheet('full'); a.page.wait_for_timeout(600)
        check('subsea tunnel in the figures', '1,280' in a.text('.facts') and 'under the sea' in a.text('#book'), a.text('.facts'))
        check('descents and climbs listed', 'Climb of 220 m' in a.text('#book'), a.text('#book')[:200])
        a.sheet('peek')
        check('long tunnels drawn from far out', a.js("async () => { const M = await import('/app/js/map.js'); return !!M.getMap().getLayer('tunnel-long') && !!M.getMap().getLayer('route-tunnel'); }"))
        a.js("async () => { const M = await import('/app/js/map.js'); const m = M.getMap(); const gl = m.getCanvas().getContext('webgl2') || m.getCanvas().getContext('webgl'); window.__old = m; window.__x = gl.getExtension('WEBGL_lose_context'); window.__x.loseContext(); }")
        a.page.wait_for_timeout(500); a.js("() => window.__x.restoreContext()"); a.page.wait_for_timeout(5000)
        check('the map is built again after losing its graphics', a.js("async () => { const M = await import('/app/js/map.js'); return M.getMap() !== window.__old && !M.mapLost() && !!M.getMap().getLayer('route-paved'); }"))
        check('no errors', not errs(a), errs(a)[:3])
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        a.goto(); a.sheet('full'); a.page.wait_for_timeout(2500)
        tb = a.text('#todaybox')
        check('today in a few lines', tb.startswith('Today') and 'Leav' in tb and 'in by' in tb and 'Weather' in tb and 'Shops' in tb, tb[:200])
        check('get today ready is offered', a.page.locator('[data-act=ready]').count() == 1)
        a.tap('#tabs [data-view=route]'); a.page.wait_for_timeout(300)
        check('progress line on tour', 'Day 9 of 43' in a.text('#view') and a.page.locator('.progress').count() == 1, a.text('#view')[:160])
        check('no errors', not errs(a), errs(a)[:3])
    with App(device='phone', root=root, out=OUT, tour=True, extra_days=4) as a:
        a.goto(); a.sheet('full'); a.page.wait_for_timeout(1200)
        check('a rest day has its own screen', 'Rest day in Flåm' in a.text('#view') and a.app_state()['sel'] is None, a.text('#view')[:120])

REST2 = {'rest': ['Flåm', 'Flåm', 'Trondheim', 'Svolvær', 'Tromsø']}

@block('second review round: rest days')
def _():
    with App(device='phone', root=root, out=OUT, tour=True, extra_days=4, state=REST2) as a:          # the first of two rest days in Flåm
        a.goto(); a.sheet('full')
        t = a.text('#view')
        check('first of two rest days is numbered', 'Rest day in Flåm (1 of 2)' in t and 'Next stage' in t, t[:300])
        a.tap('#tab-route'); t = a.text('#view')
        check('the Route tab draws on a rest day', 'rest day in Flåm (1 of 2)' in t and 'Wed 21 Jul: stage 13' in t, t[:400])
        check('the Route list has both rest days', '2 rest days in Flåm, Mon 19 Jul to Tue 20 Jul' in t)
        a.reload(); a.page.wait_for_timeout(1500)
        check('a restart on the Route tab still has a map', a.js("() => !!document.querySelector('#map canvas')") and a.app_state()['view'] == 'route', a.app_state()['view'])
        a.sheet('full'); a.tap('button.today'); a.tap('button.row[data-act=select]'); t = a.text('#view')
        check('from the next stage there is a way back to the rest day', 'Today is a rest day in Flåm. Back to it' in t, t[:300])
        a.tap('button[data-act=today]'); a.tap('[data-act=rest-skip]', settle=False); a.page.wait_for_timeout(600)
        s = a.app_state()
        check('ride today after all makes today a riding day', s['stage'] and s['stage']['n'] == 13 and s['stage']['date'] == a.today() and 'Flåm' not in s['saved']['rest'], [s['stage'], s['saved']['rest']])
        a.tap('#toast button', settle=False); a.page.wait_for_timeout(600)
        check('and undo brings both days back', a.app_state()['saved']['rest'].count('Flåm') == 2, a.app_state()['saved']['rest'])
        check('no errors', not errs(a), errs(a)[:3])

@block('second review round: lists and wording')
def _():
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        a.goto(); a.sheet('full'); a.tap('#tab-info'); a.page.wait_for_timeout(600)
        r = a.js("""() => { const out = { stray: 0, rows: [] };
          document.querySelectorAll('#view table.plan').forEach(t => { let p = t.previousElementSibling; while (p && (p.tagName === 'SPAN' || p.tagName === 'BR')) { out.stray++; p = p.previousElementSibling; } });
          document.querySelectorAll('#view table.plan tr').forEach(tr => { if (/Kilboghamn|Nordkapptunnelen/.test(tr.textContent)) out.rows.push(tr.textContent.replace(/\\s+/g, ' ').trim()); });
          return out; }""")
        check('info: notes sit in the rows of their tables', r['stray'] == 0 and any('Crosses the Arctic Circle' in x for x in r['rows']) and any('under the sea' in x for x in r['rows']), r)
        st = a.stages(); i27 = [s['i'] for s in st if s['name'].startswith('Ørnes')][0]
        a.js(EMIT, ['select', {'i': i27, 'open': True}]); a.page.wait_for_timeout(1500)
        t = a.text('#night')
        check('no place for the night across a boat', 'Moskenes' not in t and 'Sørvågen' not in t, t[:300])
        a.js(EMIT, ['select', {'i': 9, 'open': True}]); a.page.wait_for_timeout(800)
        for k in range(4): a.tap('[data-act=leave][data-d="-30"]', settle=False); a.page.wait_for_timeout(250)
        a.js(EMIT, ['stay', 8]); a.page.wait_for_timeout(700)
        a.js(EMIT, ['select', {'i': 9, 'open': True}]); a.page.wait_for_timeout(800)
        check('a leaving time stays with its stage when the dates move', 'Leave 07:00' in a.text('.daybox') and list(a.app_state()['saved']['leave'].keys()) == [st[9]['name']], a.app_state()['saved']['leave'])
        check('no errors', not errs(a), errs(a)[:3])
    with App(device='phone', root=root, out=OUT, tour=True, extra_days=-4) as a:          # Sunday 11 July: stage 5
        a.goto(); a.sheet('full'); a.page.wait_for_timeout(2500); t = a.text('#tl-shops')
        check('shops without known hours are not counted as open', 'hours not known' in t and '3 open on the way' not in t, t)
    for dev, st in [('phone', REST2), ('desktop', {'text': 1.3})]:
        with App(device=dev, root=root, out=OUT, tour=True, state=st) as a:
            a.goto()
            if dev == 'phone': a.sheet('full')
            a.tap('#tab-plan'); a.page.wait_for_timeout(1200)
            w = a.js("() => { const v = document.getElementById('view'), t = v.querySelector('table.plan'); return [t.scrollWidth, v.clientWidth, v.scrollWidth]; }")
            check('the plan table fits the panel (%s)' % dev, w[0] <= w[1] and w[2] <= w[1], w)

@block('second review round: links, restore, start-up')
def _():
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        a.goto('#v=coast&g=0&d=2027-07-10&r=Bergen'); a.page.wait_for_timeout(2500)
        # asked in a message (which goes by itself after a while, and then gives way to the next one) and kept until it is answered
        kept = a.js("async () => { const { A } = await import('/app/js/app.js'); return A.planOffer; }")
        check('a plan link: the offer of its dates is not lost to another message', kept and kept['start'] == '2027-07-10' and kept['rest'] == ['Bergen'], kept)
        a.sheet('full'); a.tap('#tab-plan')
        check('and the Plan tab keeps the offer', 'The link has its own dates' in a.text('#view'))
        a.tap('#view [data-act=plan-use]', settle=False); a.page.wait_for_timeout(600)          # the box, which stays when the message has gone
        s = a.app_state()
        check('use them takes the dates', s['saved']['start'] == '2027-07-10' and s['saved']['rest'] == ['Bergen'], [s['saved']['start'], s['saved']['rest']])
        check('no errors', not errs(a), errs(a)[:3])
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        a.goto(); a.sheet('full'); a.tap('#tab-tools')
        a.page.fill('#planlink', 'https://example.org/app/#v=geiranger&g=1&d=2027-07-09&r=Lom%7CTrondheim'); a.page.dispatch_event('#planlink', 'change'); a.page.wait_for_timeout(800)
        s = a.app_state()
        check('a pasted plan link sets the route and offers the dates', s['saved']['variants'] == ['geiranger'] and s['saved']['gravel'] is True and 'has its own dates' in a.text('#toast'), [s['saved']['variants'], a.text('#toast')])
        p = os.path.join(OUT, 'other-phone.json')
        json.dump({'app': 'oslo-lindesnes-nordkapp', 'saved': 'last week', 'state': {'maps': {'Oslo – Tønsberg': {'b': 'topo', 'd': '2027-07-01', 'n': 900, 'f': 0}}, 'text': 1.3}}, open(p, 'w'))
        a.page.locator('#restorefile').set_input_files(p); a.page.wait_for_timeout(500)
        check('a backup with a damaged date is still read', 'In the file' in a.text('.restore'), a.text('.restore')[:200])
        a.tap('[data-act=restore-all]', settle=False); a.page.wait_for_timeout(600)
        check('a restore does not take over another phone\'s saved maps', a.app_state()['saved']['maps'] == {}, a.app_state()['saved']['maps'])
        check('no errors', not errs(a), errs(a)[:3])
    with App(device='phone', root=root, out=OUT, tour=True) as a:
        # the app opens on today's stage by itself and writes it into its address; loaded from that address the next morning
        # (the clock moved on by a day, the page started afresh) it must open the new day's stage
        a.goto(); h = a.app_state()['hash']
        a.context.add_init_script(olnk.CLOCK_JS % olnk.DAY); a.page.goto('about:blank'); a.goto(h); s = a.app_state()
        check('the app\'s own address from yesterday opens today\'s stage', h.endswith('s=9') and s['stage']['n'] == 10, [h, s['stage']])
        a.sheet('full'); a.tap('#tab-info'); a.page.wait_for_timeout(300)
        a.page.goto('about:blank')                       # a fresh start on the link, not only a new part after the #
        a.goto('#v=main&g=0&s=20'); s = a.app_state()
        check('a link to a stage wins over the tab that was open', s['view'] == 'stage' and s['stage']['n'] == 20, [s['view'], s['stage']])
        check('no errors', not errs(a), errs(a)[:3])

bad = [r for r in results if not r[1]]
print('\n%d checks, %d failed' % (len(results), len(bad)))
for n, _, d in bad: print('FAILED:', n, '::', str(d)[:200])
sys.exit(1 if bad else 0)
