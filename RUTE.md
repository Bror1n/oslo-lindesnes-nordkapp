# Oslo – Lindesnes – Nordkapp by bike, summer 2027

**3,594 km of riding, about 34,600 m of climbing, 39 stages, 17 ferry crossings.**
With 4 rest days this is a 6-week trip. Start in Oslo around **6–8 July** so that Rallarvegen (stage 12) falls after about 18 July, when the snow is normally gone. That puts you at Nordkapp in mid-August.

Files in this folder:

- [app/](app/): the web app. Elevation profiles, a road book for every stage with shops, water, campsites, cabins, tunnels and ferries, dates and daylight, weather, ferry departures, GPS progress and offline maps. It installs on a phone.
- [kart.html](kart.html): the earlier interactive map, click a stage to zoom.
- [oslo-lindesnes-nordkapp.gpx](oslo-lindesnes-nordkapp.gpx): the whole route, one track per stage.
- [stages/](stages/): one GPX per stage for the bike computer.
- [variants/](variants/): one GPX per alternative route, see Alternative routes below.
- [tools/](tools/): the scripts and waypoint list that made the route (`stages.py` is the editable stage list).

The track was routed with BRouter on OpenStreetMap data, so it respects the bicycle bans that are mapped. A leg-by-leg check on 23 December 2026 found no road or tunnel where cycling is banned, on the main route, the alternatives or in gravel mode. The stage Lindesnes fyr – Flekkefjord of two alternatives was routed again the day after and checked the same way. In six short places, 17 to 200 m long, the bike has to be walked: the steps up to Lindesnes lighthouse, a path near Borgund, and pedestrian areas in Kabelvåg, Svolvær and Bergen. Distances exclude ferries. "Gravel km" counts roads tagged as unpaved.

Climbing is the router's own figure for every stage. It leaves out bumps of a few metres, so a bike computer may show somewhat more. Earlier versions of this plan counted only rises of 12 m or more and came out about 20 % lower (27,700 m in all).

## The line

**Part A, Oslo to Lindesnes (489 km, 5 days).** The Skagerrak coast on national cycle route 1 through Drammen, Tønsberg, Larvik, Kragerø, Risør, Arendal, Kristiansand and Mandal. Easy, rolling, lots of towns. A good shakedown before the mountains.

**Part B, Lindesnes to Trondheim (1,239 km, 14 days).** Inland and high. Quiet valley roads up the Mandal river to Evje, Setesdal to Hovden, the old Haukeli road over Dyrskar, Hardangerfjord, Måbødalen up to Hardangervidda, Rallarvegen to Flåm, Aurlandsfjellet, the old King's Road over Filefjell, Tindevegen, Sognefjellet (1,434 m, the highest pass in northern Europe), Lom, Dovrefjell and down to Trondheim.

**Part C, Trondheim to Nordkapp (1,866 km, 20 days).** The coast. Fv17 Kystriksveien from Steinkjer to Bodø, ferry to Lofoten, Vesterålen, Andøya, ferry to Senja, Tromsø, the two Lyngen ferries, then the E6 to Alta and the E69 to Nordkapp.

## Stages

<!-- STAGES:START -->
| # | Stage | km | Climb m | Gravel km | Ferries | Total km |
|--:|---|--:|--:|--:|--:|--:|
| 1 | Oslo – Tønsberg | 107 | 750 | 11 |  | 107 |
| 2 | Tønsberg – Kragerø | 136 | 1320 | 2 |  | 243 |
| 3 | Kragerø – Arendal | 81 | 880 |  | 2 | 325 |
| 4 | Arendal – Mandal | 125 | 1020 | 3 |  | 449 |
| 5 | Mandal – Lindesnes fyr | 40 | 490 | 4 |  | 489 |
| 6 | Lindesnes fyr – Evje | 122 | 1170 | 38 |  | 611 |
| 7 | Evje – Valle | 107 | 560 | 14 |  | 718 |
| 8 | Valle – Haukeligrend | 88 | 910 | 3 |  | 806 |
| 9 | Haukeligrend – Røldal | 57 | 750 |  |  | 863 |
| 10 | Røldal – Eidfjord | 119 | 1370 | 5 | 1 | 982 |
| 11 | Eidfjord – Haugastøl | 72 | 1620 | 8 |  | 1054 |
| 12 | Haugastøl – Flåm (Rallarvegen) | 85 | 730 | 69 |  | 1139 |
| 13 | Flåm – Lærdal (Aurlandsfjellet) | 56 | 1500 |  |  | 1195 |
| 14 | Lærdal – Tyinkrysset (Kongevegen over Filefjell) | 72 | 1130 | 6 |  | 1267 |
| 15 | Tyinkrysset – Turtagrø (Tindevegen) | 70 | 1830 |  |  | 1337 |
| 16 | Turtagrø – Lom (Sognefjellet) | 71 | 740 | 17 |  | 1408 |
| 17 | Lom – Dombås | 112 | 1370 | 26 |  | 1519 |
| 18 | Dombås – Berkåk (Dovrefjell) | 123 | 1260 | 24 |  | 1643 |
| 19 | Berkåk – Trondheim | 85 | 340 | 1 |  | 1728 |
| 20 | Trondheim – Steinkjer | 135 | 1180 | 16 |  | 1863 |
| 21 | Steinkjer – Namsos | 92 | 810 | 1 |  | 1956 |
| 22 | Namsos – Foldereid | 105 | 1200 | 1 | 1 | 2061 |
| 23 | Foldereid – Brønnøysund | 92 | 620 |  | 1 | 2153 |
| 24 | Brønnøysund – Sandnessjøen | 69 | 250 |  | 2 | 2222 |
| 25 | Sandnessjøen – Jektvik | 123 | 1160 |  | 2 | 2345 |
| 26 | Jektvik – Ørnes | 59 | 580 |  | 2 | 2404 |
| 27 | Ørnes – Bodø | 119 | 1170 |  |  | 2523 |
| 28 | Moskenes – Leknes (Lofoten) | 71 | 550 | 2 | 1 | 2594 |
| 29 | Leknes – Svolvær | 97 | 520 |  |  | 2691 |
| 30 | Svolvær – Sortland | 117 | 450 |  | 1 | 2809 |
| 31 | Sortland – Andenes | 112 | 320 |  |  | 2920 |
| 32 | Gryllefjord – Botnhamn (Senja) | 79 | 800 |  | 1 | 2999 |
| 33 | Brensholmen – Tromsø | 57 | 410 |  | 1 | 3055 |
| 34 | Tromsø – Olderdalen (Lyngen) | 71 | 470 |  | 2 | 3126 |
| 35 | Olderdalen – Burfjord | 124 | 1330 |  |  | 3250 |
| 36 | Burfjord – Alta | 95 | 700 |  |  | 3345 |
| 37 | Alta – Skaidi | 86 | 660 |  |  | 3431 |
| 38 | Skaidi – Repvåg | 71 | 410 |  |  | 3501 |
| 39 | Repvåg – Nordkapp | 93 | 1280 |  |  | 3594 |
<!-- STAGES:END -->

Suggested rest days: Lindesnes (stage 5 is a half day anyway), Flåm or Lom, Trondheim, Lofoten, Tromsø.

The stages average 92 km. Riding 110–120 km a day instead brings the trip down to about 32 riding days. The natural short stages to absorb are 5, 9, 13, 26 and 33.

<!-- VARIANTS:START -->
## Alternative routes

Five variants can replace part of the main route. Variants that cover the same stages cannot be combined. Switch them on in [kart.html](kart.html) to see the line and the new totals. Each has its own GPX in [variants/](variants/).

| Variant | Replaces stages | Distance | Climbing | Days |
|---|---|--:|--:|--:|
| The coast to Trondheim | 6–19 | +299 km | +3670 m | +4 |
| Lysefjord and the North Sea Road | 6–7 | +111 km | +3910 m | +2 |
| Nigardsbreen and Jostedalen | 14–15 | ±0 km | −1090 m | ±0 |
| Geiranger, Trollstigen and the Atlantic Road | 17–19 | +287 km | +3420 m | +3 |
| Havøysund | 38 | +178 km | +1540 m | +2 |

### The coast to Trondheim

Stays on the west coast all the way from Lindesnes to Trondheim instead of crossing the mountains: Jæren, Ryfylke, the Sunnhordland islands, Bergen, the mouths of Sognefjord and Nordfjord, Ålesund, the Atlantic Road and the Nordmøre coast.

