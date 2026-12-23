"""Places along the route from OpenStreetMap (Overpass API), cached in tools/osm_cache.json.

  python3 -I -u app_osm.py plan     show how many map cells and queries a fetch needs
  python3 -I -u app_osm.py fetch    download the cells that are not cached yet (polite: one query at a time)

load() returns {"pois": [...], "tunnels": [...], "ferries": [...]} for app_build.py, or raises if nothing is cached.
"""
import json, os, sys, time, math, re, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
CACHE = os.path.join(HERE, 'osm_cache.json')
CLAT, CLON = 0.1, 0.2
SERVERS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
UA = "bike-route-planner/0.1"

POI_FILTERS = ['nwr[shop~"^(supermarket|convenience|general|bicycle)$"]',
               'nwr[tourism~"^(camp_site|wilderness_hut)$"]',
               'nwr[amenity~"^(drinking_water|toilets|shelter|bicycle_repair_station|pharmacy|hospital)$"]',
               'node[railway~"^(station|halt)$"]']
WAY_FILTERS = ['way[highway~"^(trunk|primary|secondary|tertiary|unclassified|residential|service|cycleway|track|road|living_street|path|trunk_link|primary_link|secondary_link)$"][tunnel=yes]',
               'way[route=ferry]']


def cells():
    """map cells (0.1 x 0.2 degrees) within about 6 km of any stage version"""
    import app_build as B
    out = set()
    for key, raw in B.all_versions():
        t = B.track(raw)
        for i in range(0, len(t.lat), 15):
            la, lo = t.lat[i], t.lon[i]
            k = max(0.2, math.cos(math.radians(la)))
            dla, dlo = 0.055, 0.055 / k
            for a in range(int(math.floor((la - dla) / CLAT)), int(math.floor((la + dla) / CLAT)) + 1):
                for b in range(int(math.floor((lo - dlo) / CLON)), int(math.floor((lo + dlo) / CLON)) + 1):
                    out.add((a, b))
    return out


def boxes(cs):
    """merge cells of one latitude row that touch into bounding boxes -> [(south, west, north, east, [cells])]"""
    rows = {}
    for a, b in cs:
        rows.setdefault(a, []).append(b)
    out = []
    for a, bs in sorted(rows.items()):
        bs.sort()
        run = [bs[0]]
        for b in bs[1:]:
            if b == run[-1] + 1 and len(run) < 6:
                run.append(b)
            else:
                out.append((a, run)); run = [b]
        out.append((a, run))
    return [(round(a * CLAT, 4), round(r[0] * CLON, 4), round((a + 1) * CLAT, 4), round((r[-1] + 1) * CLON, 4), [(a, b) for b in r]) for a, r in out]


def query(bx):
    parts_p, parts_w = [], []
    for s, w, n, e, _ in bx:
        bb = f"({s},{w},{n},{e})"
        parts_p += [f + bb + ";" for f in POI_FILTERS]
        parts_w += [f + bb + ";" for f in WAY_FILTERS]
    return "[out:json][timeout:240];(" + "".join(parts_p) + ")->.p;.p out tags center qt;(" + "".join(parts_w) + ")->.w;.w out tags geom qt;"


def post(q):
    last = None
    for attempt in range(12):
        url = SERVERS[attempt % len(SERVERS)]
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": UA})
            raw = urllib.request.urlopen(req, timeout=300).read().decode()
            d = json.loads(raw)
            if "elements" in d and not (d.get("remark") and "error" in d["remark"].lower()):
                return d["elements"]
            last = d.get("remark")
        except Exception as e:
            last = str(e)[:120]
        print("   retry", attempt + 1, last, flush=True)
        time.sleep(min(90, 10 * (attempt + 1)))
    raise RuntimeError(f"Overpass failed: {last}")


def fetch(batch=6):
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {"cells": {}, "elements": {}}
    todo = [c for c in cells() if f"{c[0]},{c[1]}" not in cache["cells"]]
    bx = boxes(todo)
    print(len(todo), "cells to fetch in", len(bx), "boxes,", math.ceil(len(bx) / batch), "queries", flush=True)
    for i in range(0, len(bx), batch):
        part = bx[i:i + batch]
        t0 = time.time()
        els = post(query(part))
        for el in els:
            cache["elements"][f'{el["type"][0]}{el["id"]}'] = el
        for b in part:
            for c in b[4]:
                cache["cells"][f"{c[0]},{c[1]}"] = 1
        json.dump(cache, open(CACHE, "w"), ensure_ascii=False)
        print(f"  query {i // batch + 1}/{math.ceil(len(bx) / batch)}: {len(els)} elements in {time.time() - t0:.0f} s, total {len(cache['elements'])}", flush=True)
        time.sleep(6)
    print("done", len(cache["elements"]), "elements")


