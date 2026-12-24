# Oslo – Lindesnes – Nordkapp by bike

A 43-stage, 3,892 km cycling route along the coast of Norway, with landmarks, detours and backup cabins.

- **App:** [app/](app/), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/, which is the site's front page. Installs on a phone and works offline. Elevation profiles, a road book per stage (shops with opening hours for the day you pass, water, campsites, cabins, tunnels, ferries, long climbs and descents), dates and daylight, weather with head- and tailwind and official warnings, ferry departures fitted into the day, GPS progress with what comes next, measuring, GPX and calendar export.
- **Bike and gear:** [gear/](gear/), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/gear/. A 3D model of the bike with its parts and bags, a packing plan and a checklist. Also installs and works offline. Most weights and volumes are estimates.
- **Map:** the earlier single-file map, [kart.html](kart.html), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/kart.html.
- **Plan:** [RUTE.md](RUTE.md)
- **GPX:** [oslo-lindesnes-nordkapp.gpx](oslo-lindesnes-nordkapp.gpx) and one file per stage in [stages/](stages/)
- **Gravel mode:** a switch that moves the route onto gravel roads where that makes sense, 184 km of gravel instead of 97 km. It combines with the alternatives. GPX in [variants/gravel.gpx](variants/gravel.gpx)
- **Alternatives:** 18 optional routes, switched on in the app: Over the mountains (with three options of its own); Farsund and Lista; Lysefjord and Lysevegen; Sauda, Røldal and the Hardangerfjord; Rosendal and the Hardangerfjord; Sognefjord, Balestrand and Gaularfjellet; Vestkapp and Stadlandet; Runde, the bird island; Hjørundfjord, Geiranger and Trollstigen; The north shore of Trondheimsfjorden; Leka and the coast road by Gravvik; Vega, Herøy and Dønna; Lovund, the puffin island; Engabreen: the boat to Svartisen; Lofoten's outer side; Nyksund and Stø; Gjesvær and the bird cliffs; Havøysund. And three for when a boat does not sail: Bodø–Moskenes: the coastal ship to Stamsund; Andenes–Gryllefjord: by Harstad, from Sortland; Andenes–Gryllefjord: the coastal ship, from Andenes. GPX in [variants/](variants/)

## Using the app

Open https://bror1n.github.io/oslo-lindesnes-nordkapp/ on the phone. It takes you to the app in `app/`.

- **Install it.** In Safari on an iPhone: Share, then Add to Home Screen. In Chrome on Android: the menu, then Install app. It then opens full screen.
- **Offline.** After the first visit the route, profiles, road books and place lists work without a connection. Map tiles you have looked at are kept. Save a whole stage from the Stage tab before you ride it, or use "Get tomorrow ready" on the stage the evening before: it keeps the map, the forecast, the weather warnings and the boat times on the phone.
- **Needs a connection:** fresh weather and ferry departures (the last ones fetched stay readable), the rain radar, and map tiles you have not seen.
- **On tour** the app opens on the stage of the day, or on the rest day, with the morning's questions in a few lines. With "Find me on the route" on it shows what is left today, what comes next, and rain in the next hour and a half.
- **Before the trip** the Plan tab checks the dates against road and ferry seasons and Sundays, lists what to arrange with dates that follow the plan, and takes the flight date to show the days to spare.
- **Your notes, dates and ridden stages** are stored on the device only. Back them up from the Tools tab. A backup does not hold the saved maps: those are saved again on a new phone.
- **A link carries the route choices**, for example `app/#v=mountains,geiranger&g=1&s=12` for the mountain alternative with its Geiranger option, in gravel mode, stage 12. "Copy a link to this plan" in Tools adds the start date and the rest days. On an iPhone a tapped link opens in the browser, not in the app on the Home Screen: paste it into the Tools tab of the app instead.

## Rebuilding

All scripts are in [tools/](tools/) and run with `python3 -I`.

1. `route.py`, `route.py variants`, `route.py gravel`: route the stage lists in `stages.py` and `variants.py` with BRouter. Results are cached.
2. `build.py`: the single-file map, the GPX files and the generated parts of RUTE.md.
3. `app_osm.py fetch`, `app_osm.py extra` and `app_entur.py`: places, tunnels and ferry quays for the app (`extra` adds fuel stations, cafés and sports shops for the stretches where shops are far apart; `app_entur.py durations` the minutes on board each ferry). Cached, only needed when the track moves.
4. `app_build.py`: the app's data in `app/data/`.
5. `docs_update.py`: the totals quoted in RUTE.md and this file. (`subsea.py` holds the two tunnels under the sea, whose climb the router's height model does not have; the three scripts above all read it.)
6. `app_stamp.py`: version stamp for the app's offline cache. Run it last, after any change under `app/`.

## Testing the app

Two kinds of tests live in [tools/test/](tools/test/). Run them from the repository folder.

- **Logic, without a browser:** `jsc -m tools/test/jsc/t_hours.js` and the other files there. `jsc` is the JavaScript shell that comes with macOS (`/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc`). They cover opening hours, the search, what comes next on the road, the boats in the day (also a missed last boat and boat times kept for use without a connection), the wind in words, and placing a GPS position on the route, on a quay and on a boat.
- **The app in a browser:** `python3 -I tools/test/check.py` drives the app in headless Chromium as a phone and a desktop and checks the flows that must keep working (about 100 checks). It needs Python with Playwright and its Chromium. `tools/test/olnk.py` is the harness behind it: it serves the site, answers outside requests from a cache, can pretend that today is a day in the middle of the tour, and has a pretend GPS.

## Credits

Route, places and tunnels © OpenStreetMap contributors, routed with BRouter. Map tiles © Kartverket. Weather from MET Norway. Ferry departures from Entur. Map drawn with MapLibre GL JS.