- The longest alternative: 18 riding days instead of 14, about 300 km more, and 15 ferries. Ferry waits make the days longer than the distances suggest.
- Passengers travel free on the public road ferries in Vestland, Møre og Romsdal and Trøndelag, and only vehicles pay. Check that a bicycle counts as free on each one. The Lauvvik–Oanes ferry is privately run and sells tickets on board.
- The outer coast north of Stavanger cannot be ridden: the Byfjord and Mastrafjord tunnels are closed to bikes and the Skudeneshavn ferry stopped in 2013. The route goes through Ryfylke instead. The coast bus from Stavanger to Haugesund is the shortcut if you accept a bus.
- Kristiansund is left out because both roads into it use subsea tunnels closed to bikes.
- The road tunnel to Halsnøy is closed to bikes. The route reaches the island on the free Utbjoa–Sydnes ferry, which has about five departures a day, and leaves it on the Ranavik–Skjersholmane ferry to Stord. Plan that day around the first ferry.
- Many tunnels on Fv57, Rv5, Fv614 and Fv61 are open to bikes. Carry strong front and rear lights and a reflective vest.
- Bergen – Rutledal is 121 km. It can be cut at the Leirvåg–Sløvåg ferry.
- The west coast is the wettest part of Norway. Expect rain on more than half the days.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lindesnes fyr – Flekkefjord | 90 | 1710 | 16 |  |
| Flekkefjord – Egersund (Jøssingfjord) | 68 | 1160 |  |  |
| Egersund – Lauvvik (Jæren coast) | 93 | 700 | 12 |  |
| Lauvvik – Hjelmeland (Ryfylke) | 87 | 1070 |  | 1 |
| Hjelmeland – Ølen | 91 | 1380 |  | 1 |
| Ølen – Våge (Halsnøy, Stord, Tysnes) | 81 | 1180 | 1 | 3 |
| Våge – Bergen | 37 | 330 |  | 1 |
| Bergen – Rutledal | 121 | 1530 |  | 1 |
| Rutledal – Førde (Sognefjord mouth) | 87 | 1250 | 6 | 1 |
| Førde – Svelgen | 90 | 1540 |  |  |
| Svelgen – Åheim (Nordfjord) | 73 | 940 |  | 1 |
| Åheim – Ålesund | 105 | 1130 |  | 2 |
| Ålesund – Midsund | 66 | 700 | 3 | 1 |
| Midsund – Bud | 75 | 500 |  | 1 |
| Bud – Batnfjordsøra (Atlantic Road) | 94 | 510 |  |  |
| Batnfjordsøra – Aure | 89 | 1110 | 14 | 2 |
| Aure – Krokstadøra | 109 | 1450 |  |  |
| Krokstadøra – Trondheim | 82 | 760 | 4 |  |

**Lindesnes fyr – Flekkefjord**

- **Lyngdalsfjorden and Kvinesheia** (on the route). Fjord arms and forested ridges. The hilliest part of the south coast.
- **Lista** (detour, +45 km). Flat, windswept peninsula with long sand beaches, a lighthouse and a major bird migration site.
- **Fedafjorden** (on the route). Narrow fjord crossed high above the water before the drop to Flekkefjord.

**Flekkefjord – Egersund (Jøssingfjord)**

- **Brufjell potholes** (detour, 3 h hike from Roligheten near Åna-Sira). Giant potholes ground into a sea cliff by Ice Age waves. Chains on the last steep section.
- **Jøssingfjord and Helleren** (on the route). Sheer-walled fjord where two old houses sit under a huge rock overhang.
- **Magma Geopark coast** (on the route). Fv44 winds through bare, pale anorthosite hills, the same rock as the Moon's highlands.
- **Eigerøy lighthouse** (detour, +16 km return and a 30 min walk). Cast-iron lighthouse on the open North Sea.

**Egersund – Lauvvik (Jæren coast)**

- **Jæren beaches** (on the route). Norway's flattest coast. Sand beaches, dunes and stone walls for 60 km.
- **Orrestranda** (detour, +8 km return). The longest sand beach in Norway, 5 km of dunes.
- **Gamle Stavanger** (detour, +30 km return from Sandnes). Old town of white wooden houses above the harbour. The last city before Bergen.

**Lauvvik – Hjelmeland (Ryfylke)**

- **Høgsfjorden** (on the route). Ten-minute ferry across the mouth of Lysefjord.
- **Preikestolen** (detour, +18 km return from Jørpeland and a 4 h hike). The flat rock platform 604 m straight above Lysefjord. Needs most of a day.
- **Tysdalsvatnet** (on the route). Narrow lake under steep rock walls on the road to Årdal.
- **Ryfylke fjord country** (on the route). Orchards, fjord arms and smooth granite domes on the national tourist route.

**Hjelmeland – Ølen**

- **Jøsenfjorden** (on the route). Crossed on the Hjelmeland–Nesvik ferry, with steep fjord walls to the east.
- **Erfjord and Sandsfjorden** (on the route). Fv13 climbs between small fjords and crosses Sandsfjorden on a high bridge.
- **Sandsfossen** (detour, +10 km return). Salmon waterfall at the mouth of the Suldalslågen river, with an underwater viewing window.
- **Vindafjorden** (on the route). Fv46 follows the fjord shore through Vikedal and Sandeid.

**Ølen – Våge (Halsnøy, Stord, Tysnes)**

- **Langfoss** (detour, +95 km return from Ølen on E134). 612 m waterfall running straight into Åkrafjorden.
- **Fjelberg islands** (on the route). The free ferry from Utbjoa calls at the small islands Borgundøy and Fjelbergøy on its way to Halsnøy.
- **Halsnøy Abbey** (detour, +2 km return). Ruins of an Augustinian monastery founded in 1163, by the shore just before the Ranavik ferry.
- **Hardangerfjord mouth** (on the route). The Ranavik–Skjersholmane ferry crosses the outer end of Hardangerfjorden to Stord.
- **Tysnes** (on the route). Quiet island roads between Hardangerfjorden and Bjørnafjorden.

**Våge – Bergen**

- **Bjørnafjorden** (on the route). Open fjord crossed on the Våge–Halhjem ferry.
- **Bryggen, Bergen** (on the route). The Hanseatic wharf, UNESCO World Heritage, at the end of the stage.
- **Fløyen** (detour, funicular or a 1 h walk). View over the city, the seven mountains and the islands to the west.

**Bergen – Rutledal**

- **Nordhordland bridge** (on the route). 1.6 km bridge that partly floats on pontoons, with a cycle path.
- **Lindås heath coast** (on the route). Low heather hills and sheltered sounds, the old coastal farming landscape.
- **Fensfjorden** (on the route). Crossed on the Leirvåg–Sløvåg ferry.
- **Gulatinget** (detour, +8 km return). Site of the Viking Age assembly for western Norway, with a stone monument park by the fjord.
- **Sognefjord mouth** (on the route). Rutledal sits where Norway's longest fjord meets the sea.

**Rutledal – Førde (Sognefjord mouth)**

- **Sognefjorden crossing** (on the route). The ferry crosses the outer fjord, 205 km from its head at Skjolden.
- **Dalsfjorden** (on the route). The fjord that Ingolfur Arnarson, the first settler of Iceland, sailed from.
- **Huldefossen** (detour, +16 km return from Førde). 90 m waterfall at Mo, east of Førde.

**Førde – Svelgen**

- **Førdefjorden** (on the route). The road follows the north shore to Naustdal.
- **Florø** (detour, +36 km return from the Fv614 junction at Grov). Norway's westernmost town, facing an archipelago of islands and lighthouses.
- **Ålfotbreen mountains** (on the route). Bare, stepped sandstone mountains under Norway's westernmost glacier. One of the wettest areas in Europe.

**Svelgen – Åheim (Nordfjord)**

- **Ålfoten** (on the route). Fjord village under the glacier, on a quiet road along the south shore of Nordfjord.
- **Nordfjorden crossing** (on the route). Isane–Stårheim ferry across the outer Nordfjord.
- **Hornelen** (detour, +50 km return on Rv15 towards Måløy for the view). Europe's highest sea cliff, 860 m straight out of the fjord.
- **Vestkapp, Stad** (detour, +80 km return from Åheim). Plateau 496 m above the sea at the tip of Stad, the stormiest headland on the coast. Hoddevik surf beach is on the way.

**Åheim – Ålesund**

- **Vanylvsfjorden** (on the route). Fjord road with the Stad peninsula across the water.
- **Runde** (detour, +60 km return from Gurskøya via Fosnavåg). Bird island with more than 100,000 pairs of seabirds. Puffins come in to the cliffs in the evening until early August.
- **Sunnmøre Alps** (on the route). Seen from the Hareid–Sulesund ferry: sharp peaks rising straight from the fjords.
- **Ålesund and Aksla** (on the route). Art Nouveau town rebuilt after the fire of 1904. 418 steps lead up Aksla for the view.

**Ålesund – Midsund**

- **Haram coast** (on the route). Farmland and skerries facing the open sea north of Ålesund.
- **Midfjorden** (on the route). Brattvåg–Dryna ferry out to the Midsund islands.
- **Rørsethornet stone stairs** (detour, 3 h hike from Midsund). Sherpa-built staircase of 2,200 stone steps to a 659 m summit above the open sea.

**Midsund – Bud**

- **Otrøya** (on the route). Island road under steep mountains, with the Romsdal Alps across the fjord.
- **Varden, Molde** (detour, +30 km return from Mordalsvågen, 400 m climb). The Molde panorama: 222 snow-capped peaks across the fjord.
- **Bud and Hustadvika** (on the route). Fishing village on one of the most exposed stretches of the Norwegian coast.

**Bud – Batnfjordsøra (Atlantic Road)**

- **Hustadvika coast road** (on the route). National tourist route along low farmland and skerries facing open ocean.
- **Atlanterhavsvegen** (on the route). Eight bridges hopping between islets. Storseisundet bridge is the famous curved one. Ridden out and back.
- **Trollkyrkja** (detour, 3 h hike from Fv64). Marble caves with an underground waterfall. Bring a headlamp.

**Batnfjordsøra – Aure**

