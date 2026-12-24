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


# A second round over the same cells, for places that matter where shops are far apart: fuel stations (the kiosk is the
# only food for a long way in Finnmark), cafés and diners, and sports shops (the bike workshop of a small town).
#   python3 -I -u app_osm.py extra
EXTRA_FILTERS = ['nwr[amenity~"^(fuel|cafe|restaurant|fast_food)$"]', 'nwr[shop=sports]']


def _near_grid(pts, cell=0.05):
    g = {}
    for la, lo in pts:
        g.setdefault((int(math.floor(la / cell)), int(math.floor(lo / (2 * cell)))), []).append((la, lo))
    return g


def _within(g, la, lo, km, cell=0.05):
    from app_geo import hav
    a0, b0 = int(math.floor(la / cell)), int(math.floor(lo / (2 * cell)))
    r = int(km / (cell * 111)) + 1
    for a in range(a0 - r, a0 + r + 1):
        for b in range(b0 - r, b0 + r + 1):
            for q in g.get((a, b), ()):
                if hav(la, lo, q[0], q[1]) <= km * 1000:
                    return True
    return False


def _count_within(g, la, lo, km, cell=0.05):
    from app_geo import hav
    a0, b0 = int(math.floor(la / cell)), int(math.floor(lo / (2 * cell)))
    r = int(km / (cell * 111)) + 1
    return sum(1 for a in range(a0 - r, a0 + r + 1) for b in range(b0 - r, b0 + r + 1) for q in g.get((a, b), ()) if hav(la, lo, q[0], q[1]) <= km * 1000)


def fetch_extra(batch=6):
    cache = json.load(open(CACHE))
    done = cache.setdefault("cells_x", {})
    todo = [c for c in cells() if f"{c[0]},{c[1]}" not in done]
    bx = boxes(todo)
    print(len(todo), "cells to fetch in", len(bx), "boxes,", math.ceil(len(bx) / batch), "queries", flush=True)
    # places to eat are only kept where the nearest grocery is more than 3 km away: a town has hundreds of them
    shops = _near_grid([p for p in (_pos(el) for el in cache["elements"].values() if (el.get("tags") or {}).get("shop") in ("supermarket", "convenience", "general")) if p])
    for i in range(0, len(bx), batch):
        part = bx[i:i + batch]
        t0 = time.time()
        q = "[out:json][timeout:240];(" + "".join(f + f"({s},{w},{n},{e});" for s, w, n, e, _ in part for f in EXTRA_FILTERS) + ");out tags center qt;"
        els = post(q)
        kept = 0
        for el in els:
            tg = el.get("tags") or {}
            pos = _pos(el)
            if not pos:
                continue
            if tg.get("amenity") in ("cafe", "restaurant", "fast_food") and _within(shops, pos[0], pos[1], 3):
                continue
            cache["elements"][f'{el["type"][0]}{el["id"]}'] = el
            kept += 1
        for b in part:
            for c in b[4]:
                done[f"{c[0]},{c[1]}"] = 1
        json.dump(cache, open(CACHE, "w"), ensure_ascii=False)
        print(f"  query {i // batch + 1}/{math.ceil(len(bx) / batch)}: {len(els)} elements, {kept} kept, in {time.time() - t0:.0f} s, total {len(cache['elements'])}", flush=True)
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


# Places tagged as a hospital that are no use to a rider who is hurt: nursing homes, psychiatric units, clinics by appointment.
NOT_A_HOSPITAL = re.compile(r"sykehjem|sjukeheim|bo- og|bu- og|hjemmetjeneste|heimeteneste|DPS\b|psykiatr|BUP|plastikk|rehab|habiliter|poliklinikk|"
                            r"brystsenter|sengepost|omsorg|aldersheim|aldershjem|eldresenter|administrasjon|ambulanse|avdelingen|"
                            r"åsgård|blakstad|gaustad|granli|vinderen|radium|aleris", re.I)      # the last line: psychiatric, cancer and private units known by name
