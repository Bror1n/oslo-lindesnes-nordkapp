"""Move the waypoints of the explicit ferry crossings onto the real ferry quays (Entur stop places).

  python3 -I -u snap_quays.py          show what would change
  python3 -I -u snap_quays.py apply    write the quay coordinates into geocache.json

Each pair is checked with a journey-planner query: a direct boat between the two stops confirms the quays.
After applying, re-run route.py (main, variants, gravel) and the builds.
"""
import json, os, sys, time, re, urllib.parse, urllib.request, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from stages import FERRIES
from variants import V_FERRIES
from app_geo import hav
CLIENT = "private-biketourmap"
geo_p = os.path.join(HERE, 'geocache.json'); geo = json.load(open(geo_p))
BUS = {("Lærdalsøyri", "Sogndal")}


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"ET-Client-Name": CLIENT}), timeout=30))


def quay(name):
    g = geo[name]
    d = get("https://api.entur.io/geocoder/v1/reverse?" + urllib.parse.urlencode(
        {"point.lat": f"{g['lat']:.5f}", "point.lon": f"{g['lon']:.5f}", "boundary.circle.radius": 5, "size": 60, "layers": "venue"}))
    key = re.sub(r"\s+ferjekai$", "", re.sub(r",.*$", "", name)).lower()
    cands = []
    for f in d.get("features", []):
        p = f["properties"]; cats = p.get("category") or []
        if not ("ferryStop" in cats or "harbourPort" in cats):
            continue
        lo, la = f["geometry"]["coordinates"]
        match = p["name"].lower().startswith(key)
        cands.append((0 if match else 1, 0 if "ferjekai" in p["name"].lower() else 1, p.get("distance", 9), p["id"], p["name"], la, lo))
    cands.sort()
    cands = [c for c in cands if c[0] == 0 or c[2] <= 1.0]
    return cands


def boats(a, b):
    q = {"query": "query($from:String!,$to:String!,$dt:DateTime){trip(from:{place:$from},to:{place:$to},dateTime:$dt,numTripPatterns:4,modes:{accessMode:foot,egressMode:foot,transportModes:[{transportMode:water}]}){tripPatterns{duration legs{mode fromPlace{name} toPlace{name} authority{name}}}}}",
         "variables": {"from": a, "to": b, "dt": (datetime.date.today() + datetime.timedelta(days=5)).isoformat() + "T06:00:00+01:00"}}
    req = urllib.request.Request("https://api.entur.io/journey-planner/v3/graphql", data=json.dumps(q).encode(),
                                 headers={"ET-Client-Name": CLIENT, "Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=40))
    out = []
    for tp in (d.get("data") or {}).get("trip", {}).get("tripPatterns", []):
        legs = [l for l in tp["legs"] if l["mode"] != "foot"]
        if len(legs) == 1 and legs[0]["mode"] == "water":
            out.append((tp["duration"] // 60, (legs[0].get("authority") or {}).get("name")))
    return out


changes = {}
for a, b in FERRIES + V_FERRIES:
    if (a, b) in BUS:
        continue
    if a not in geo or b not in geo:
        print("not geocoded:", a, b); continue
    ca, cb = quay(a), quay(b); time.sleep(0.3)
    best = None
    for x in ca[:3]:
        for y in cb[:3]:
            try:
                bs = boats(x[3], y[3])
            except Exception as e:
                bs = []
            time.sleep(0.3)
            if bs and best is None:
                best = (x, y, bs)
        if best:
            break
    if not best and ca and cb:
        best = (ca[0], cb[0], [])
    if not best:
        print(f"{a} – {b}: no quay found", [c[4] for c in ca], [c[4] for c in cb]); continue
    x, y, bs = best
    for nm, q in ((a, x), (b, y)):
        d = hav(geo[nm]["lat"], geo[nm]["lon"], q[5], q[6])
        changes[nm] = (q, d)
    print(f"{a:22s} -> {x[4]:26s} {changes[a][1]:5.0f} m | {b:18s} -> {y[4]:26s} {changes[b][1]:5.0f} m | {'direct boat, %d min, %s' % bs[0] if bs else 'NOT CONFIRMED by timetable'}", flush=True)

if "apply" in sys.argv:
    n = 0
    for nm, (q, d) in changes.items():
        if d > 60:
            geo[nm].update({"lat": q[5], "lon": q[6], "quay": q[3], "quay_name": q[4], "fixed": True}); n += 1
        else:
            geo[nm].update({"quay": q[3], "quay_name": q[4]})
    json.dump(geo, open(geo_p, "w"), indent=1, ensure_ascii=False)
    print("moved", n, "waypoints onto their quays")