- **Bergsøysundet floating bridge** (on the route). 900 m bridge resting on pontoons, part of the island-hopping road east.
- **Halsafjorden** (on the route). Crossed on the Kanestraum–Halsa ferry, with the Trollheimen mountains inland.
- **Arasvikfjorden** (on the route). The second ferry of the day, out to the islands of Aure.

**Aure – Krokstadøra**

- **Aure coast road** (on the route). Fv680 winds along sounds and inlets with the island of Hitra on the horizon.
- **Hemnfjorden** (on the route). Kyrksæterøra sits at the head of the fjord.
- **Snillfjorden** (on the route). Forested fjord arms and very little traffic.

**Krokstadøra – Trondheim**

- **Orkdalsfjorden** (on the route). Back at Trondheimsfjorden for the last 40 km into the city.
- **Trondheimsfjorden** (on the route). The road follows the fjord shore past Børsa and Buvika.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Flekkefjord – Egersund (Jøssingfjord) | [Gården Li](https://ut.no/hytte/g%C3%A5rden-li) | No-service cabin | 3.8 |  | 36 | yes | Flekkefjord og Oplands Turistforening |
| Egersund – Lauvvik (Jæren coast) | [Nodhagen](https://ut.no/hytte/nodhagen) | No-service cabin | 1.4 |  | 10 | yes | Stavanger Turistforening |
| Egersund – Lauvvik (Jæren coast) | [Gramstad](https://ut.no/hytte/gramstad) | No-service cabin | 1.5 |  | 12 | yes |  |
| Lauvvik – Hjelmeland (Ryfylke) | [Veslebu](https://ut.no/hytte/veslebu) | No-service cabin | 2.5 | 237 | 5 | yes | Stavanger Turistforening |
| Lauvvik – Hjelmeland (Ryfylke) | [Preikestolhytta](https://preikestolenbasecamp.com/produkt/preikestolhytta/) | Staffed lodge | 2.7 | 270 | 150 | yes | Stavanger Turistforening |
| Rutledal – Førde (Sognefjord mouth) | [Massbu](https://ut.no/hytte/massbu) | No-service cabin | 3.3 | 370 | 6 | yes | Indre Sunnfjord Turlag |
| Rutledal – Førde (Sognefjord mouth) | [Nipebu](https://ut.no/hytte/nipebu) | Self-service cabin | 4.7 | 500 | 9 | yes | Indre Sunnfjord Turlag |
| Førde – Svelgen | [Grytadalsbu](https://ut.no/hytte/grytadalsbu) | No-service cabin | 0.4 | 325 | 5 | yes | Flora Turlag |
| Svelgen – Åheim (Nordfjord) | Knekkevasshytta | Cabin, type not recorded | 0.5 |  |  |  |  |
| Batnfjordsøra – Aure | [Nersetra](https://ut.no/hytte/1099/nersetra) | Self-service cabin | 3.3 | 180 | 8 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Aure | [Jutulbu](https://ut.no/hytte/jutulbu) | Self-service cabin | 3.6 | 400 | 19 | yes | Kristiansund og Nordmøre Turistforening |
| Aure – Krokstadøra | [Rovangen](https://ut.no/hytte/10565/rovangen) | Self-service cabin | 3.0 | 447 | 14 | yes | Kristiansund og Nordmøre Turistforening |

### Lysefjord and the North Sea Road

West from Lindesnes along the North Sea coast and Jæren, the boat up Lysefjord, then Lysevegen and Suleskarvegen over to Setesdal.

- Two boats sail from Lauvvik to Lysebotn: the one in the public timetable, and a tourist ferry in summer that takes about 2.5 hours. Check which takes bikes on your day, and book. Sleep in Lysebotn.
- The first day is the hardest on the south coast: 90 km and 1,700 m of climbing.
- Lysevegen and Suleskarvegen are closed in winter and normally open in late May.
- Kjerag and Preikestolen each need most of a day on foot, so allow rest days for them.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lindesnes fyr – Flekkefjord | 90 | 1710 | 16 |  |
| Flekkefjord – Egersund (Jøssingfjord) | 68 | 1160 |  |  |
| Egersund – Lauvvik (Jæren) | 93 | 700 | 12 |  |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | 89 | 2070 |  | 1 |

**Lindesnes fyr – Flekkefjord**

- **Lyngdalsfjorden and Kvinesheia** (on the route). Fjord arms and forested ridges. The hilliest part of the south coast.
- **Lista** (detour, +45 km). Flat, windswept peninsula with long sand beaches, a lighthouse and a major bird migration site.
- **Fedafjorden** (on the route). Narrow fjord crossed high above the water before the drop to Flekkefjord.

**Flekkefjord – Egersund (Jøssingfjord)**

- **Brufjell potholes** (detour, 3 h hike from Roligheten near Åna-Sira). Giant potholes ground into a sea cliff by Ice Age waves. Chains on the last steep section.
- **Jøssingfjord and Helleren** (on the route). Sheer-walled fjord where two old houses sit under a huge rock overhang.
- **Magma Geopark coast** (on the route). Fv44 winds through bare, pale anorthosite hills, the same rock as the Moon's highlands.
- **Eigerøy lighthouse** (detour, +16 km return and a 30 min walk). Cast-iron lighthouse on the open North Sea.

**Egersund – Lauvvik (Jæren)**

- **Jæren beaches** (on the route). Norway's flattest coast. Sand beaches, dunes and stone walls for 60 km.
- **Orrestranda** (detour, +8 km return). The longest sand beach in Norway, 5 km of dunes.
- **Preikestolen** (detour, ferry Lauvvik–Oanes, +44 km return and a 4 h hike). The flat rock platform 604 m straight above Lysefjord. Needs an extra day.
- **Lysefjord by ferry** (on the route). The boat from Lauvvik runs the whole 42 km fjord between 1,000 m walls, under Preikestolen and Kjerag.
- **Flørli 4444** (detour, ferry stop, 4–5 h). The world's longest wooden staircase, 4,444 steps up beside an old power station pipeline.

**Lysebotn – Valle (Lysevegen, Suleskarvegen)**

- **Lysevegen** (on the route). 27 hairpins and a spiral tunnel, 900 m up from the fjord. Opens when the snow is cleared, normally late May.
- **Kjeragbolten** (detour, 5–6 h hike from Øygardstøl at the top of the hairpins). The boulder wedged in a crack 984 m above the fjord.
- **Suleskarvegen** (on the route). Southern Norway's highest road crossing, 1,050 m, over bare rock and lakes to Setesdal.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Flekkefjord – Egersund (Jøssingfjord) | [Gården Li](https://ut.no/hytte/g%C3%A5rden-li) | No-service cabin | 3.8 |  | 36 | yes | Flekkefjord og Oplands Turistforening |
| Egersund – Lauvvik (Jæren) | [Nodhagen](https://ut.no/hytte/nodhagen) | No-service cabin | 1.4 |  | 10 | yes | Stavanger Turistforening |
| Egersund – Lauvvik (Jæren) | [Gramstad](https://ut.no/hytte/gramstad) | No-service cabin | 1.5 |  | 12 | yes |  |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Øyuvsbu](https://ut.no/hytte/oeyuvsbu) | Self-service cabin | 0.8 |  | 40 | yes | DNT Sør |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Børsteinen](https://ut.no/hytte/boersteinen) | No-service cabin | 0.8 | 870 | 12 |  | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Ådneram turisthytte](https://ut.no/hytte/aadneram-turisthytte) | No-service cabin | 0.8 | 580 | 56 | yes | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Håheller](https://ut.no/hytte/haaheller) | No-service cabin | 1.2 |  | 9 | yes | DNT Sør |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |

### Nigardsbreen and Jostedalen

Bus from Lærdal to Sogndal instead of Filefjell and Tindevegen, then up Jostedalen to the glacier and back to Sognefjellsvegen.

- This breaks the unbroken riding line: the bus from Lærdal to Sogndal goes through tunnels that are closed to bikes. Check that the bus takes bikes.
- You lose the Filefjell King's Road and Tindevegen.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Sogndal – Nigardsbreen (bus from Lærdal) | 66 | 760 | 5 | 1 |
| Nigardsbreen – Turtagrø | 76 | 1110 | 3 |  |

**Sogndal – Nigardsbreen (bus from Lærdal)**

- **Urnes stave church** (detour, ferry Solvorn–Ornes, +10 km return). Norway's oldest stave church, UNESCO World Heritage, above Lustrafjorden.
- **Lustrafjorden** (on the route). The green, glacier-fed innermost arm of Sognefjorden.
- **Jostedalen** (on the route). Narrow valley beside a milky glacier river, with side glaciers showing above.
- **Nigardsbreen** (on the route). An arm of Jostedalsbreen, mainland Europe's largest glacier. A short boat trip and walk reach the ice front. Guided walks go onto the blue ice.

**Nigardsbreen – Turtagrø**

- **Feigumfossen** (on the route). 218 m waterfall seen across Lustrafjorden from the road.
- **Skjolden** (on the route). The innermost point of Sognefjorden, 205 km from the sea.
- **Climb to Turtagrø** (on the route). 900 m up in 11 km, with the Hurrungane peaks opening ahead.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Sogndal – Nigardsbreen (bus from Lærdal) | [Vigdalstøl](https://ut.no/hytte/vigdalstoel) | Self-service cabin | 3.9 | 770 | 10 | yes | DNT Oslo og Omegn |
| Sogndal – Nigardsbreen (bus from Lærdal) | [Navarsete](https://ut.no/hytte/navarsete) | Self-service cabin | 4.0 | 620 | 9 | yes | DNT Oslo og Omegn |
| Sogndal – Nigardsbreen (bus from Lærdal) | [Fivla](https://ut.no/hytte/fivla) | No-service cabin | 4.4 | 972 | 24 | yes | Luster Turlag |
| Nigardsbreen – Turtagrø | [Fuglesteg](https://ut.no/hytte/fuglesteg) | No-service cabin | 0.8 | 630 | 31 | yes | Luster Turlag |

### Geiranger, Trollstigen and the Atlantic Road

West from Lom to Geirangerfjord, over Ørnevegen and Trollstigen to Åndalsnes, out to the Atlantic Road, then the Nordmøre fjords and Surnadal to Trondheim.

- You lose Dovrefjell, the musk oxen and Rondane.
- Between Pollfoss and Grotli the route uses the old gravel road beside Rv15. Not verified on the ground.
- The direct road from Åndalsnes to Molde has a subsea tunnel closed to bikes, so the route goes along the south shore to the Vestnes–Molde ferry.
- The Atlantic Road is ridden out to Kårvåg and back, because the tunnel onward to Kristiansund is closed to bikes.
- Trollstigen and the Geiranger road are closed in winter and normally open in late May or June.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lom – Geiranger | 106 | 1160 | 23 |  |
| Geiranger – Åndalsnes (Trollstigen) | 85 | 1660 | 1 | 1 |
| Åndalsnes – Bud | 105 | 980 | 3 | 1 |
| Bud – Batnfjordsøra (Atlantic Road) | 94 | 510 |  |  |
| Batnfjordsøra – Rindal | 117 | 1310 | 14 | 1 |
| Rindal – Trondheim | 100 | 770 | 12 |  |

**Lom – Geiranger**

- **Ottadalen and Pollfoss** (on the route). Dry pine valley, one of the least rainy places in Norway, with rapids at Pollfoss.
- **Grotli and Breiddalsvatnet** (on the route). Bare highland at 900 m. Snow lies by the lake well into July.
- **Gamle Strynefjellsvegen** (detour, 27 km of gravel one way from Grotli). Hand-built mountain road from 1894 with stone guard posts, past summer ski slopes.
- **Dalsnibba** (detour, +10 km return, 450 m climb, toll road). Viewpoint at 1,476 m straight down on Geirangerfjorden.
- **Flydalsjuvet** (on the route). The classic postcard ledge above Geiranger, on the descent.

**Geiranger – Åndalsnes (Trollstigen)**

- **Geirangerfjorden by boat** (detour, sightseeing boat, 1.5 h). UNESCO World Heritage fjord. The boat passes the Seven Sisters and Suitor waterfalls.
- **Ørnesvingen** (on the route). Top of the eleven Eagle Road hairpins, with the widest view of the fjord.
- **Gudbrandsjuvet** (on the route). Walkways over a 25 m deep slot gorge in Valldalen.
- **Trollstigen** (on the route). Eleven hairpins at 9 % past Stigfossen waterfall, under the peaks Kongen, Dronninga and Bispen. You ride it downhill.
- **Trollveggen** (detour, +20 km return from Åndalsnes). Europe's tallest vertical rock face, 1,000 m of the 1,700 m wall is sheer.
- **Rampestreken** (detour, 2–3 h hike from Åndalsnes). Steel ramp at 537 m above the town and Romsdalsfjorden.

**Åndalsnes – Bud**

- **Romsdalsfjorden** (on the route). The south shore of the fjord, then the Vestnes–Molde ferry with the Romsdal Alps behind.
- **Varden, Molde** (detour, +8 km return, 400 m climb). The Molde panorama: 222 snow-capped peaks across the fjord.
- **Bud and Hustadvika** (on the route). Fishing village on one of the most exposed stretches of the Norwegian coast.

**Bud – Batnfjordsøra (Atlantic Road)**

- **Hustadvika coast road** (on the route). National tourist route along low farmland and skerries facing open ocean.
- **Atlanterhavsvegen** (on the route). Eight bridges hopping between islets. Storseisundet bridge is the famous curved one. Ridden out and back.
- **Trollkyrkja** (detour, 3 h hike from Fv64). Marble caves with an underground waterfall. Bring a headlamp.

**Batnfjordsøra – Rindal**

- **Bergsøysundet floating bridge** (on the route). 900 m bridge resting on pontoons, part of the island-hopping road east.
- **Halsafjorden** (on the route). Crossed on the Kanestraum–Halsa ferry, with the Trollheimen mountains inland.
- **Surnadalen** (on the route). Broad farming valley along the salmon river Surna, under the Trollheimen range.

**Rindal – Trondheim**

- **Orkla valley** (on the route). Forest and farmland down to the fjord at Orkanger.
- **Orkdalsfjorden** (on the route). Back at Trondheimsfjorden for the last 40 km into the city.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Åndalsnes – Bud | [Skorgedalsbu](https://ut.no/hytte/skorgedalsbu) | Self-service cabin | 4.0 |  | 15 |  | Molde og Romsdals Turistforening |
| Åndalsnes – Bud | [Feskarbu](https://ut.no/hytte/feskarbu) | No-service cabin | 4.6 | 275 | 4 | yes | Molde og Romsdals Turistforening |
| Batnfjordsøra – Rindal | [Sætersetra](https://ut.no/hytte/10800/stersetra) | Self-service cabin | 1.7 | 320 | 4 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Hermannhytta](https://ut.no/hytte/10819/hermannhytta) | Self-service cabin | 2.1 | 420 | 12 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Jutulbu](https://ut.no/hytte/jutulbu) | Self-service cabin | 2.3 | 400 | 19 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Tverrlihytta](https://ut.no/hytte/tverrlihytta) | Self-service cabin | 4.5 | 560 | 12 | yes | Kristiansund og Nordmøre Turistforening |

### Havøysund

Out and back from Olderfjord on the national tourist route to the fishing village of Havøysund.

- An out-and-back: the same 89 km road both ways, very exposed to wind.
- Havøysund has a shop and rooms. There is almost nothing in between.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Skaidi – Havøysund | 112 | 970 |  |  |
| Havøysund – Olderfjord | 89 | 770 |  |  |
| Olderfjord – Repvåg | 48 | 210 |  |  |

**Skaidi – Havøysund**

- **Havøysund tourist route** (on the route). Bare rock, sea and sky. Shattered slate cliffs and almost no traffic.
- **Selvika** (on the route). Concrete ramp winding down to a beach, one of the tourist route's art stops.
- **Arctic View** (detour, +8 km return, 250 m climb). Hilltop above Havøysund with a view over the Barents Sea and the islands.

**Havøysund – Olderfjord**

- **The same coast southbound** (on the route). The road back, with Porsangerfjorden opening ahead.

**Olderfjord – Repvåg**

- **Porsangerfjorden** (on the route). The road hugs the shore under layered slate cliffs. Reindeer on the beach are common.

## Gravel mode

A switch on the map that moves the route onto gravel roads wherever that makes sense. It also applies to any alternative route that is switched on.

With no alternative switched on: 430 km gravel instead of 251 km, +12 km, +1260 m climbing, +1 day. GPX in [variants/gravel.gpx](variants/gravel.gpx).

- A stretch is moved onto gravel only where that adds at least 3 km of gravel for at most 15 % more distance, and never onto hiking paths or extra boats. Elsewhere the route is unchanged.
- Between Tyin and Dombås gravel mode leaves the main route for four days on mountain gravel roads: Slettefjellvegen, Jotunheimvegen, Murudalen and Slådalsvegen. You lose Tindevegen, Sognefjellet and Lom. With the Nigardsbreen or Geiranger alternative switched on these four days are not used, because those alternatives need Sognefjellet or Lom.
- Gravel mode works together with the alternative routes. Each of them has its own gravel version.
- Jotunheimvegen, Slettefjellvegen and Slådalsvegen are summer toll roads and normally open in late June. Check before leaving.
- Gravel days are slower. Count on 15 to 25 % less distance per hour than on asphalt.
- Surfaces come from OpenStreetMap tags and are not checked on the ground. Forest roads can be rough or gated.

Main route stages that change in gravel mode:

| Stage | km | Climb m | Gravel km | Without gravel mode |
|---|--:|--:|--:|--:|
| 3. Kragerø – Arendal | 83 | 980 | 3 | 81 km, 0 km gravel |
| 4. Arendal – Mandal | 123 | 1180 | 10 | 125 km, 3 km gravel |
| 9. Haukeligrend – Røldal | 57 | 830 | 4 | 57 km, 0 km gravel |
| Tyinkrysset – Beitostølen (Slettefjell) | 55 | 1240 | 29 | new, replaces stages 15–17 |
| Beitostølen – Skåbu (Jotunheimvegen) | 76 | 970 | 53 | new, replaces stages 15–17 |
| Skåbu – Vågåmo (Murudalen) | 69 | 870 | 44 | new, replaces stages 15–17 |
| Vågåmo – Dombås (Slådalsvegen) | 48 | 1100 | 28 | new, replaces stages 15–17 |
| 18. Dombås – Berkåk (Dovrefjell) | 128 | 1420 | 27 | 123 km, 24 km gravel |
| 21. Steinkjer – Namsos | 98 | 1200 | 29 | 92 km, 1 km gravel |
| 22. Namsos – Foldereid | 105 | 1250 | 5 | 105 km, 1 km gravel |
| 23. Foldereid – Brønnøysund | 96 | 670 | 6 | 92 km, 0 km gravel |
| 31. Sortland – Andenes | 114 | 350 | 11 | 112 km, 0 km gravel |

**Tyinkrysset – Beitostølen (Slettefjell)**

- **Vangsmjøse** (on the route). Long lake under the Grindane peaks on the way down Valdres.
- **Slettefjell** (on the route). Gravel toll road over open mountain at about 1,300 m, with the whole Jotunheimen skyline to the north.
- **Bitihorn** (detour, 3 h hike from Fv51 north of Beitostølen). 1,607 m summit standing alone above the lake Bygdin.

**Beitostølen – Skåbu (Jotunheimvegen)**

- **Bygdin** (on the route). Mountain lake 25 km long at 1,060 m, running straight into Jotunheimen.
- **Jotunheimvegen** (on the route). 45 km gravel toll road at 1,000 to 1,150 m along the lakes Vinstre and Kaldfjorden, between Jotunheimen and the Gudbrandsdalen hills.
- **Skåbu** (on the route). One of Norway's highest villages, at about 850 m.

**Skåbu – Vågåmo (Murudalen)**

- **Murudalen** (on the route). Quiet gravel valley road through pine forest and summer farms.
- **Ridderspranget** (detour, +8 km return). Narrow gorge where the river Sjoa is squeezed between rock walls.
- **Besseggen and Gjende** (detour, +66 km return from Randsverk, then a full day on foot). Norway's most walked ridge, between the green lake Gjende and the blue Bessvatnet.
- **Lemonsjøen** (on the route). Lake at 860 m with the Jotunheimen peaks behind.

**Vågåmo – Dombås (Slådalsvegen)**

- **Slådalsvegen** (on the route). Gravel toll road over the mountain at about 1,250 m. Jotunheimen behind, Dovrefjell and Rondane ahead.
- **Lesja** (on the route). Wide farming valley at 600 m, on the watershed between east and west.

Backup cabins on the new stages:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Tyinkrysset – Beitostølen (Slettefjell) | [Tyinkrysset fjellstue](https://ut.no/hytte/tyinkrysset-fjellstue) | Staffed lodge | 0.1 | 874 | 45 |  |  |
| Tyinkrysset – Beitostølen (Slettefjell) | [Filefjellstuene](https://www.filefjellstuene.no/) | Staffed lodge | 0.8 | 940 | 140 |  |  |
| Beitostølen – Skåbu (Jotunheimvegen) | [Bygdin Høyfjellshotell](https://ut.no/hytte/bygdin-hoeyfjellhotell) | Staffed lodge | 0.1 | 1065 | 80 |  |  |
| Beitostølen – Skåbu (Jotunheimvegen) | [Haugseter fjellstue](https://ut.no/hytte/haugseter-fjellstue-a-s) | Staffed lodge | 0.1 | 1044 | 60 |  |  |
| Beitostølen – Skåbu (Jotunheimvegen) | [Oskampen](https://ut.no/hytte/oskampen) | Self-service cabin | 1.9 | 1175 | 12 | yes | DNT Oslo og Omegn |

Alternative routes in gravel mode:

| Variant | Gravel km | Gravel km in gravel mode | Distance change | Stages rerouted | GPX |
|---|--:|--:|--:|--:|---|
| The coast to Trondheim | 56 | 84 | +10 km | 4 | [variants/coast-gravel.gpx](variants/coast-gravel.gpx) |
| Lysefjord and the North Sea Road | 28 | 44 | +3 km | 3 | [variants/lysefjord-gravel.gpx](variants/lysefjord-gravel.gpx) |
| Nigardsbreen and Jostedalen | 8 | 12 | +1 km | 1 | [variants/nigardsbreen-gravel.gpx](variants/nigardsbreen-gravel.gpx) |
| Geiranger, Trollstigen and the Atlantic Road | 53 | 75 | +1 km | 2 | [variants/geiranger-gravel.gpx](variants/geiranger-gravel.gpx) |
| Havøysund | 0 | 0 | ±0 km | 0 | same track |

<!-- VARIANTS:END -->

<!-- LANDMARKS:START -->
## Landmarks and detours by stage

**On the route** needs no extra riding. **Detour** leaves the track, with the added distance or time in brackets. All of them are marked on [kart.html](kart.html).

### 1. Oslo – Tønsberg

- **Oslofjorden and Holmestrand cliffs** (on the route). The route follows the west side of the Oslofjord. Holmestrand sits under a 70 m basalt cliff.
- **Verdens Ende, Færder national park** (detour, +60 km return from Tønsberg). Smooth rock slabs and skerries at the southern tip of Tjøme, facing open Skagerrak.

### 2. Tønsberg – Kragerø

- **Mølen** (detour, +8 km return from Helgeroa). Norway's largest rolling-stone beach, part of the Ice Age end moraine and a UNESCO Geopark site.
- **Jomfruland national park** (detour, boat from Kragerø, half day). Long, flat moraine island with a pebble beach, oak forest and twin lighthouses.

### 3. Kragerø – Arendal

- **Risør skerries** (on the route). White wooden town on the open coast, surrounded by polished rock islets.
- **Lyngør** (detour, +25 km return and a short boat). Car-free island village in the outer skerries near Tvedestrand.
- **Raet national park, Hove** (detour, +25 km return from Arendal). Rolling-stone beaches and pine forest on the end moraine at Tromøy.

### 4. Arendal – Mandal

- **Blindleia** (on the route). Sheltered channel between hundreds of skerries, seen from the coast road between Lillesand and Kristiansand.
- **Sjøsanden, Mandal** (on the route). 800 m sand beach backed by pine forest, at the end of the stage.

### 5. Mandal – Lindesnes fyr

- **Lindesnes fyr** (on the route). Norway's southernmost mainland point and oldest lighthouse site. The real start of Norway end to end.
- **Spangereid canal** (on the route). Short canal across the isthmus, first dug in Viking times.

### 6. Lindesnes fyr – Evje

- **Mandalselva** (on the route). Quiet gravel roads follow the salmon river through forest and small farms all morning.
- **Syrtveitsfossen** (detour, +10 km return from Evje). Wide rapids on the Otra, a classic spot for rafting and kayaking.

### 7. Evje – Valle

- **Byglandsfjorden** (on the route). 35 km long lake that the road hugs most of the day.
- **Reiårsfossen** (on the route). A 300 m waterfall dropping beside the road at Ose.
- **Setesdal granite walls at Valle** (on the route). Huge smooth granite slabs rise straight from the valley floor.

### 8. Valle – Haukeligrend

- **Hartevatn, Hovden** (on the route). Mountain lake at 760 m where the forest gives way to open highland.
- **Byklestigen** (detour, 30 min walk). Old path cut into the cliff above the Otra, the only way up the valley before 1870.

### 9. Haukeligrend – Røldal

- **Haukelifjell and Ståvatn** (on the route). Bare high plateau with lakes at 1,000 m.
- **Dyrskar pass, 1,148 m** (on the route). The old road over the top instead of the tunnel. Snowbanks often last into July.

### 10. Røldal – Eidfjord

- **Låtefossen** (on the route). Twin 165 m waterfall that crosses under the road bridge.
- **Buerbreen** (detour, +14 km return from Odda and a 3 h hike). An arm of the Folgefonna glacier at the head of a green valley.
- **Trolltunga** (detour, +16 km return from Tyssedal and a full-day hike). The rock ledge 700 m above Ringedalsvatnet. Needs a whole extra day.
- **Sørfjorden orchards** (on the route). The quiet west side of the fjord through fruit farms under Folgefonna.
- **Husedalen waterfalls** (detour, 3–5 h hike from Kinsarvik). Four big waterfalls in a row up one valley.

### 11. Eidfjord – Haugastøl

- **Måbødalen** (on the route). The old road climbs the canyon as a car-free path with tunnels and hairpins.
- **Vøringsfossen** (on the route). 182 m waterfall with a step bridge across the gorge. One of Norway's most famous.
- **Hardangervidda** (on the route). Northern Europe's largest mountain plateau, home of wild reindeer. The road tops out at 1,250 m.
- **Kjeåsen** (detour, +20 km return from Eidfjord, 600 m climb). Mountain farm perched on a ledge above Simadalsfjorden.

### 12. Haugastøl – Flåm (Rallarvegen)

- **Finse and Hardangerjøkulen** (on the route). Highest point on the Bergen railway, under the Hardangerjøkulen ice cap.
- **Blåisen glacier tongue** (detour, 3–4 h hike from Finse). Walk to the blue ice at the edge of Hardangerjøkulen.
- **Fagernut, 1,343 m** (on the route). The high point of Rallarvegen. Snowfields and meltwater lakes.
- **Kjosfossen** (on the route). Powerful waterfall next to the Flåm railway, just below Myrdal.
- **Flåmsdalen and Rjoandefossen** (on the route). 21 hairpins down from Myrdal, then a narrow valley with waterfalls to the fjord.

### 13. Flåm – Lærdal (Aurlandsfjellet)

- **Nærøyfjorden** (detour, fjord boat Flåm–Gudvangen, half day). UNESCO World Heritage fjord, 250 m wide with 1,400 m walls.
- **Stegastein** (on the route). Viewing platform 650 m straight above Aurlandsfjorden.
- **Aurlandsfjellet, 1,306 m** (on the route). The Snow Road. Bare rock, lakes and snowbanks across the top.

### 14. Lærdal – Tyinkrysset (Kongevegen over Filefjell)

- **Lærdalselvi** (on the route). Famous salmon river along the valley floor.
- **Vindhellavegen and Borgund stave church** (on the route). Stone-built hairpins of the old King's Road, beside the best-preserved stave church in Norway.
- **Filefjell** (on the route). The historic mountain crossing between east and west, on the old road away from the E16.

### 15. Tyinkrysset – Turtagrø (Tindevegen)

- **Tyin** (on the route). Large lake at 1,080 m with the Jotunheimen peaks behind.
- **Vettisfossen** (detour, +24 km return from Øvre Årdal and a 2 h hike). 275 m free fall, the highest unregulated waterfall in northern Europe, in Utladalen.
- **Hurrungane from Tindevegen** (on the route). The toll road climbs to 1,315 m under the sharpest peaks in Norway.
- **Turtagrø** (on the route). Cradle of Norwegian mountaineering, facing Store Skagastølstind.

### 16. Turtagrø – Lom (Sognefjellet)

- **Sognefjellet, 1,434 m** (on the route). Highest mountain pass in northern Europe, with glaciers on both sides of the road.
- **Juvasshytta and Galdhøpiggen** (detour, +30 km return, 1,300 m climb). Northern Europe's highest road at 1,841 m, below Norway's highest peak. A guided glacier walk reaches the summit.
- **Bøverdalen** (on the route). Long descent through a deep green valley to Lom.

### 17. Lom – Dombås

- **Vågåvatnet** (on the route). Turquoise lake coloured by glacier meltwater from Jotunheimen.
- **Rondane national park, Mysusæter** (detour, +26 km return from Otta, 650 m climb). Norway's first national park. Rounded peaks over 2,000 m above lichen-covered plateau.
- **Kvitskriuprestene** (detour, +10 km return from Otta and a short hike). Six metre high earth pillars capped by stones.

### 18. Dombås – Berkåk (Dovrefjell)

- **Dovrefjell** (on the route). Open mountain plateau and Norway's musk ox country. Keep 200 m distance to the animals.
- **Viewpoint Snøhetta** (detour, +6 km return from Hjerkinn and a 1.5 km walk). Award-winning pavilion facing Snøhetta, 2,286 m.
- **Drivdalen** (on the route). Narrow valley down from Kongsvoll, known for its alpine flowers.
- **Magalaupet** (detour, short walk from the E6). The Driva river squeezed through a 100 m long rock slot.

### 19. Berkåk – Trondheim

- **Gauldalen** (on the route). Easy day down one of Norway's best salmon rivers, the Gaula.
- **Bymarka** (detour, on the edge of Trondheim). Forest and lakes above the city, with a view over the fjord.

### 20. Trondheim – Steinkjer

- **Trondheimsfjorden** (on the route). Farmland and fjord views all day on the old roads beside the E6.
- **Tautra** (detour, +45 km return over Frosta). Bird reserve island reached by a causeway, with monastery ruins.

### 21. Steinkjer – Namsos

- **Beitstadfjorden** (on the route). The innermost arm of Trondheimsfjorden, then forest over to Namdalen.
- **Namsen** (on the route). The 'Queen of Rivers' for salmon meets the sea at Namsos.

### 22. Namsos – Foldereid

- **Salsvatnet** (on the route). Lake only 16 m above sea level and 464 m deep, among the deepest in Europe.
- **Foldafjorden** (on the route). The first Fv17 ferry crosses this long fjord.

### 23. Foldereid – Brønnøysund

- **Bindalsfjorden and the Helgeland coast** (on the route). From here the route runs between the sea and steep granite mountains.
- **Torghatten** (detour, +30 km return from Brønnøysund and a 30 min walk). The mountain with a 160 m long hole straight through it.

### 24. Brønnøysund – Sandnessjøen

- **Vega archipelago** (detour, ferry from Horn, add a day). UNESCO World Heritage islands with eider duck houses and long flat cycling roads.
- **De syv søstre** (on the route). Seven peaks in a row, about 1,000 m high, above Sandnessjøen.

### 25. Sandnessjøen – Jektvik

- **Helgelandsbrua and Sjona** (on the route). Kilometre-long bridge, then a road that winds around the Sjona fjord.
- **Lovund** (detour, express boat from Stokkvågen, add a day). Island with one of Norway's best-known puffin colonies.
- **Arctic Circle** (on the route). Crossed on the Kilboghamn–Jektvik ferry. A globe on the shore marks the line.

### 26. Jektvik – Ørnes

- **Svartisen from Holandsfjorden** (on the route). The road runs along the fjord facing Norway's second largest glacier.
- **Engabreen** (detour, boat across the fjord and 6 km return by bike, half day). Glacier tongue that comes down almost to sea level, the lowest in mainland Europe.

### 27. Ørnes – Bodø

- **Sandhornøya beaches** (on the route). White sand and green water along Fv17 south of Bodø.
- **Saltstraumen** (on the route). The world's strongest tidal current, with whirlpools up to 10 m across. Best at mid-tide.

### 28. Moskenes – Leknes (Lofoten)

- **Å and Reine** (on the route). The classic Lofoten picture. Red fishing cabins under vertical granite peaks.
- **Reinebringen** (detour, 2 h return on stone steps). 448 m viewpoint over Reinefjorden.
- **Kvalvika** (detour, +10 km return via Fredvang and a 2 h hike). Remote sand beach between cliffs on the outer coast.
- **Ramberg beach** (on the route). Wide white beach right beside the E10.
- **Nusfjord** (detour, +12 km return). Preserved fishing village in a narrow rock inlet.

### 29. Leknes – Svolvær

- **Haukland and Uttakleiv** (detour, +20 km return from Leknes). Two of Norway's finest beaches. Uttakleiv faces the midnight sun.
- **Gimsøy** (on the route). Flat island with open sea views and marshland.
- **Henningsvær** (on the route). Fishing village spread over small islands under Vågakallen.
- **Trollfjorden** (detour, boat from Svolvær, 3 h). Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.

### 30. Svolvær – Sortland

- **Austnesfjorden** (on the route). Viewpoint over the fjord and the Sildpollnes chapel.
- **Laukvik and the outer coast** (on the route). The quiet north side of Austvågøya, open to the midnight sun.
- **Møysalen from Hadseløya** (on the route). View across to the 1,262 m peak, the highest in Vesterålen.

### 31. Sortland – Andenes

- **Andøya west coast** (on the route). National tourist route between peat bogs, white beaches and jagged peaks.
- **Måtind** (detour, 3 h hike from the road). 408 m summit with a view straight down on Høyvika beach.
- **Bleik beach and Bleiksøya** (on the route). 2 km sand beach and a cone-shaped puffin island. Boat trips run in summer.
- **Whale safari, Andenes** (detour, boat, 3–4 h). The deep-sea canyon lies close to shore here, so sperm whales are seen all summer.

### 32. Gryllefjord – Botnhamn (Senja)

- **Bergsbotn** (on the route). 44 m viewing platform over Bergsfjorden.
- **Tungeneset** (on the route). Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'.
- **Ersfjordstranda** (on the route). White beach at the head of a steep-sided fjord.
- **Segla** (detour, +24 km return to Fjordgård and a 3 h hike). The 639 m sail-shaped peak that drops vertically into Mefjorden.
- **Mefjordvær and Husøy** (detour, +10 km and +20 km return). Dead-end fishing villages on the outer coast. Husøy fills a whole small island.

### 33. Brensholmen – Tromsø

- **Sommarøy** (detour, +10 km return from Brensholmen). White coral-sand beaches and turquoise water.
- **Kvaløya** (on the route). Fjord road past small farms under 1,000 m peaks.
- **Fjellheisen, Tromsø** (detour, cable car or 1 h on the Sherpa steps). 421 m view over Tromsø and the surrounding islands.

### 34. Tromsø – Olderdalen (Lyngen)

- **Lyngen Alps** (on the route). Glaciated peaks up to 1,834 m rise straight from the fjord between the two ferries.
- **Blåisvatnet** (detour, +8 km return and a 2 h hike). Milky-blue glacier lake under the Lenangstindane peaks.
- **Lyngenfjorden** (on the route). Crossed on the Lyngseidet–Olderdalen ferry with the whole range behind you.

### 35. Olderdalen – Burfjord

- **Reisa national park** (detour, river boat from Storslett, add a day). Canyon valley with the 269 m Mollisfossen waterfall.
- **Kvænangsfjellet and Gildetun** (on the route). The old road over the 402 m pass, with a view to the Øksfjordjøkelen glacier.
- **Sørstraumen** (on the route). Strong tidal stream under the bridge. Good fishing from the shore.

### 36. Burfjord – Alta

- **Langfjorden** (on the route). The road follows the whole 30 km fjord in and out.
- **Alta rock carvings** (on the route). UNESCO World Heritage. Thousands of carvings up to 7,000 years old, on the shore at Hjemmeluft.
- **Alta canyon, Sautso** (detour, +60 km return on gravel and a 2 h hike). Northern Europe's largest canyon, up to 400 m deep.

### 37. Alta – Skaidi

- **Sennalandet** (on the route). Treeless tundra plateau at 385 m with reindeer herds all summer. Exposed to wind.
- **Repparfjordelva** (on the route). Salmon river that the road follows down to Skaidi.

### 38. Skaidi – Repvåg

- **Porsangerfjorden** (on the route). The road hugs the shore under layered slate cliffs. Reindeer on the beach are common.
- **Trollholmsund** (detour, +50 km return south from Olderfjord). White dolomite pillars on the shore, said to be trolls turned to stone.

### 39. Repvåg – Nordkapp

- **Nordkapp plateau** (on the route). The 307 m cliff at 71°10'N and the end of the road.
- **Knivskjellodden** (detour, 18 km return hike, 5–6 h). The true northernmost point of the island, 1.5 km further north than Nordkapp.
- **Kirkeporten, Skarsvåg** (detour, +6 km return and a 30 min walk). Rock arch that frames the Nordkapp horn.
- **Gjesværstappan** (detour, +42 km return to Gjesvær and a boat trip). Bird cliffs with hundreds of thousands of puffins, gannets and sea eagles.

## DNT cabins as backup

You are camping, so these are for bad weather, a mechanical or a rest. Cabins come from OpenStreetMap entries tagged as DNT or run by a local turistforening or turlag, within 5 km of the track in a straight line. The distance is not the walking distance. Anything more than about 1 km off the track is usually reached on foot.

- **Staffed lodge**: beds and meals in season, book ahead in July.
- **Self-service cabin**: beds, gas and a food store. Locked with the standard DNT key.
- **No-service cabin**: beds and a stove, bring your own food. Usually locked with the DNT key.

Get the DNT key before you leave. It needs a membership and a deposit, from a DNT office. Check each cabin on ut.no before relying on it, since some need booking and some are closed in parts of the summer.

The cabins are almost all in the mountain section, stages 8 to 18. On the coast north of Trondheim there are very few, so the backup there is a cabin at a campsite, which most campsites along Fv17, in Lofoten and on the E6 have.

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|--:|---|---|--:|--:|--:|:-:|---|
| 1 | [Hamborgstrømpaviljongen](https://hyttebestilling.dnt.no/hytte/101211) | No-service cabin | 1.4 |  | 5 |  | DNT (Drammen og Omegn) |
| 1 | [Tiern](https://friluftsliv.oslofjorden.org/hytteoversikt/hovedoya-tiern) | No-service cabin | 1.5 |  |  |  | Oslofjordens Friluftsråd |
| 1 | [Blektjernstua](https://ut.no/hytte/10710/blektjernstua) | No-service cabin | 1.9 |  | 8 | yes | DNT Drammen og Omegn |
| 1 | [Hovdehytta](https://ut.no/hytte/hovdehytta) | No-service cabin | 2.2 | 455 | 8 | yes | DNT Oslo og Omegn |
| 1 | Nedre Gupu | Cabin, type not recorded | 3.6 |  | 10 |  | Bærum Turlag |
| 1 | Halvorsenhytta | Cabin, type not recorded | 3.8 |  |  |  | DNT Oslo og Omegn |
| 1 | [Småvannsbu](https://ut.no/hytte/smaavannsbu) | No-service cabin | 4.2 | 250 | 4 | yes | DNT Oslo og Omegn |
| 2 | [Mule Varde](https://ut.no/hytte/mule-varde) | No-service cabin | 0.3 |  | 6 | yes |  |
| 2 | [Sildevika](https://ut.no/hytte/kystledhytta-sildevika) | No-service cabin | 3.4 | 2 | 13 | yes |  |
| 3 | Randvik Kystledhytte | Cabin, type not recorded | 1.0 |  |  |  | Aust-Agder Turistforening |
| 8 | [Hovden Fjellstoge](https://hovdenfjellstoge.no/) | Cabin, type not recorded | 0.1 |  | 150 |  |  |
| 9 | [Haukeliseter Fjellstue](https://ut.no/hytte/10660/haukeliseter-fjellstue) | Staffed lodge | 0.0 | 1000 | 158 | yes | Stavanger Turistforening |
| 10 | [Øvre Sandvatnhytta](https://ut.no/hytte/101361) | Self-service cabin | 4.4 | 1010 | 8 | yes | Sauda Turlag |
| 11 | [Fagerheim Fjellstugu](https://ut.no/hytte/fagerheim-fjellstuge) | Staffed lodge | 0.0 | 1150 | 94 |  |  |
| 11 | [Halne Fjellstova](https://halne.no/) | Staffed lodge | 0.0 | 1135 | 70 |  |  |
| 11 | [Krækkja](https://www.ut.no/hytte/3.2351/) | Staffed lodge | 3.1 | 1161 | 85 | yes | DNT Oslo og Omegn |
| 12 | [Hallingskeid Turisthytte](https://hyttebestilling.dnt.no/hytte/10805) | Self-service cabin | 0.1 | 1090 | 53 | yes | Bergen Turlag |
| 12 | [Myrdal Fjellstove](https://ut.no/hytte/1096/myrdal-fjellstove) | Staffed lodge | 0.1 | 867 | 34 |  |  |
| 12 | [Finsehytta](https://finsehytta.dnt.no/) | Staffed lodge | 0.2 | 1223 | 174 | yes | DNT Oslo og Omegn |
| 12 | [Kaldavasshytta](https://ut.no/hytte/kaldavasshytta) | No-service cabin | 4.2 | 1260 | 18 | yes | Voss Utferdslag |
| 14 | [Filefjellstuene](https://www.filefjellstuene.no/) | Staffed lodge | 0.2 | 940 | 140 |  |  |
| 14 | [Sulebu](https://www.ut.no/hytte/3.1981/) | Self-service cabin | 4.4 | 1330 | 22 | yes | DNT Oslo og Omegn |
| 15 | [Tyinkrysset fjellstue](https://ut.no/hytte/tyinkrysset-fjellstue) | Staffed lodge | 0.0 | 874 | 45 |  |  |
| 15 | [Tyinstølen Turisthytte](https://ut.no/hytte/tyinstoelen) | Staffed lodge | 0.0 | 1100 | 40 |  |  |
| 15 | [Fuglesteg](https://ut.no/hytte/fuglesteg) | No-service cabin | 2.1 | 630 | 31 | yes | Luster Turlag |
| 15 | [Slettningsbu](https://www.ut.no/hytte/3.1980/) | Self-service cabin | 3.0 | 1315 | 14 | yes | DNT Oslo og Omegn |
| 16 | [Sognefjellshytta](https://www.sognefjellet.no/) | Staffed lodge | 0.0 | 1410 | 80 |  |  |
| 16 | [Krossbu Turiststasjon](https://krossbu.no/) | Staffed lodge | 0.1 | 1267 | 85 |  |  |
| 16 | [Jotunheimen fjellstue](https://ut.no/hytte/jotunheimen-fjellstue) | Staffed lodge | 0.4 | 1000 | 36 |  |  |
| 16 | [Raubergstulen Turisthytte](https://ut.no/hytte/raubergstulen-turisthytte) | Staffed lodge | 1.8 | 1000 | 160 |  |  |
| 16 | [Fannaråkhytta](https://ut.no/hytte/fannaraakhytta) | Staffed lodge | 3.3 | 2065 | 34 | yes | DNT Oslo og Omegn |
| 16 | [Stølsdalen](https://ut.no/hytte/stoelsdalen) | Self-service cabin | 3.7 | 1035 | 9 | yes | DNT Oslo og Omegn |
| 16 | [Juvasshytta](https://ut.no/hytte/juvasshytta) | Staffed lodge | 4.9 | 1841 | 75 |  |  |
| 17 | [Toftemo Turiststasjon](https://ut.no/hytte/toftemo-turiststasjon) | Staffed lodge | 0.9 | 660 | 140 |  |  |
| 17 | [Rondeheim](http://ut.no/hytte/rondeheim-%28den-norske-fjellskole%29) | Staffed lodge | 3.6 |  |  |  |  |
| 17 | [Høvringen Fjellstue](https://ut.no/hytte/hoevringen-fjellstue) | Staffed lodge | 4.0 | 1000 | 55 |  |  |
| 17 | [Brekkeseter](http://ut.no/hytte/brekkeseter%2C-hoevringen) | Staffed lodge | 4.4 | 1000 | 130 |  |  |
| 18 | [Kongsvold Fjeldstue](https://ut.no/hytte/10792/kongsvold-fjeldstue-by-frichs-hotel-spiseri;https://frich.no/) | Staffed lodge | 0.0 | 900 | 70 |  | Kongsvold Fjellstue |
| 18 | [Hjerkinn fjellstue](https://www.hjerkinn.no/) | Staffed lodge | 0.4 | 960 | 70 |  |  |
| 18 | [Hageseter](http://ut.no/hytte/hageseter-%28gautaaseter%29) | Staffed lodge | 0.6 | 915 | 70 |  |  |
| 18 | [Hevertjønna](https://ut.no/hytte/hevertjoenna) | No-service cabin | 4.8 | 930 |  | yes | Trondhjems Turistforening |
| 21 | [Svarttjønnbua](https://ut.no/hytte/svarttjoennbua) | No-service cabin | 4.1 | 205 | 6 | yes | Nord-Trøndelag Turistforening |
| 23 | Holandsbua | Cabin, type not recorded | 3.8 |  |  |  | DNT Sør-Helgeland |
| 27 | [Gjælentunet](https://ut.no/hytte/gjaelentunet) | No-service cabin | 1.8 | 40 | 34 | yes | Bodø og Omegns Turistforening |
| 27 | Tussvatnet | Cabin, type not recorded | 3.8 |  |  |  | Bodø og omegn turistforening |
| 28 | [Munkebu](https://ut.no/hytte/munkebu) | No-service cabin | 3.0 | 410 | 15 | yes | Lofoten Turlag |
| 28 | [Selfjordhytta](https://ut.no/hytte/10445/selfjordhytta) | No-service cabin | 4.0 | 30 | 9 | yes | Lofoten Turlag |
| 36 | [Nordlysobservatoriet Halde](http://www.alta.museum.no/sider/tekst.asp?side=64&meny=BES%D8K%20OSS) | No-service cabin | 3.8 | 904 | 6 |  |  |

<!-- LANDMARKS:END -->

## Things that decide the route

**Tunnels closed to cyclists.** These are the reason the line looks the way it does.

- **Haukelifjell and Røldal (stages 9–10).** The Haukeli, Røldal and Seljestad tunnels on the E134 are closed to bikes. The track uses the old roads over Dyrskar and Seljestadjuvet, which open when the snow is cleared, normally in June.
- **Lærdal (stages 13–15).** The Lærdal tunnel, the Fodnes tunnel and the Amla tunnel are all closed to bikes, so you cannot ride from Lærdal to Sogndal. The track instead climbs east on the old King's Road over Filefjell, drops to Øvre Årdal on Fv53 and takes Tindevegen (private toll road, free for bikes, summer only) to Turtagrø. Shortcut: a bus from Lærdal to Sogndal and then Rv55 to Turtagrø saves one day.
- **Svartisen tunnel on Fv17 (stage 26).** Closed to bikes. The track takes the Vassdalsvik–Ørnes ferry around it.
- **Kvænangsfjellet (stage 35).** The new E6 tunnels are closed to bikes. The track uses the old road over the mountain.
- **Nordkapp (stage 39).** The Nordkapp tunnel is 6.9 km long and goes 212 m under the sea: about 2.4 km down at 9 to 10 %, a level part, and the same climb up again. It and the Honningsvåg tunnel are open to bikes. Bring strong lights and a reflective vest. The climbing figures for stages 28 and 39 include the climb out of the Nappstraum and Nordkapp tunnels, which the router's height model does not have.

Tunnel rules change. Check each stage against Statens vegvesen's map at vegkart.no and the cycletourer.co.uk tunnel map before you go.

**Rallarvegen (stage 12).** 69 km of gravel from Haugastøl over Finse (1,343 m) to Flåm. Usually rideable from mid to late July. If snow remains between Finse and Hallingskeid, take the train for that section. The descent from Myrdal to Flåm is steep and loose.

**Ferries.** All take bikes and most are frequent, with no booking.

| Stage | Crossing | Note |
|--:|---|---|
| 3 | Kragerø – Stabbestad, Øysang – Risør | Cycle route 1. The second is a small passenger boat, so check its timetable |
| 10 | Utne – Kinsarvik | After the quiet west side of Sørfjorden from Odda |
| 22 | Lund – Hofles | Fv17 |
| 23 | Holm – Vennesund | Fv17 |
| 24 | Horn – Andalsvåg, Forvik – Tjøtta | Fv17. Forvik–Tjøtta has few departures, plan around it |
| 25 | Levang – Nesna, Kilboghamn – Jektvik | The second crosses the Arctic Circle |
| 26 | Ågskardet – Forøy, Vassdalsvik – Ørnes | The second bypasses the Svartisen tunnel, few departures |
| 27/28 | Bodø – Moskenes | 3–4 hours. Bikes go as foot passengers |
| 30 | Fiskebøl – Melbu | Lofoten to Vesterålen |
| 31/32 | Andenes – Gryllefjord | Summer only, 3 departures a day, weather dependent |
| 32/33 | Botnhamn – Brensholmen | Few departures a day |
| 34 | Breivikeidet – Svensby, Lyngseidet – Olderdalen | Lyngen |

Andenes–Gryllefjord sails in summer only, normally until late August. Botnhamn–Brensholmen has few departures a day. If either is cancelled, the fallback is the E10 and E6 through Bjerkvik and Nordkjosbotn, about 2 days longer. Check the 2027 timetables when they are published.

**Traffic.** The busy stretches are the E10 in Lofoten in July, the E6 from Olderdalen to Alta, and the E6 north of Trondheim. Ride Lofoten early in the morning or in the light evening.

**Supplies.** Shops are never more than a day apart. The longest empty stretches are Alta–Skaidi–Olderfjord (stages 37–38) and Hardangervidda (stage 11). Carry a full day of food there.

**Options on the way.**

- Stage 2: the summer bike ferry Helgeroa–Langesund cuts about 25 km.
- Stage 30: the track takes the quiet north side of Austvågøya via Laukvik. The E10 through the Sløverfjord tunnel is 30 km shorter.
- Stage 32: Mefjordvær and Husøy are worthwhile dead-end detours on Senja.
- Stage 6: 38 km of gravel side roads up the Mandal valley. Fv455 and Fv42 are the paved alternative.

**Getting home.** See [Getting home from Nordkapp](#getting-home-from-nordkapp) below.

## Getting home from Nordkapp

Plan two extra days after Nordkapp: one to get to the airport town, one to box the bikes and fly.

**Recommended: bus to Alta, fly from Alta.**

1. **Nordkapp to Honningsvåg.** Ride the 32 km back, or take the summer bus from the plateau.
2. **Honningsvåg to Alta.** Snelandia bus with a change in Olderfjord, about 3.5 to 4 hours. A bike costs 76 kr on top of the ticket. Bike space is not guaranteed, so with more than one bike call Snelandia a few days ahead and take the first departure of the day. One source says there is no Saturday service.
3. **Night in Alta.** Book a place with room to pack bikes, for example a cabin at a campsite.
4. **Fly from Alta airport.** It is about 10 minutes from the centre. SAS, Norwegian and Widerøe fly there. Book the bike as sports equipment when you buy the ticket, since the number of bikes per flight is limited.

**Bike boxes.** You ride through Alta on the way north, at the end of stage 36. That is the moment to fix the boxes.

- **Call ahead.** Two to three weeks before, phone the shops in Alta and ask them to save one bike carton per bike with your name on it. Shops throw the cartons away within days of unpacking a bike, so do not count on finding one by walking in.
- **Confirm in person.** When you pass through on stage 36, go by the shop and agree the pick-up day. That is about four days before you come back.
- **Shops to call.** Utover AS, a bike and ski workshop at Markveien 37. Sport 1 Alta. XXL Alta at Bjørn Wirkolas vei 17.
- **Bring or buy in Alta.** Wide packing tape, a few metres of pipe insulation or bubble wrap, zip ties, and a spacer for the fork and rear dropouts. The shop can usually give you the plastic spacers that new bikes come with.
- **Packing.** Pedals off, handlebar turned or off, front wheel out, some air out of the tyres, rear derailleur unbolted from the hanger and wrapped. Bags go in a cheap duffel or in the box, up to the weight limit.
- **Weight.** Norwegian and Widerøe state 23 kg per bike. A boxed bike with some gear in it gets there quickly, so weigh it.

**Airline rules found so far.**

| Airline | Rule |
|---|---|
| SAS | One bicycle packed in a protective bike bag or similar. Fee depends on ticket and route. |
| Norwegian | Bike as sports equipment, max 23 kg, the bag may only hold bike equipment. |
| Widerøe | Bike paid separately, max 23 kg, pedals off. Without proper packaging it only goes standby. |

**Other ways out.**

- **Coastal express to Tromsø.** The southbound ship leaves Honningsvåg early in the morning and reaches Tromsø late the same evening. A bike costs 250 kr and is booked by phone with Hurtigruten. Tromsø has more flights and more bike shops than Alta, so this is the fallback if the bus cannot take the bikes. The same boxes plan applies, with a Tromsø shop.
- **Ride back to Alta.** 250 km, three days, on the same road as stages 37 to 39.
- **Fly from Honningsvåg.** Small Widerøe propeller planes with a change in Tromsø. Not a good choice with several boxed bikes, since space in the hold is small.
- **Lakselv airport.** 190 km from Nordkapp, closer than Alta, but a small town where bike boxes are unlikely to be found.

## Not verified

- Ferry timetables and the old-road opening dates for 2027.
- Whether the 0.5–2 km stretches the router sent over paths (Måbødalen old road, short links near Risør, Odda, Otta and Stjørdal) are all rideable. Måbødalen is a known cycle route. The others are worth a look on the map.
- Accommodation. Stage ends are towns or mountain lodges with camping or rooms, but nothing is checked or booked.
- Getting home: the 2027 bus timetable Honningsvåg–Alta and whether the bus takes several bikes, which airlines fly Alta–Oslo direct in August 2027 and their bike fees, the coastal express departure times, and whether the Alta shops will save boxes. The shop names and addresses come from business directories and are not confirmed.
