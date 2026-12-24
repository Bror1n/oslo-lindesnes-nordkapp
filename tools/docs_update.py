"""Bring the hand-written numbers in RUTE.md and README.md in line with the routed data:  python3 -I docs_update.py
Run it after route.py, build.py and app_build.py. It only touches sentences that quote totals."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
st = json.load(open(os.path.join(HERE, 'routed.json')))
app = json.load(open(os.path.join(ROOT, 'app', 'data', 'route.json')))
from subsea import extra_up
km = sum(s["km"] for s in st); asc = sum(s["asc_br"] + extra_up(s["name"]) for s in st); unp = sum(s["unpaved_km"] for s in st)
ferries = sum(len(s["ferries"]) for s in app["main"])
parts = app["parts"]
pk = [round(sum(s["km"] for s in app["main"][p["first"] - 1:p["last"]])) for p in parts]
pn = [p["last"] - p["first"] + 1 for p in parts]
f = lambda v: f"{int(round(v)):,}"
gm = app["main"]; B = app["gblock"]
gseq = [s.get("g", s) for s in gm[:B["first"] - 1]] + B["stages"] + [s.get("g", s) for s in gm[B["last"]:]]
gunp = round(sum(s["unp"] for s in gseq))
coast = next(v for v in app["variants"] if v["id"] == "coast")
ckm = round(sum(s["km"] for s in coast["stages"]) - sum(s["km"] for s in gm[coast["first"] - 1:coast["last"]]))
cfer = sum(len(s["ferries"]) for s in coast["stages"])

p = os.path.join(ROOT, 'RUTE.md'); r = open(p).read()
r = re.sub(r"\*\*[\d,]+ km of riding, about [\d,]+ m of climbing, \d+ stages, \d+ ferry crossings\.\*\*",
           f"**{f(km)} km of riding, about {f(round(asc, -2))} m of climbing, {len(st)} stages, {ferries} ferry crossings.**", r)
r = re.sub(r"\*\*Part A, Oslo to Lindesnes \([\d,]+ km, \d+ days\)\.\*\*", f"**Part A, Oslo to Lindesnes ({f(pk[0])} km, {pn[0]} days).**", r)
r = re.sub(r"\*\*Part B, Lindesnes to Trondheim \([\d,]+ km, \d+ days\)\.\*\*", f"**Part B, Lindesnes to Trondheim ({f(pk[1])} km, {pn[1]} days).**", r)
r = re.sub(r"\*\*Part C, Trondheim to Nordkapp \([\d,]+ km, \d+ days\)\.\*\*", f"**Part C, Trondheim to Nordkapp ({f(pk[2])} km, {pn[2]} days).**", r)
r = re.sub(r"The stages average \d+ km\.", f"The stages average {round(km / len(st))} km.", r)
# the same gravel figures as the app and the README show (sums of the unrounded stage figures)
r = re.sub(r"With no alternative switched on: \d+ km gravel instead of \d+ km", f"With no alternative switched on: {gunp} km gravel instead of {round(unp)} km", r)
r = r.replace("| 3 | Kragerø – Stabbestad | Local ferry, part of cycle route 1 |",
              "| 3 | Kragerø – Stabbestad, Øysang – Risør | Cycle route 1. The second is a small passenger boat, so check its timetable |")
if "(app/)" not in r:
    r = r.replace("- [kart.html](kart.html): interactive map, click a stage to zoom.",
                  "- [app/](app/): the web app. Elevation profiles, a road book for every stage with shops, water, campsites, cabins, tunnels and ferries, dates and daylight, weather, ferry departures, GPS progress and offline maps. It installs on a phone.\n- [kart.html](kart.html): the earlier interactive map, click a stage to zoom.")
open(p, 'w').write(r)

p = os.path.join(ROOT, 'README.md'); r = open(p).read()
r = re.sub(r"A 39-stage, [\d,]+ km cycling route", f"A {len(st)}-stage, {f(km)} km cycling route", r)
r = re.sub(r"[\d,]+ km of gravel instead of [\d,]+ km", f"{gunp} km of gravel instead of {round(unp)} km", r)
if "**App:**" not in r:
    r = r.replace("- **Map:** open `kart.html` (or the GitHub Pages site for this repo).",
                  "- **App:** [app/](app/), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/app/. Installs on a phone and works offline. Elevation profiles, a road book per stage (shops, water, campsites, cabins, tunnels, ferries), dates and daylight, weather with head- and tailwind, ferry departures, GPS progress, measuring, GPX and calendar export.\n- **Map:** the earlier single-file map, `kart.html`.")
if "## Rebuilding" not in r:
    r = r.rstrip() + '''

## Rebuilding

All scripts are in [tools/](tools/) and run with `python3 -I`.

1. `route.py`, `route.py variants`, `route.py gravel`: route the stage lists in `stages.py` and `variants.py` with BRouter. Results are cached.
2. `build.py`: the single-file map, the GPX files and the generated parts of RUTE.md.
3. `app_osm.py fetch` and `app_entur.py`: places, tunnels and ferry quays for the app. Cached, only needed when the track moves.
4. `app_build.py`: the app's data in `app/data/`.
5. `docs_update.py`: the totals quoted in RUTE.md and this file.
6. `app_stamp.py`: version stamp for the app's offline cache. Run it last, after any change under `app/`.
'''
open(p, 'w').write(r)

p = os.path.join(HERE, 'variants.py'); r = open(p).read()
r = re.sub(r"18 riding days instead of 14, about \d+ km more, and \d+ ferries\.", f"18 riding days instead of 14, about {int(round(ckm, -1))} km more, and {cfer} ferries.", r)
open(p, 'w').write(r)
print(f"main {f(km)} km, {f(asc)} m, gravel {round(unp)} km ({gunp} in gravel mode), {ferries} ferries; parts {pk} {pn}; coast +{ckm} km, {cfer} ferries")
