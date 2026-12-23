# Oslo – Lindesnes – Nordkapp by bike

A 39-stage, 3,594 km cycling route through Norway, with landmarks, detours and backup cabins.

- **App:** [app/](app/), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/, which is the site's front page. Installs on a phone and works offline. Elevation profiles, a road book per stage (shops, water, campsites, cabins, tunnels, ferries), dates and daylight, weather with head- and tailwind, ferry departures, GPS progress, measuring, GPX and calendar export.
- **Bike and gear:** [gear/](gear/), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/gear/. A 3D model of the bike with its parts and bags, a packing plan and a checklist. Also installs and works offline. Most weights and volumes are estimates.
- **Map:** the earlier single-file map, [kart.html](kart.html), live at https://bror1n.github.io/oslo-lindesnes-nordkapp/kart.html.
- **Plan:** [RUTE.md](RUTE.md)
- **GPX:** [oslo-lindesnes-nordkapp.gpx](oslo-lindesnes-nordkapp.gpx) and one file per stage in [stages/](stages/)
- **Gravel mode:** a switch that moves the route onto gravel roads where that makes sense, 430 km of gravel instead of 251 km. It combines with the alternatives, which each have a gravel version. GPX in [variants/gravel.gpx](variants/gravel.gpx)
- **Alternatives:** five selectable variants (the whole coast to Trondheim, Lysefjord, Nigardsbreen, Geiranger and the Atlantic Road, Havøysund), switchable on the map, GPX in [variants/](variants/)

## Using the app

Open https://bror1n.github.io/oslo-lindesnes-nordkapp/ on the phone. It takes you to the app in `app/`.

- **Install it.** In Safari on an iPhone: Share, then Add to Home Screen. In Chrome on Android: the menu, then Install app. It then opens full screen.
- **Offline.** After the first visit the route, profiles, road books and place lists work without a connection. Map tiles you have looked at are kept. Save a whole stage from the Stage tab before you ride it.
- **Needs a connection:** weather, ferry departures, and map tiles you have not seen.
- **Your notes, dates and ridden stages** are stored on the device only. Back them up from the Tools tab.
- **A link carries the route choices**, for example `app/#v=coast&g=1&s=12` for the coast alternative in gravel mode, stage 12.

## Rebuilding

All scripts are in [tools/](tools/) and run with `python3 -I`.

1. `route.py`, `route.py variants`, `route.py gravel`: route the stage lists in `stages.py` and `variants.py` with BRouter. Results are cached.
2. `build.py`: the single-file map, the GPX files and the generated parts of RUTE.md.
3. `app_osm.py fetch` and `app_entur.py`: places, tunnels and ferry quays for the app. Cached, only needed when the track moves.
4. `app_build.py`: the app's data in `app/data/`.
5. `docs_update.py`: the totals quoted in RUTE.md and this file.
6. `app_stamp.py`: version stamp for the app's offline cache. Run it last, after any change under `app/`.

## Credits

Route, places and tunnels © OpenStreetMap contributors, routed with BRouter. Map tiles © Kartverket. Weather from MET Norway. Ferry departures from Entur. Map drawn with MapLibre GL JS.