A_HOSPITAL = re.compile(r"sykehus|sjukehus|hospital|helsesenter|helsehus|legevakt|st\.? ?olavs", re.I)
HEALTH_CENTRE = re.compile(r"helsesenter|helsehus|legevakt", re.I)
SPORT_CHAIN = re.compile(r"sport ?1|intersport|g-sport|g sport|xxl|mx sport|anton sport|sportshuset", re.I)
UNSTAFFED = re.compile(r"automat|uno-?x|express|tanken|bunker|truck|marina|småbåt|båt|lpg|gass|varmeservice|\bved\b|tankanlegg|diesel|\b1-2-3\b|minol", re.I)
FUEL_CHAIN = re.compile(r"circle ?k|\byx\b|esso|\bbest\b|shell|7-eleven|statoil", re.I)
NOT_A_SHOP = re.compile(r"duty.?free|tax.?free|travel value", re.I)
INDOORS = lambda t: t.get("level") not in (None, "0") or t.get("indoor") in ("yes", "room")      # inside a building, often behind a gate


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
            if NOT_A_SHOP.search(t.get("name") or ""):
                continue
            cat = "food"
        elif shop == "bicycle":
            cat = "bike"
        elif shop == "sports":
            # the sports shop of a small town is often its bike workshop: kept where it says it repairs bikes, or is one of the chains that do
            if not (t.get("service:bicycle:repair") == "yes" or t.get("service:bicycle:retail") == "yes" or SPORT_CHAIN.search((t.get("name") or "") + " " + (t.get("brand") or ""))):
                continue
            cat = "bike"
        elif am == "fuel":
            # A staffed station has a kiosk with food and a toilet, and is often open when the village shop is shut.
            # A pump on its own, a boat harbour or a gas depot is no use to a cyclist: a station is kept only on a sign
            # that somebody works there. That is a shop, food or a toilet, a car wash, opening hours that are not round the
            # clock, or one of the chains with kiosks together with opening hours of any kind. A chain name alone is not
            # enough: every chain has card pumps under the same name.
            nm = (t.get("name") or "") + " " + (t.get("brand") or "")
            oh = (t.get("opening_hours") or "").strip()
            if (t.get("automated") == "yes" or UNSTAFFED.search(nm) or t.get("access") in ("private", "no")
                    or t.get("waterway") == "fuel" or "seamark:type" in t):
                continue
            all_hours = oh in ("24/7", "Mo-Su 00:00-24:00", "00:00-24:00")
            if not (t.get("shop") in ("convenience", "kiosk", "yes", "supermarket") or "yes" in (t.get("food"), t.get("fast_food"), t.get("toilets"), t.get("car_wash"))
                    or (oh and not all_hours) or (oh and FUEL_CHAIN.search(nm))):
                continue
            cat = "fuel"
        elif am in ("cafe", "restaurant", "fast_food"):
            if t.get("access") in ("private", "no"):
                continue
            cat = "eat"
        elif tour == "camp_site":
            if t.get("tents") == "no" or t.get("access") in ("private", "no"):
                continue
            cat = "camp"
        elif tour == "wilderness_hut":
            if t.get("access") in ("private", "no") or any(k.startswith("dnt:") for k in t):
                continue
            cat = "shelter"
        elif am == "drinking_water":
            if t.get("access") in ("private", "no", "customers", "permit") or INDOORS(t):
                continue
            cat = "water"
        elif am == "toilets":
            if t.get("access") in ("private", "no", "customers") or INDOORS(t):
                continue
            cat = "wc"
        elif am == "shelter":
            if t.get("shelter_type") in ("public_transport", "changing_rooms", "rock_shelter", "field_shelter", "wildlife_hide", "bicycle_parking", "kids_hut",
                                         "pergola", "building", "lean_to_boulder") or t.get("access") in ("private", "no"):
                continue
            cat = "shelter"
        elif am == "bicycle_repair_station":
            cat = "fix"
        elif am == "pharmacy":
            cat = "pharm"
        elif am == "hospital":
            nm = t.get("name") or ""
            if t.get("emergency") == "no" or NOT_A_HOSPITAL.search(nm) or not (t.get("emergency") == "yes" or A_HOSPITAL.search(nm)):
                continue
            cat = "hosp"
        elif t.get("railway") in ("station", "halt"):
            if t.get("station") in ("subway", "light_rail", "funicular") or t.get("usage") == "tourism" or t.get("disused") == "yes":
                continue
            cat = "train"
        if not cat:
            continue
        p = {"lat": pos[0], "lon": pos[1], "cat": cat, "name": t.get("name") or t.get("brand") or ""}
        if p["name"].isupper() and len(p["name"]) > 12 and not re.search(r"\d", p["name"]):
            p["name"] = p["name"].title()                    # a name shouted in capitals
        oh = t.get("opening_hours")
        if oh and len(oh) <= 90:
            p["oh"] = oh
        if cat in ("camp", "bike", "hosp") and (t.get("website") or t.get("contact:website")):
            w = t.get("website") or t.get("contact:website")
            if re.match(r"https?://", w) and len(w) < 120:
                p["web"] = w
        if cat in ("camp", "bike", "eat") and (t.get("phone") or t.get("contact:phone")):
            p["ph"] = re.split(r"[;,/]", t.get("phone") or t.get("contact:phone"))[0].strip()[:24]      # the first number, when the field holds two
        notes = []
        if cat == "camp":
            if t.get("cabins") == "yes" or t.get("cabin") == "yes":
                notes.append("cabins")
            if t.get("fee") == "no":
                notes.append("free")
            if t.get("backcountry") == "yes":
                notes.append("basic")
            if t.get("shower") == "yes":
                notes.append("showers")
            if t.get("drinking_water") == "yes":
                notes.append("water")
        if cat == "hosp":
            if t.get("emergency") == "yes":
                notes.append("emergency")
            elif HEALTH_CENTRE.search(p["name"]):
                notes.append("health centre")
        if cat == "wc" and t.get("fee") == "yes":
            notes.append("fee")
        if cat == "shelter" and t.get("shelter_type"):
            notes.append(t["shelter_type"].replace("_", " "))
        if cat == "water" and t.get("seasonal") == "yes":
            notes.append("seasonal")
        if cat == "bike" and shop == "sports":
            notes.append("sports shop")
        if cat == "bike" and t.get("service:bicycle:repair") == "yes":
            notes.append("repairs")
        if cat == "fuel" and (t.get("shop") in ("convenience", "kiosk", "yes") or t.get("compressed_air") == "yes"):
            notes.append("kiosk" if t.get("shop") else "air")
        if cat == "eat":
            notes.append({"cafe": "cafe", "restaurant": "restaurant", "fast_food": "fast food"}[am])
        if notes:
            p["note"] = ", ".join(notes)
        pois.append(p)
    from app_geo import hav
    # A sports shop stands in for a bike shop only where there is no real one within 15 km. Done before the next step:
    # a sports shop next door to a bike shop would otherwise push the bike shop out as "the same place mapped twice".
    real = _near_grid([(p["lat"], p["lon"]) for p in pois if p["cat"] == "bike" and "sports shop" not in p.get("note", "")], cell=0.1)
    pois = [p for p in pois if not (p["cat"] == "bike" and "sports shop" in p.get("note", "") and _within(real, p["lat"], p["lon"], 15, cell=0.1))]
    # the same place is sometimes mapped twice (node and building): keep one per category within 40 m
    pois.sort(key=lambda p: (p["cat"], round(p["lat"], 3), round(p["lon"], 3), -len(p["name"])))
    out = []
    for p in pois:
        if out and out[-1]["cat"] == p["cat"] and hav(out[-1]["lat"], out[-1]["lon"], p["lat"], p["lon"]) < 40:
            continue
        out.append(p)
    # Where shops are few, the kiosk of a fuel station or a roadside café is what there is. In towns they would only
    # crowd the lists. A café is kept where the nearest grocery is more than 3 km away; a staffed fuel station where
    # there are at most three groceries within 3 km (the village with one shop that closes early and on Sundays).
    # A sports shop is kept as a bike shop only where there is no real one within 15 km.
    shops = _near_grid([(p["lat"], p["lon"]) for p in out if p["cat"] == "food"])
    bikes = _near_grid([(p["lat"], p["lon"]) for p in out if p["cat"] == "bike" and "sports shop" not in p.get("note", "")], cell=0.1)
    out = [p for p in out if not (p["cat"] == "eat" and _within(shops, p["lat"], p["lon"], 3))
           and not (p["cat"] == "fuel" and _count_within(shops, p["lat"], p["lon"], 3) > 3)
           and not (p["cat"] == "bike" and "sports shop" in p.get("note", "") and _within(bikes, p["lat"], p["lon"], 15, cell=0.1))]
    return {"pois": out, "tunnels": tunnels, "ferries": ferries}


if __name__ == "__main__":
    if "extra" in sys.argv:
        fetch_extra()
    elif "fetch" in sys.argv:
        fetch()
    else:
        cs = cells(); bx = boxes(cs)
        print(len(cs), "cells,", len(bx), "boxes,", math.ceil(len(bx) / 14), "queries; query length", len(query(bx[:14])))
