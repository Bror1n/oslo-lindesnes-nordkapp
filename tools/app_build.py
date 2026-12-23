"""Build the data files of the web app (rute/app/data/route.json and poi.json).

Run after route.py / build.py:   python3 -I app_build.py
Optional inputs, used when present: osm_cache.json (app_osm.py) and entur_cache.json (app_entur.py).
"""
import json, os, re, sys, math, datetime, hashlib
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
OUT = os.path.join(ROOT, 'app', 'data')
from landmarks import LANDMARKS, VLANDMARKS
from variants import VARIANTS, GRAVEL_BLOCK, GRAVEL_NOTES
from home import HOME
from app_notes import STAGE_NOTES, REST_AFTER, START_DATE, FERRY_NAMES, DETOUR_FROM
import app_geo as G

st = json.load(open(os.path.join(HERE, 'routed.json')))
vr = json.load(open(os.path.join(HERE, 'routed_variants.json')))
gr = json.load(open(os.path.join(HERE, 'routed_gravel.json')))
LG = json.load(open(os.path.join(HERE, 'landmark_geo.json')))
HUTS = json.load(open(os.path.join(HERE, 'dnt_huts.json')))
KIND = {"betjent": "Staffed lodge", "selvbetjent": "Self-service cabin", "ubetjent": "No-service cabin"}
names = [s["name"] for s in st]


def differs(a, b):
    return abs(a["km"] - b["km"]) > 0.05 or abs(a["unpaved_km"] - b["unpaved_km"]) > 0.05


# ---------- every stage version gets a Track (full resolution) ----------
_tracks = {}


def track(raw):
    t = _tracks.get(id(raw))
    if t is None:
        lat, lon, ele, et, explicit, leg, push = G.merge_stage(raw)
        t = G.Track(lat, lon, ele, et)
        t.explicit, t.leg, t.raw, t.push = explicit, leg, raw, push
        t.f = raw["km"] * 1000 / t.ride_m if t.ride_m else 1.0     # scale chainage to the headline distance
        _tracks[id(raw)] = t
    return t


def km_of(t, chain_m):
    return round(chain_m * t.f / 1000, 1)


def all_versions():
    """(key, raw stage) for every stage version that the app can show"""
    out = []
    for i, s in enumerate(st, 1):
        out.append((f"m{i:02d}", s))
        if differs(s, gr["main"][i - 1]):
            out.append((f"m{i:02d}g", gr["main"][i - 1]))
    for i, s in enumerate(gr["block"], 1):
        out.append((f"gb{i}", s))
    for v in VARIANTS:
        for i, s in enumerate(vr[v["id"]], 1):
            out.append((f"{v['id']}-{i:02d}", s))
            g = gr["variants"][v["id"]][i - 1]
            if differs(s, g):
                out.append((f"{v['id']}-{i:02d}g", g))
    return out


# ---------- optional OSM / Entur data ----------
def _load(name):
    p = os.path.join(HERE, name)
    return json.load(open(p)) if os.path.exists(p) else None


OSM = None
ENTUR = _load('entur_cache.json') or {}
try:
    import app_osm
    OSM = app_osm.load()
except Exception as e:                                   # the build works without it
    print("no OSM data:", e)

CAT_MAX = {"food": 2000, "camp": 3000, "bike": 5000, "fix": 1000, "water": 500, "wc": 500, "shelter": 1500,
           "train": 3000, "pharm": 2000, "hosp": 6000}
CATS = list(CAT_MAX)
poi_used = {}                                             # osm poi index -> new index
_poi_grid = None


def poi_grid():
    global _poi_grid
    if _poi_grid is None:
        _poi_grid = {}
        for i, p in enumerate(OSM["pois"]):
            _poi_grid.setdefault((int(math.floor(p["lat"] / 0.1)), int(math.floor(p["lon"] / 0.2))), []).append(i)
    return _poi_grid


def pois_for(t):
    if not OSM:
        return []
    grid = poi_grid()
    cells = set()
    for i in range(0, len(t.lat), 20):
        ci, cj = int(math.floor(t.lat[i] / 0.1)), int(math.floor(t.lon[i] / 0.2))
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                cells.add((ci + a, cj + b))
    out = []
    for c in cells:
        for i in grid.get(c, ()):
            p = OSM["pois"][i]
            r = t.project(p["lat"], p["lon"], CAT_MAX[p["cat"]])
            if r:
                out.append((i, r[1], r[0]))
    out.sort(key=lambda x: x[1])
    return out