def _pos(el):
    if "lat" in el:
        return el["lat"], el["lon"]
    c = el.get("center")
    return (c["lat"], c["lon"]) if c else None


def _len(g):
    from app_geo import hav
    return sum(hav(a[0], a[1], b[0], b[1]) for a, b in zip(g, g[1:]))


def load():
    cache = json.load(open(CACHE))
    pois, tunnels, ferries = [], [], []
    for el in cache["elements"].values():
        t = el.get("tags") or {}
        if el["type"] == "way" and (t.get("tunnel") == "yes" and t.get("highway")) and "geometry" in el:
            g = [(p["lat"], p["lon"]) for p in el["geometry"]]
            tunnels.append({"geom": g, "name": t.get("name") or t.get("tunnel:name"), "lit": t.get("lit"), "bicycle": t.get("bicycle"),
                            "ref": t.get("ref"), "highway": t.get("highway")})
            continue
        if el["type"] == "way" and t.get("route") == "ferry" and "geometry" in el:
            ferries.append({"geom": [(p["lat"], p["lon"]) for p in el["geometry"]], "name": t.get("name")})
            continue
        pos = _pos(el)
        if not pos:
            continue
        cat = None
        shop, am, tour = t.get("shop"), t.get("amenity"), t.get("tourism")
        if shop in ("supermarket", "convenience", "general"):
            cat = "food"
        elif shop == "bicycle":
            cat = "bike"
        elif tour == "camp_site":
            if t.get("tents") == "no" or t.get("access") in ("private", "no"):
                continue
            cat = "camp"
        elif tour == "wilderness_hut":
            if t.get("access") in ("private", "no") or any(k.startswith("dnt:") for k in t):
                continue
            cat = "shelter"
        elif am == "drinking_water":
            cat = "water"
        elif am == "toilets":
            if t.get("access") in ("private", "no", "customers"):
                continue
            cat = "wc"
        elif am == "shelter":
            if t.get("shelter_type") in ("public_transport", "changing_rooms", "rock_shelter", "field_shelter") or t.get("access") in ("private", "no"):
                continue
            cat = "shelter"
        elif am == "bicycle_repair_station":
            cat = "fix"
        elif am == "pharmacy":
            cat = "pharm"
        elif am == "hospital":
            cat = "hosp"
        elif t.get("railway") in ("station", "halt"):
            if t.get("station") in ("subway", "light_rail", "funicular") or t.get("usage") == "tourism" or t.get("disused") == "yes":
                continue
            cat = "train"
        if not cat:
            continue
        p = {"lat": pos[0], "lon": pos[1], "cat": cat, "name": t.get("name") or t.get("brand") or ""}
        oh = t.get("opening_hours")
        if oh and len(oh) <= 90:
            p["oh"] = oh
        if cat in ("camp", "bike", "hosp") and (t.get("website") or t.get("contact:website")):
            w = t.get("website") or t.get("contact:website")
            if re.match(r"https?://", w) and len(w) < 120:
                p["web"] = w
        if cat in ("camp", "bike") and (t.get("phone") or t.get("contact:phone")):
            p["ph"] = (t.get("phone") or t.get("contact:phone"))[:24]
        notes = []
        if cat == "camp":
            if t.get("cabins") == "yes" or t.get("cabin") == "yes":
                notes.append("cabins")
            if t.get("fee") == "no":
                notes.append("free")
            if t.get("backcountry") == "yes":
                notes.append("basic")
        if cat == "wc" and t.get("fee") == "yes":
            notes.append("fee")
        if cat == "shelter" and t.get("shelter_type"):
            notes.append(t["shelter_type"].replace("_", " "))
        if cat == "water" and t.get("seasonal") == "yes":
            notes.append("seasonal")
        if cat == "bike" and t.get("service:bicycle:repair") == "yes":
            notes.append("repairs")
        if notes:
            p["note"] = ", ".join(notes)
        pois.append(p)
    # the same place is sometimes mapped twice (node and building): keep one per category within 40 m
    from app_geo import hav
    pois.sort(key=lambda p: (p["cat"], round(p["lat"], 3), round(p["lon"], 3), -len(p["name"])))
    out = []
    for p in pois:
        if out and out[-1]["cat"] == p["cat"] and hav(out[-1]["lat"], out[-1]["lon"], p["lat"], p["lon"]) < 40:
            continue
        out.append(p)
    return {"pois": out, "tunnels": tunnels, "ferries": ferries}


if __name__ == "__main__":
    if "fetch" in sys.argv:
        fetch()
    else:
        cs = cells(); bx = boxes(cs)
        print(len(cs), "cells,", len(bx), "boxes,", math.ceil(len(bx) / 14), "queries; query length", len(query(bx[:14])))
