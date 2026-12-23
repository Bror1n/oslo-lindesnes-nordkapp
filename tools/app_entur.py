"""Find the Entur stop place (ferry quay) at both ends of every ferry crossing, cached in tools/entur_cache.json.

  python3 -I -u app_entur.py        look up the quays that are not cached yet

The web app uses the ids to ask Entur's journey planner for the next departures.
"""
import json, os, sys, time, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
CACHE = os.path.join(HERE, 'entur_cache.json')
CLIENT = "private-biketourmap"


def reverse(la, lo, radius_km):
    url = "https://api.entur.io/geocoder/v1/reverse?" + urllib.parse.urlencode(
        {"point.lat": f"{la:.5f}", "point.lon": f"{lo:.5f}", "boundary.circle.radius": radius_km, "size": 40, "layers": "venue"})
    req = urllib.request.Request(url, headers={"ET-Client-Name": CLIENT})
    d = json.load(urllib.request.urlopen(req, timeout=30))
    best = None
    for f in d.get("features", []):
        p = f["properties"]
        cats = p.get("category") or []
        if not ("ferryStop" in cats or "harbourPort" in cats):
            continue
        if best is None or p.get("distance", 9) < best["d"]:
            best = {"id": p["id"], "name": p["name"], "d": round(p.get("distance", 0), 2), "cats": cats}
    return best


def main():
    import app_build as B
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    todo = {}
    for key, raw in B.all_versions():
        t = B.track(raw)
        for f in B.ferries_for(t):
            if f.get("bus"):
                continue
            explicit = any(abs(t.lat[e["a"]] - f["a"][0]) < 1e-4 for e in t.explicit)
            for la, lo in (f["a"], f["b"]):
                k = B.qkey(la, lo)
                if k not in cache:
                    todo[k] = (la, lo, 3.0 if explicit else 0.8, f["n"])
    print(len(todo), "quays to look up")
    for k, (la, lo, r, n) in todo.items():
        try:
            cache[k] = reverse(la, lo, r)
        except Exception as e:
            print("  ERR", n, str(e)[:80]); continue
        q = cache[k]
        print(f"  {n:34s} {k:18s} ->", (q["name"], q["id"], q["d"]) if q else None, flush=True)
        json.dump(cache, open(CACHE, "w"), ensure_ascii=False, indent=1)
        time.sleep(0.4)
    print("cached", len(cache), "missing", sum(1 for v in cache.values() if not v))


if __name__ == "__main__":
    main()