def tunnels_for(t):
    """tunnels the track runs through: OSM tunnel ways whose own line the track follows (within 3 m)"""
    if not OSM:
        return []
    b = t.bbox
    hits = []
    for w in OSM["tunnels"]:
        g = w["geom"]
        if g[0][0] < b[0] - .01 or g[0][0] > b[1] + .01 or g[0][1] < b[2] - .02 or g[0][1] > b[3] + .02:
            continue
        pts = list(g)
        dense = []                      # densify, so that a tunnel drawn with two nodes is still checked along its length
        for (la1, lo1), (la2, lo2) in zip(pts, pts[1:]):
            n = max(1, int(G.hav(la1, lo1, la2, lo2) // 60))
            for q in range(n):
                dense.append((la1 + (la2 - la1) * q / n, lo1 + (lo2 - lo1) * q / n))
        dense.append(pts[-1])
        ok = []
        for la, lo in dense:
            r = t.project(la, lo, 3)
            if r:
                ok.append(r[1])
        if len(ok) >= 0.9 * len(dense) and ok:
            hits.append({"a": min(ok), "b": max(ok), "n": w.get("name") or "", "lit": w.get("lit"), "bic": w.get("bicycle"),
                         "ref": w.get("ref") or "", "hw": w.get("highway")})
    hits.sort(key=lambda h: h["a"])
    merged = []
    for h in hits:
        if merged and h["a"] - merged[-1]["b"] < 60 and (not h["n"] or not merged[-1]["n"] or h["n"] == merged[-1]["n"]):
            m = merged[-1]
            m["b"] = max(m["b"], h["b"]); m["n"] = m["n"] or h["n"]; m["ref"] = m["ref"] or h["ref"]
            m["lits"].append(h["lit"]); m["bics"].append(h["bic"]); m["hws"].append(h["hw"])
        else:
            merged.append(dict(h, lits=[h["lit"]], bics=[h["bic"]], hws=[h["hw"]]))
    out = []
    for m in merged:
        L = m["b"] - m["a"]
        if L < 120:
            continue
        lits = set(m["lits"])
        lit = True if lits == {"yes"} else (False if "no" in lits else None)
        la, lo = t.at((m["a"] + m["b"]) / 2)
        d = {"n": m["n"] or (f"Tunnel on {m['ref']}" if m["ref"] else "Tunnel"), "km": km_of(t, m["a"]), "len": int(round(L * t.f, -1)),
             "ll": [round(la, 5), round(lo, 5)]}
        if lit is not None:
            d["lit"] = lit
        if all(hw in ("cycleway", "path", "footway") for hw in m["hws"]):
            d["own"] = 1                 # a tunnel or tube of its own for bikes and walkers
        elif "no" in m["bics"]:
            d["ban"] = True
        out.append(d)
    return out


QUAY_NAMES = {"Risør Øisangbrygga": "Risør", "Lærdalsøyri": "Lærdal"}


def clean_quay(n):
    n = re.sub(r"\s+(ferjekai|ferjekaia|fergekai|ferjeleie|kai|båtkai|hurtigbåtkai)$", "", n.strip(), flags=re.I)
    n = re.sub(r",.*$", "", n).strip()
    return QUAY_NAMES.get(n, n)


def qkey(la, lo):
    """cache key of a quay position; rounded twice on purpose, the same way app_entur.py sees the coordinates"""
    return f"{round(la, 5):.4f},{round(lo, 5):.4f}"


def entur_quay(la, lo):
    return ENTUR.get(qkey(la, lo)) if ENTUR else None


def osm_ferry_name(a, b):
    if not OSM:
        return None
    best = None
    for w in OSM["ferries"]:
        if not w.get("name"):
            continue
        g = w["geom"]
        d1 = G.hav(a[0], a[1], g[0][0], g[0][1]) + G.hav(b[0], b[1], g[-1][0], g[-1][1])
        d2 = G.hav(a[0], a[1], g[-1][0], g[-1][1]) + G.hav(b[0], b[1], g[0][0], g[0][1])
        d = min(d1, d2)
        if d < 2500 and (best is None or d < best[0]):
            best = (d, w["name"], d2 < d1)
    if not best:
        return None
    parts = [x.strip() for x in re.split(r"\s*[-–—]\s*", best[1]) if x.strip()]
    if len(parts) != 2:
        return None
    if best[2]:
        parts.reverse()
    return " – ".join(parts)


def ferries_for(t):
    out = []
    et, n = t.et, len(t.et)
    i = 0
    while i < n:
        if et[i] != G.FERRY:
            i += 1
            continue
        j = i
        while j + 1 < n and et[j + 1] == G.FERRY:
            j += 1
        p0, p1 = i, j + 1
        ex = next((e for e in t.explicit if p0 <= e["a"] <= p1), None)
        if ex:
            a = (t.lat[ex["a"]], t.lon[ex["a"]]); b = (t.lat[ex["b"]], t.lon[ex["b"]])
            x, y = [q.strip() for q in ex["name"].split(" – ")] if ex["name"] else ("", "")
        else:
            a = (t.lat[p0], t.lon[p0]); b = (t.lat[p1], t.lon[p1])
            pts = t.raw["points"]
            x, y = pts[t.leg[i]], pts[min(t.leg[i] + 1, len(pts) - 1)]
        L = sum(t.elen[q] for q in range(i, j + 1))
        bus = (x, y) == ("Lærdalsøyri", "Sogndal")
        qa, qb = entur_quay(*a), entur_quay(*b)
        if ex:
            name = f"{clean_quay(x)} – {clean_quay(y)}"
        elif qa and qb:
            name = f"{clean_quay(qa['name'])} – {clean_quay(qb['name'])}"
        else:
            name = osm_ferry_name(a, b) or FERRY_NAMES.get((x, y)) or f"{clean_quay(x)} – {clean_quay(y)}"
        d = {"n": name, "km": km_of(t, t.cum[p0]), "len": round(L / 1000, 1), "a": [round(a[0], 5), round(a[1], 5)], "b": [round(b[0], 5), round(b[1], 5)]}
        if bus:
            d["bus"] = 1
        if qa and qb and not bus:
            d["ea"], d["eb"] = qa["id"], qb["id"]
            d["qa"], d["qb"] = qa["name"], qb["name"]
        out.append(d)
        i = j + 1
    return out


# ---------- landmarks and cabins ----------
def lm_positions(raw, items):
    """same placement rule as build.py: verified coordinates, else snap 'route' items to the track"""
    t = track(raw)
    out = []
    for kind, name, q, la, lo, extra, text in items:
        if name in LG:
            la, lo = LG[name]
        elif kind == "route":
            r = t.project(la, lo)
            if r and r[0] < 11000:
                la, lo = r[2], r[3]
        out.append({"k": kind[0], "n": name, "x": extra, "t": text, "ll": [round(la, 5), round(lo, 5)]})
    return out


def lm_with_km(t, lm):
    out = []
    for l in lm:
        r = t.project(l["ll"][0], l["ll"][1])
        turn = DETOUR_FROM.get(l["n"]) if l["k"] == "d" else None
        d = dict(l, km=km_of(t, (t.project(turn[0], turn[1]) if turn else r)[1]))
        if l["k"] == "d":
            d["off"] = round(r[0] / 1000, 1)
        out.append(d)
    out.sort(key=lambda l: l["km"])
    return out


def hut_assign(raws):
    """each DNT cabin within 5 km goes to the nearest stage of this list (as in build.py)"""
    ts = [track(r) for r in raws]
    out = [[] for _ in raws]
    for la, lo, name, cls, ele, cap, lock, op, web in HUTS:
        if cls == "stengt" or re.search(r"dagsturhytt|perletur|sikringsbu", name, re.I):
            continue
        best = None
        for i, t in enumerate(ts):
            r = t.project(la, lo, 5000)
            if r and (best is None or r[0] < best[0]):
                best = (r[0], r[1], i)
        if best:
            if not re.match(r"https?://", web or ""):
                web = ""
            t = ts[best[2]]
            h = {"n": name, "c": KIND.get(cls, "Cabin, type not recorded"), "ll": [la, lo], "km": km_of(t, best[1]), "off": round(best[0] / 1000, 1)}
            for k, v in (("e", ele), ("cap", cap), ("op", op), ("w", web)):
                if v:
                    h[k] = v
            if lock == "yes":
                h["lock"] = 1
            out[best[2]].append(h)
    return [sorted(o, key=lambda h: h["km"]) for o in out]


# ---------- one stage version -> app object ----------
def split_name(name):
    m = re.match(r"^(.*?)\s+–\s+(.*?)(?:\s+\((.*)\))?$", name)
    return (m.group(1), m.group(2), m.group(3) or "") if m else (name, "", "")


def stage_obj(key, raw, lm, huts):
    t = track(raw)
    keep = G.simplify(t.lat, t.lon, t.ele, t.et)
    runs = []
    for a, b in zip(keep, keep[1:]):
        ty = t.et[a]
        if runs and runs[-1][0] == ty:
            runs[-1][1] += 1
        else:
            runs.append([ty, 1])
    road = [i for i in range(len(t.lat)) if (i < len(t.et) and t.et[i] != G.FERRY) or (i > 0 and t.et[i - 1] != G.FERRY)]
    hi_i = max(road, key=lambda i: t.ele[i]); lo_i = min(road, key=lambda i: t.ele[i])
    # Climbing is the router's own figure. Descent follows from it and the height difference between the ends,
    # so the two always agree. The curve "u" spreads the climbing along the stage (metres climbed at every kept point).
    asc = int(round(raw["asc_br"], -1))
    net = t.ele[road[-1]] - t.ele[road[0]]
    desc = max(0, int(round(raw["asc_br"] - net, -1)))
    cu = G.cum_up([t.ele[i] for i in road])
    at = dict(zip(road, cu))
    full, lastv = [], 0.0
    for i in range(len(t.lat)):                              # points out on a ferry carry the value of the quay
        lastv = at.get(i, lastv); full.append(lastv)
    if full[-1] > 0:
        u = [int(round(full[i] * asc / full[-1])) for i in keep]
    else:
        u = [int(round(asc * t.cum[i] / t.ride_m)) if t.ride_m else 0 for i in keep]
    u[-1] = asc
    fr, to, via = split_name(raw["name"])
    o = {"id": key, "name": raw["name"], "from": fr, "to": to, "via": via,
         "km": round(raw["km"], 1), "asc": asc, "desc": desc, "unp": round(raw["unpaved_km"], 1),
         "hi": int(round(t.ele[hi_i])), "hiKm": km_of(t, t.cum[hi_i]), "lo": int(round(t.ele[lo_i])),
         "p": G.enc_poly([t.lat[i] for i in keep], [t.lon[i] for i in keep]),
         "e": G.enc_ints([int(round(t.ele[i])) for i in keep], delta=True),
         "u": G.enc_ints(u, delta=True),
         "r": runs,
         "ferries": ferries_for(t), "tunnels": tunnels_for(t), "climbs": G.climbs(t),
         "lm": lm_with_km(t, lm), "huts": huts}
    walk = [{"km": km_of(t, t.cum[p[4]] + p[1]), "len": int(round(p[2], -1)) or 10, "k": p[3]} for p in t.push if len(p) == 5]
    if walk:
        o["walk"] = sorted(walk, key=lambda w: w["km"])
    for c in o["climbs"]:                                   # chainage on the headline scale
        c[0] = round(c[0] * t.f, 1); c[1] = round(c[1] * t.f, 1)
    pl = pois_for(t)
    if pl:
        flat = []
        for i, chain, d in pl:
            j = poi_used.setdefault(i, len(poi_used))
            flat += [j, int(round(chain * t.f / 100)), int(round(d / 10))]      # index, hectometres along, tens of metres off
        o["poi"] = G.enc_ints(flat)
    o["_n"] = len(keep)
    return o


def stage_list(prefix, raws, graws, lm_for):
    """stage objects for one list (main, a variant, the gravel block); gravel versions attached as .g where they differ"""
    huts = hut_assign(raws)
    ghuts = hut_assign(graws) if graws else None
    out = []
    for i, raw in enumerate(raws):
        key = f"{prefix}{i + 1:02d}" if prefix != "gb" else f"gb{i + 1}"
        lm = lm_positions(raw, lm_for(i, raw))
        o = stage_obj(key, raw, lm, huts[i])
        if graws and differs(raw, graws[i]):
            o["g"] = stage_obj(key + "g", graws[i], lm, ghuts[i])
        out.append(o)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    mainL = stage_list("m", st, gr["main"], lambda i, raw: LANDMARKS.get(i + 1, []))
    ba = names.index(GRAVEL_BLOCK["first"]) + 1; bb = names.index(GRAVEL_BLOCK["last"]) + 1
    blockL = stage_list("gb", gr["block"], None, lambda i, raw: VLANDMARKS.get(raw["name"], []))
    variants = []
    for v in VARIANTS:
        S = vr[v["id"]]
        L = stage_list(v["id"] + "-", S, gr["variants"][v["id"]],
                       lambda i, raw: VLANDMARKS.get(raw["name"]) or (LANDMARKS.get(names.index(raw["name"]) + 1, []) if raw["name"] in names else []))
        variants.append({"id": v["id"], "title": v["title"], "blurb": v["blurb"], "notes": v.get("notes", []),
                         "first": names.index(v["first"]) + 1, "last": names.index(v["last"]) + 1, "stages": L})
    b_end = next(i for i, s in enumerate(st, 1) if s["name"].endswith("Trondheim"))
    # the bus home follows the last stages back to Alta
    back = []
    for s_ in reversed(st[-3:]):
        t = track(s_)
        back += [(t.lat[i], t.lon[i]) for i in range(len(t.lat) - 1, -1, -1)]
    hx = next(p for p in HOME["points"] if p[1] == "Honningsvåg bus stop")
    ap = next(p for p in HOME["points"] if p[1] == "Alta airport")
    i0 = min(range(len(back)), key=lambda i: (back[i][0] - hx[2]) ** 2 + ((back[i][1] - hx[3]) * 0.33) ** 2)
    bus = back[i0:]
    kp = G.simplify([p[0] for p in bus], [p[1] for p in bus], [0] * len(bus), [0] * (len(bus) - 1), tol=25)
    bus = [bus[i] for i in kp] + [(ap[2], ap[3])]
    data = {
        "built": datetime.date.today().isoformat(),
        "parts": [{"first": 1, "last": 5, "name": "Oslo to Lindesnes"}, {"first": 6, "last": b_end, "name": "Lindesnes to Trondheim"},
                  {"first": b_end + 1, "last": len(st), "name": "Trondheim to Nordkapp"}],
        "main": mainL,
        "gblock": {"first": ba, "last": bb, "stages": blockL},
        "variants": variants,
        "gravelNotes": GRAVEL_NOTES,
        "notes": STAGE_NOTES, "restDefault": REST_AFTER, "startDefault": START_DATE,
        "home": {"steps": HOME["steps"], "pts": [{"k": k, "n": n, "ll": [la, lo], "x": x, "t": t} for k, n, la, lo, x, t in HOME["points"]],
                 "bus": G.enc_poly([p[0] for p in bus], [p[1] for p in bus]),
                 "ship": G.enc_poly([p[0] for p in HOME["ship"]], [p[1] for p in HOME["ship"]])},
        "poiCats": CATS,
    }
    P = []
    if OSM:
        for i, _ in sorted(poi_used.items(), key=lambda kv: kv[1]):
            q = OSM["pois"][i]
            row = [round(q["lat"], 5), round(q["lon"], 5), CATS.index(q["cat"]), q.get("name", "")]
            ex = {k: q[k] for k in ("oh", "web", "ph", "note", "brand") if q.get(k)}
            if ex:
                row.append(ex)
            P.append(row)
        data["pv"] = hashlib.sha1(json.dumps(P, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()[:10]
    npts = 0
    def strip(L):
        nonlocal npts
        for o in L:
            npts += o.pop("_n")
            if "g" in o:
                npts += o["g"].pop("_n")
    strip(mainL); strip(blockL)
    for v in variants:
        strip(v["stages"])
    p = os.path.join(OUT, 'route.json')
    json.dump(data, open(p, 'w'), ensure_ascii=False, separators=(",", ":"))
    print("route.json %.0f KB, %d points, %d stage versions" % (os.path.getsize(p) / 1e3, npts, len(all_versions())))
    if OSM:
        p = os.path.join(OUT, 'poi.json')
        json.dump({"v": data["pv"], "cats": CATS, "pois": P}, open(p, 'w'), ensure_ascii=False, separators=(",", ":"))
        print("poi.json %.0f KB, %d places" % (os.path.getsize(p) / 1e3, len(P)))
    # short report
    for o in mainL:
        g = o.get("g")
        print(f'{o["id"]} {o["name"][:44]:44s} {o["km"]:6.1f} km +{o["asc"]:4d} -{o["desc"]:4d} gravel {o["unp"]:5.1f} hi {o["hi"]:4d} ferries {[f["n"] for f in o["ferries"]]} tunnels {len(o["tunnels"])} climbs {len(o["climbs"])} lm {len(o["lm"])} huts {len(o["huts"])}' + (f' | g: {g["km"]} km, gravel {g["unp"]}' if g else ''))


if __name__ == "__main__":
    main()
