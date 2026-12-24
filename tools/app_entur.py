"""Find the Entur stop place (ferry quay) at both ends of every ferry crossing, cached in tools/entur_cache.json.

  python3 -I -u app_entur.py              look up the quays that are not cached yet
  python3 -I -u app_entur.py durations    look up how long each crossing takes (add "redo" to ask again)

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


QUERY = """query($from:Location!,$to:Location!,$dt:DateTime){trip(from:$from,to:$to,dateTime:$dt,searchWindow:1440,numTripPatterns:30,
modes:{accessMode:foot,egressMode:foot,transportModes:[{transportMode:water}]}){tripPatterns{legs{mode expectedStartTime expectedEndTime}}}}"""


def crossing(ea, eb, when):
    """minutes of the boat rides from quay ea to quay eb found in the 24 hours from `when` (ISO time)"""
    body = json.dumps({"query": QUERY, "variables": {"from": {"place": ea}, "to": {"place": eb}, "dt": when}}).encode()
    req = urllib.request.Request("https://api.entur.io/journey-planner/v3/graphql", data=body,
                                 headers={"ET-Client-Name": CLIENT, "Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=40))
    import datetime as dtm
    out = set()
    for tp in ((d.get("data") or {}).get("trip") or {}).get("tripPatterns") or []:
        legs = [l for l in tp["legs"] if l["mode"] != "foot"]
        if len(legs) != 1 or legs[0]["mode"] != "water":
            continue
        a = dtm.datetime.fromisoformat(legs[0]["expectedStartTime"]); b = dtm.datetime.fromisoformat(legs[0]["expectedEndTime"])
        out.add((legs[0]["expectedStartTime"], int(round((b - a).total_seconds() / 60))))
    return sorted(m for _, m in out)


def durations():
    """Typical crossing time per ferry (median of the boats on three days), kept in the cache under "dur:<from>><to>".
    A crossing that does not sail at this time of year gets null; app_build.py has a hand-written figure for those."""
    import app_build as B, datetime as dtm, statistics
    cache = json.load(open(CACHE)) if os.path.exists(CACHE) else {}
    pairs = {}
    for key, raw in B.all_versions():
        for f in B.ferries_for(B.track(raw)):
            if f.get("ea") and f.get("eb"):
                pairs[(f["ea"], f["eb"])] = f["n"]
    todo = {k: n for k, n in pairs.items() if f"dur:{k[0]}>{k[1]}" not in cache or "redo" in sys.argv}
    print(len(pairs), "crossings,", len(todo), "to look up")
    now = dtm.datetime.now(dtm.timezone.utc).replace(hour=3, minute=0, second=0, microsecond=0)
    for (ea, eb), n in todo.items():
        mins, per_day = [], []
        try:
            for add in (1, 3, 6):
                m = crossing(ea, eb, (now + dtm.timedelta(days=add)).isoformat())
                mins += m; per_day.append(len(m)); time.sleep(0.4)
        except Exception as e:
            print("  ERR", n, str(e)[:80]); continue
        cache[f"dur:{ea}>{eb}"] = {"min": int(statistics.median(mins)), "n": max(per_day)} if mins else None
        print(f"  {n:34s}", cache[f"dur:{ea}>{eb}"], flush=True)
        json.dump(cache, open(CACHE, "w"), ensure_ascii=False, indent=1)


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
    if "durations" in sys.argv:
        durations()
    else:
        main()
