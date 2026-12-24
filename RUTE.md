# Oslo – Lindesnes – Nordkapp by bike, summer 2027

**3,892 km of riding, about 38,300 m of climbing, 43 stages, 31 ferry crossings.**
With 4 rest days this is a 7-week trip. Start in Oslo around **7 July**: that puts you at Nordkapp around 22 August, and on the summer ferry from Andenes to Senja (stage 36) in mid-August, while it still sails. The route follows the coast the whole way. The inland line over the mountains, which was the first plan, is kept as an alternative.

Files in this folder:

- [app/](app/): the web app. Elevation profiles, a road book for every stage with shops, water, campsites, cabins, tunnels and ferries, dates and daylight, weather, ferry departures, GPS progress and offline maps. It installs on a phone.
- [kart.html](kart.html): the earlier interactive map, click a stage to zoom.
- [oslo-lindesnes-nordkapp.gpx](oslo-lindesnes-nordkapp.gpx): the whole route, one track per stage.
- [stages/](stages/): one GPX per stage for the bike computer.
- [variants/](variants/): one GPX per alternative route, see Alternative routes below.
- [tools/](tools/): the scripts and waypoint list that made the route (`stages.py` is the editable stage list).

The track was routed with BRouter on OpenStreetMap data, so it respects the bicycle bans that are mapped. A leg-by-leg check on 23 December 2026 found no road or tunnel where cycling is banned, on the default route, the alternatives of that day or in gravel mode. The stage Lindesnes fyr – Flekkefjord was routed again the day after and checked the same way. The optional routes added on 24 December were routed the same way, and their ferries and tunnels were checked against the timetables and the road authority's tunnel register, each by two separate passes. That check also found one stretch the first check had passed: the old road round the Innfjord tunnel west of Åndalsnes is blocked, so the routes by Geiranger now go by the Åfarnes–Sølsnes ferry to Molde. A ban that is tagged on the road is caught this way; a barrier or a road that has fallen out of use may not be. In six short places, 17 to 200 m long, the bike has to be walked: the steps up to Lindesnes lighthouse, pedestrian areas in Bergen, Kabelvåg and Svolvær, and on the mountain alternative a path near Borgund. Distances exclude ferries. "Gravel km" counts roads tagged as unpaved.

Climbing is the router's own figure for every stage. It leaves out bumps of a few metres, so a bike computer may show somewhat more. Earlier versions of this plan counted only rises of 12 m or more and came out about 20 % lower.

## The line

**Part A, Oslo to Lindesnes (489 km, 5 days).** The Skagerrak coast on national cycle route 1 through Drammen, Tønsberg, Larvik, Kragerø, Risør, Arendal, Kristiansand and Mandal. Easy, rolling, lots of towns. A good shakedown before the west coast.

**Part B, Lindesnes to Trondheim (1,537 km, 18 days).** The west coast. The North Sea road past Flekkefjord and Jøssingfjord, the beaches of Jæren, Ryfylke by ferry and fjord road, the islands of Halsnøy, Stord and Tysnes, Bergen, the mouths of Sognefjord and Nordfjord, Ålesund, the Atlantic Road and the Nordmøre coast to Trondheim. Fifteen ferries, most of them short, and more rain than inland.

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
| 6 | Lindesnes fyr – Flekkefjord | 90 | 1710 | 16 |  | 579 |
| 7 | Flekkefjord – Egersund (Jøssingfjord) | 68 | 1160 |  |  | 647 |
| 8 | Egersund – Lauvvik (Jæren coast) | 93 | 700 | 12 |  | 740 |
| 9 | Lauvvik – Hjelmeland (Ryfylke) | 87 | 1070 |  | 1 | 827 |
| 10 | Hjelmeland – Ølen | 91 | 1380 |  | 1 | 918 |
| 11 | Ølen – Våge (Halsnøy, Stord, Tysnes) | 81 | 1180 | 1 | 3 | 999 |
| 12 | Våge – Bergen | 37 | 330 |  | 1 | 1035 |
| 13 | Bergen – Rutledal | 121 | 1530 |  | 1 | 1157 |
| 14 | Rutledal – Førde (Sognefjord mouth) | 87 | 1250 | 6 | 1 | 1244 |
| 15 | Førde – Svelgen | 90 | 1540 |  |  | 1334 |
| 16 | Svelgen – Åheim (Nordfjord) | 73 | 940 |  | 1 | 1407 |
| 17 | Åheim – Ålesund | 105 | 1130 |  | 2 | 1512 |
| 18 | Ålesund – Midsund | 66 | 700 | 3 | 1 | 1577 |
| 19 | Midsund – Bud | 75 | 500 |  | 1 | 1653 |
| 20 | Bud – Batnfjordsøra (Atlantic Road) | 94 | 510 |  |  | 1747 |
| 21 | Batnfjordsøra – Aure | 89 | 1110 | 14 | 2 | 1836 |
| 22 | Aure – Krokstadøra | 109 | 1450 |  |  | 1944 |
| 23 | Krokstadøra – Trondheim | 82 | 760 | 4 |  | 2026 |
| 24 | Trondheim – Steinkjer | 135 | 1180 | 16 |  | 2162 |
| 25 | Steinkjer – Namsos | 92 | 810 | 1 |  | 2254 |
| 26 | Namsos – Foldereid | 105 | 1200 | 1 | 1 | 2359 |
| 27 | Foldereid – Brønnøysund | 92 | 620 |  | 1 | 2451 |
| 28 | Brønnøysund – Sandnessjøen | 69 | 250 |  | 2 | 2520 |
| 29 | Sandnessjøen – Jektvik | 123 | 1160 |  | 2 | 2643 |
| 30 | Jektvik – Ørnes | 59 | 580 |  | 2 | 2702 |
| 31 | Ørnes – Bodø | 119 | 1170 |  |  | 2821 |
| 32 | Moskenes – Leknes (Lofoten) | 71 | 550 | 2 | 1 | 2893 |
| 33 | Leknes – Svolvær | 97 | 520 |  |  | 2989 |
| 34 | Svolvær – Sortland | 117 | 450 |  | 1 | 3107 |
| 35 | Sortland – Andenes | 112 | 320 |  |  | 3218 |
| 36 | Gryllefjord – Botnhamn (Senja) | 79 | 800 |  | 1 | 3297 |
| 37 | Brensholmen – Tromsø | 57 | 410 |  | 1 | 3354 |
| 38 | Tromsø – Olderdalen (Lyngen) | 71 | 470 |  | 2 | 3424 |
| 39 | Olderdalen – Burfjord | 124 | 1330 |  |  | 3548 |
| 40 | Burfjord – Alta | 95 | 700 |  |  | 3643 |
| 41 | Alta – Skaidi | 86 | 660 |  |  | 3729 |
| 42 | Skaidi – Repvåg | 71 | 410 |  |  | 3800 |
| 43 | Repvåg – Nordkapp | 93 | 1280 |  |  | 3892 |
<!-- STAGES:END -->

Suggested rest days: Bergen, Trondheim, Lofoten (Svolvær) and Tromsø. Stage 5 to Lindesnes is a half day anyway.

The stages average 91 km. Riding 110–120 km a day instead brings the trip down to about 34 riding days. The natural short stages to absorb are 5, 12, 18, 30 and 37.

<!-- VARIANTS:START -->
## Alternative routes

21 alternatives can replace part of the default route. Alternatives that cover the same stages cannot be combined. Three more are options of another alternative: they replace stages of that one and count only while it is switched on. Switch them on in the [app](app/) to see the line and the new totals. Each has its own GPX in [variants/](variants/).

| Alternative | Replaces stages | Distance | Climbing | Days |
|---|---|--:|--:|--:|
| Over the mountains | 6–23 | −298 km | −3670 m | −4 |
| Up Lysefjord to Setesdal | Lindesnes fyr to Valle on Over the mountains | +111 km | +3910 m | +2 |
| Nigardsbreen and Jostedalen | Lærdal to Turtagrø on Over the mountains | +1 km | −1090 m | ±0 |
| Geiranger, Trollstigen and the Atlantic Road | Lom to Trondheim on Over the mountains | +320 km | +3630 m | +4 |
| Farsund and Lista | 6 | +54 km | +450 m | +1 |
| Lysefjord and Lysevegen | none: a side trip from Lauvvik | +121 km | +1980 m | +2 |
| Sauda, Røldal and the Hardangerfjord | 10–12 | +125 km | +2150 m | +1 |
| Rosendal and the Hardangerfjord | 11–12 | +39 km | +420 m | ±0 |
| Sognefjord, Balestrand and Gaularfjellet | 14 | +87 km | +1140 m | +1 |
| Vestkapp and Stadlandet | none: a side trip from Åheim | +89 km | +1270 m | +1 |
| Runde, the bird island | 17 | +59 km | +400 m | +1 |
| Hjørundfjord, Geiranger and Trollstigen | 18–19 | +149 km | +2280 m | +2 |
| The north shore of Trondheimsfjorden | 24 | −27 km | ±0 m | ±0 |
| Leka and the coast road by Gravvik | 26–27 | +49 km | +400 m | +1 |
| Vega, Herøy and Dønna | 28 | +43 km | +180 m | +1 |
| Lovund, the puffin island | 29 | +2 km | +10 m | +1 |
| Engabreen: the boat to Svartisen | 30 | +23 km | +280 m | ±0 |
| Lofoten's outer side | 32–33 | +89 km | +810 m | +1 |
| Nyksund and Stø | none: a side trip from Sortland | +142 km | +820 m | +2 |
| Gjesvær and the bird cliffs | 43 | +41 km | +540 m | +1 |
| Bodø–Moskenes: the coastal ship to Stamsund | 32–33 | −69 km | −600 m | ±0 |
| Andenes–Gryllefjord: by Harstad, from Sortland | 35–36 | −23 km | +410 m | ±0 |
| Andenes–Gryllefjord: the coastal ship, from Andenes | 36 | +70 km | +270 m | +1 |
| Havøysund | 42 | +177 km | +1540 m | +2 |

### Over the mountains

Inland and high from Lindesnes to Trondheim instead of the west coast: Setesdal, the old Haukeli road, Hardangerfjord, Rallarvegen to Flåm, Aurlandsfjellet, the King's Road over Filefjell, Tindevegen, Sognefjellet, Lom and Dovrefjell.

- The inland line from Lindesnes to Trondheim. Higher, drier and with far fewer shops than the coast.
- Rallarvegen is usually rideable from mid to late July. If snow remains between Finse and Hallingskeid, take the train for that part.
- The Haukeli, Røldal and Seljestad tunnels on the E134 are closed to bikes. The route uses the old roads over Dyrskar and through Seljestadjuvet, which open when the snow is cleared, normally in June.
- From Lærdal the tunnels towards Sogndal are closed to bikes. The route climbs the old King's Road over Filefjell and takes Tindevegen to Turtagrø.
- Most of the DNT cabins of the trip are on these stages.
- It has three options of its own, listed under it: Lysefjord, Nigardsbreen, and Geiranger with Trollstigen.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lindesnes fyr – Evje | 122 | 1170 | 38 |  |
| Evje – Valle | 107 | 560 | 14 |  |
| Valle – Haukeligrend | 88 | 910 | 3 |  |
| Haukeligrend – Røldal | 57 | 750 |  |  |
| Røldal – Eidfjord | 119 | 1370 | 5 | 1 |
| Eidfjord – Haugastøl | 72 | 1620 | 8 |  |
| Haugastøl – Flåm (Rallarvegen) | 85 | 730 | 69 |  |
| Flåm – Lærdal (Aurlandsfjellet) | 56 | 1500 |  |  |
| Lærdal – Tyinkrysset (Kongevegen over Filefjell) | 72 | 1130 | 6 |  |
| Tyinkrysset – Turtagrø (Tindevegen) | 70 | 1830 |  |  |
| Turtagrø – Lom (Sognefjellet) | 71 | 740 | 17 |  |
| Lom – Dombås | 112 | 1370 | 26 |  |
| Dombås – Berkåk (Dovrefjell) | 123 | 1260 | 24 |  |
| Berkåk – Trondheim | 85 | 340 | 1 |  |

**Lindesnes fyr – Evje**

- **Mandalselva** (on the route). Quiet gravel roads follow the salmon river through forest and small farms all morning.
- **Syrtveitsfossen** (detour, +10 km return from Evje). Wide rapids on the Otra, a classic spot for rafting and kayaking.

**Evje – Valle**

- **Byglandsfjorden** (on the route). 35 km long lake that the road hugs most of the day.
- **Reiårsfossen** (on the route). A 300 m waterfall dropping beside the road at Ose.
- **Setesdal granite walls at Valle** (on the route). Huge smooth granite slabs rise straight from the valley floor.

**Valle – Haukeligrend**

- **Hartevatn, Hovden** (on the route). Mountain lake at 760 m where the forest gives way to open highland.
- **Byklestigen** (detour, 30 min walk). Old path cut into the cliff above the Otra, the only way up the valley before 1870.

**Haukeligrend – Røldal**

- **Haukelifjell and Ståvatn** (on the route). Bare high plateau with lakes at 1,000 m.
- **Dyrskar pass, 1,148 m** (on the route). The old road over the top instead of the tunnel. Snowbanks often last into July.

**Røldal – Eidfjord**

- **Låtefossen** (on the route). Twin 165 m waterfall that crosses under the road bridge.
- **Buerbreen** (detour, +14 km return from Odda and a 3 h hike). An arm of the Folgefonna glacier at the head of a green valley.
- **Trolltunga** (detour, +16 km return from Tyssedal and a full-day hike). The rock ledge 700 m above Ringedalsvatnet. Needs a whole extra day.
- **Sørfjorden orchards** (on the route). The quiet west side of the fjord through fruit farms under Folgefonna.
- **Husedalen waterfalls** (detour, 3–5 h hike from Kinsarvik). Four big waterfalls in a row up one valley.

**Eidfjord – Haugastøl**

- **Måbødalen** (on the route). The old road climbs the canyon as a car-free path with tunnels and hairpins.
- **Vøringsfossen** (on the route). 182 m waterfall with a step bridge across the gorge. One of Norway's most famous.
- **Hardangervidda** (on the route). Northern Europe's largest mountain plateau, home of wild reindeer. The road tops out at 1,250 m.
- **Kjeåsen** (detour, +20 km return from Eidfjord, 600 m climb). Mountain farm perched on a ledge above Simadalsfjorden.

**Haugastøl – Flåm (Rallarvegen)**

- **Finse and Hardangerjøkulen** (on the route). Highest point on the Bergen railway, under the Hardangerjøkulen ice cap.
- **Blåisen glacier tongue** (detour, 3–4 h hike from Finse). Walk to the blue ice at the edge of Hardangerjøkulen.
- **Fagernut, 1,343 m** (on the route). The high point of Rallarvegen. Snowfields and meltwater lakes.
- **Kjosfossen** (on the route). Powerful waterfall next to the Flåm railway, just below Myrdal.
- **Flåmsdalen and Rjoandefossen** (on the route). 21 hairpins down from Myrdal, then a narrow valley with waterfalls to the fjord.

**Flåm – Lærdal (Aurlandsfjellet)**

- **Nærøyfjorden** (detour, fjord boat Flåm–Gudvangen, half day). UNESCO World Heritage fjord, 250 m wide with 1,400 m walls.
- **Stegastein** (on the route). Viewing platform 650 m straight above Aurlandsfjorden.
- **Aurlandsfjellet, 1,306 m** (on the route). The Snow Road. Bare rock, lakes and snowbanks across the top.

**Lærdal – Tyinkrysset (Kongevegen over Filefjell)**

- **Lærdalselvi** (on the route). Famous salmon river along the valley floor.
- **Vindhellavegen and Borgund stave church** (on the route). Stone-built hairpins of the old King's Road, beside the best-preserved stave church in Norway.
- **Filefjell** (on the route). The historic mountain crossing between east and west, on the old road away from the E16.

**Tyinkrysset – Turtagrø (Tindevegen)**

- **Tyin** (on the route). Large lake at 1,080 m with the Jotunheimen peaks behind.
- **Vettisfossen** (detour, +24 km return from Øvre Årdal and a 2 h hike). 275 m free fall, the highest unregulated waterfall in northern Europe, in Utladalen.
- **Hurrungane from Tindevegen** (on the route). The toll road climbs to 1,315 m under the sharpest peaks in Norway.
- **Turtagrø** (on the route). Cradle of Norwegian mountaineering, facing Store Skagastølstind.

**Turtagrø – Lom (Sognefjellet)**

- **Sognefjellet, 1,434 m** (on the route). Highest mountain pass in northern Europe, with glaciers on both sides of the road.
- **Juvasshytta and Galdhøpiggen** (detour, +30 km return, 1,300 m climb). Northern Europe's highest road at 1,841 m, below Norway's highest peak. A guided glacier walk reaches the summit.
- **Bøverdalen** (on the route). Long descent through a deep green valley to Lom.

**Lom – Dombås**

- **Vågåvatnet** (on the route). Turquoise lake coloured by glacier meltwater from Jotunheimen.
- **Rondane national park, Mysusæter** (detour, +26 km return from Otta, 650 m climb). Norway's first national park. Rounded peaks over 2,000 m above lichen-covered plateau.
- **Kvitskriuprestene** (detour, +10 km return from Otta and a short hike). Six metre high earth pillars capped by stones.

**Dombås – Berkåk (Dovrefjell)**

- **Dovrefjell** (on the route). Open mountain plateau and Norway's musk ox country. Keep 200 m distance to the animals.
- **Viewpoint Snøhetta** (detour, +6 km return from Hjerkinn and a 1.5 km walk). Award-winning pavilion facing Snøhetta, 2,286 m.
- **Drivdalen** (on the route). Narrow valley down from Kongsvoll, known for its alpine flowers.
- **Magalaupet** (detour, short walk from the E6). The Driva river squeezed through a 100 m long rock slot.

**Berkåk – Trondheim**

- **Gauldalen** (on the route). Easy day down one of Norway's best salmon rivers, the Gaula.
- **Bymarka** (detour, on the edge of Trondheim). Forest and lakes above the city, with a view over the fjord.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Valle – Haukeligrend | [Hovden Fjellstoge](https://hovdenfjellstoge.no/) | Cabin, type not recorded | 0.1 |  | 150 |  |  |
| Haukeligrend – Røldal | [Haukeliseter Fjellstue](https://ut.no/hytte/10660/haukeliseter-fjellstue) | Staffed lodge | 0.0 | 1000 | 158 | yes | Stavanger Turistforening |
| Røldal – Eidfjord | [Øvre Sandvatnhytta](https://ut.no/hytte/101361) | Self-service cabin | 4.4 | 1010 | 8 | yes | Sauda Turlag |
| Eidfjord – Haugastøl | [Fagerheim Fjellstugu](https://ut.no/hytte/fagerheim-fjellstuge) | Staffed lodge | 0.0 | 1150 | 94 |  |  |
| Eidfjord – Haugastøl | [Halne Fjellstova](https://halne.no/) | Staffed lodge | 0.0 | 1135 | 70 |  |  |
| Eidfjord – Haugastøl | [Krækkja](https://www.ut.no/hytte/3.2351/) | Staffed lodge | 3.1 | 1161 | 85 | yes | DNT Oslo og Omegn |
| Haugastøl – Flåm (Rallarvegen) | [Hallingskeid Turisthytte](https://hyttebestilling.dnt.no/hytte/10805) | Self-service cabin | 0.1 | 1090 | 53 | yes | Bergen Turlag |
| Haugastøl – Flåm (Rallarvegen) | [Myrdal Fjellstove](https://ut.no/hytte/1096/myrdal-fjellstove) | Staffed lodge | 0.1 | 867 | 34 |  |  |
| Haugastøl – Flåm (Rallarvegen) | [Finsehytta](https://finsehytta.dnt.no/) | Staffed lodge | 0.2 | 1223 | 174 | yes | DNT Oslo og Omegn |
| Haugastøl – Flåm (Rallarvegen) | [Kaldavasshytta](https://ut.no/hytte/kaldavasshytta) | No-service cabin | 4.2 | 1260 | 18 | yes | Voss Utferdslag |
| Lærdal – Tyinkrysset (Kongevegen over Filefjell) | [Filefjellstuene](https://www.filefjellstuene.no/) | Staffed lodge | 0.2 | 940 | 140 |  |  |
| Lærdal – Tyinkrysset (Kongevegen over Filefjell) | [Sulebu](https://www.ut.no/hytte/3.1981/) | Self-service cabin | 4.4 | 1330 | 22 | yes | DNT Oslo og Omegn |
| Tyinkrysset – Turtagrø (Tindevegen) | [Tyinkrysset fjellstue](https://ut.no/hytte/tyinkrysset-fjellstue) | Staffed lodge | 0.0 | 874 | 45 |  |  |
| Tyinkrysset – Turtagrø (Tindevegen) | [Tyinstølen Turisthytte](https://ut.no/hytte/tyinstoelen) | Staffed lodge | 0.0 | 1100 | 40 |  |  |
| Tyinkrysset – Turtagrø (Tindevegen) | [Fuglesteg](https://ut.no/hytte/fuglesteg) | No-service cabin | 2.1 | 630 | 31 | yes | Luster Turlag |
| Tyinkrysset – Turtagrø (Tindevegen) | [Slettningsbu](https://www.ut.no/hytte/3.1980/) | Self-service cabin | 3.0 | 1315 | 14 | yes | DNT Oslo og Omegn |
| Turtagrø – Lom (Sognefjellet) | [Sognefjellshytta](https://www.sognefjellet.no/) | Staffed lodge | 0.0 | 1410 | 80 |  |  |
| Turtagrø – Lom (Sognefjellet) | [Krossbu Turiststasjon](https://krossbu.no/) | Staffed lodge | 0.1 | 1267 | 85 |  |  |
| Turtagrø – Lom (Sognefjellet) | [Jotunheimen fjellstue](https://ut.no/hytte/jotunheimen-fjellstue) | Staffed lodge | 0.4 | 1000 | 36 |  |  |
| Turtagrø – Lom (Sognefjellet) | [Raubergstulen Turisthytte](https://ut.no/hytte/raubergstulen-turisthytte) | Staffed lodge | 1.8 | 1000 | 160 |  |  |
| Turtagrø – Lom (Sognefjellet) | [Fannaråkhytta](https://ut.no/hytte/fannaraakhytta) | Staffed lodge | 3.3 | 2065 | 34 | yes | DNT Oslo og Omegn |
| Turtagrø – Lom (Sognefjellet) | [Stølsdalen](https://ut.no/hytte/stoelsdalen) | Self-service cabin | 3.7 | 1035 | 9 | yes | DNT Oslo og Omegn |
| Turtagrø – Lom (Sognefjellet) | [Juvasshytta](https://ut.no/hytte/juvasshytta) | Staffed lodge | 4.9 | 1841 | 75 |  |  |
| Lom – Dombås | [Toftemo Turiststasjon](https://ut.no/hytte/toftemo-turiststasjon) | Staffed lodge | 0.9 | 660 | 140 |  |  |
| Lom – Dombås | [Rondeheim](http://ut.no/hytte/rondeheim-%28den-norske-fjellskole%29) | Staffed lodge | 3.6 |  |  |  |  |
| Lom – Dombås | [Høvringen Fjellstue](https://ut.no/hytte/hoevringen-fjellstue) | Staffed lodge | 4.0 | 1000 | 55 |  |  |
| Lom – Dombås | [Brekkeseter](http://ut.no/hytte/brekkeseter%2C-hoevringen) | Staffed lodge | 4.4 | 1000 | 130 |  |  |
| Dombås – Berkåk (Dovrefjell) | [Kongsvold Fjeldstue](https://ut.no/hytte/10792/kongsvold-fjeldstue-by-frichs-hotel-spiseri;https://frich.no/) | Staffed lodge | 0.0 | 900 | 70 |  | Kongsvold Fjellstue |
| Dombås – Berkåk (Dovrefjell) | [Hjerkinn fjellstue](https://www.hjerkinn.no/) | Staffed lodge | 0.4 | 960 | 70 |  |  |
| Dombås – Berkåk (Dovrefjell) | [Hageseter](http://ut.no/hytte/hageseter-%28gautaaseter%29) | Staffed lodge | 0.6 | 915 | 70 |  |  |
| Dombås – Berkåk (Dovrefjell) | [Hevertjønna](https://ut.no/hytte/hevertjoenna) | No-service cabin | 4.8 | 930 |  | yes | Trondhjems Turistforening |

### Up Lysefjord to Setesdal

Stays on the coast route as far as Lauvvik, takes the boat up Lysefjord to Lysebotn, then Lysevegen and Suleskarvegen over to Valle in Setesdal, where the mountain route goes on.

An option of **Over the mountains**: it replaces the stages from Lindesnes fyr to Valle of that alternative.

- Two boats sail from Lauvvik to Lysebotn: the one in the public timetable, and a tourist ferry in summer that takes about 2.5 hours. Check which takes bikes on your day, and book. Sleep in Lysebotn.
- The first day is the hardest on the south coast: 90 km and 1,700 m of climbing.
- Lysevegen and Suleskarvegen are closed in winter and normally open in late May.
- Kjerag and Preikestolen each need most of a day on foot, so allow rest days for them.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lindesnes fyr – Flekkefjord | 90 | 1710 | 16 |  |
| Flekkefjord – Egersund (Jøssingfjord) | 68 | 1160 |  |  |
| Egersund – Lauvvik (Jæren coast) | 93 | 700 | 12 |  |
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

**Egersund – Lauvvik (Jæren coast)**

- **Jæren beaches** (on the route). Norway's flattest coast. Sand beaches, dunes and stone walls for 60 km.
- **Orrestranda** (detour, +8 km return). The longest sand beach in Norway, 5 km of dunes.
- **Gamle Stavanger** (detour, +30 km return from Sandnes). Old town of white wooden houses above the harbour. The last city before Bergen.

**Lysebotn – Valle (Lysevegen, Suleskarvegen)**

- **Lysefjord by ferry** (on the route). The boat from Lauvvik runs the whole 42 km fjord between 1,000 m walls, under Preikestolen and Kjerag.
- **Flørli 4444** (detour, ferry stop, 4–5 h). The world's longest wooden staircase, 4,444 steps up beside an old power station pipeline.
- **Lysevegen** (on the route). 27 hairpins and a spiral tunnel, 900 m up from the fjord. Opens when the snow is cleared, normally late May.
- **Kjeragbolten** (detour, 5–6 h hike from Øygardstøl at the top of the hairpins). The boulder wedged in a crack 984 m above the fjord.
- **Suleskarvegen** (on the route). Southern Norway's highest road crossing, 1,050 m, over bare rock and lakes to Setesdal.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Flekkefjord – Egersund (Jøssingfjord) | [Gården Li](https://ut.no/hytte/g%C3%A5rden-li) | No-service cabin | 3.8 |  | 36 | yes | Flekkefjord og Oplands Turistforening |
| Egersund – Lauvvik (Jæren coast) | [Nodhagen](https://ut.no/hytte/nodhagen) | No-service cabin | 1.4 |  | 10 | yes | Stavanger Turistforening |
| Egersund – Lauvvik (Jæren coast) | [Gramstad](https://ut.no/hytte/gramstad) | No-service cabin | 1.5 |  | 12 | yes |  |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Øyuvsbu](https://ut.no/hytte/oeyuvsbu) | Self-service cabin | 0.8 |  | 40 | yes | DNT Sør |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Børsteinen](https://ut.no/hytte/boersteinen) | No-service cabin | 0.8 | 870 | 12 |  | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Ådneram turisthytte](https://ut.no/hytte/aadneram-turisthytte) | No-service cabin | 0.8 | 580 | 56 | yes | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Håheller](https://ut.no/hytte/haaheller) | No-service cabin | 1.2 |  | 9 | yes | DNT Sør |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |
| Lysebotn – Valle (Lysevegen, Suleskarvegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |

### Nigardsbreen and Jostedalen

Bus from Lærdal to Sogndal instead of Filefjell and Tindevegen, then up Jostedalen to the glacier and back to Sognefjellsvegen.

An option of **Over the mountains**: it replaces the stages from Lærdal to Turtagrø of that alternative.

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

An option of **Over the mountains**: it replaces the stages from Lom to Trondheim of that alternative.

- You lose Dovrefjell, the musk oxen and Rondane.
- Between Pollfoss and Grotli the route uses the old gravel road beside Rv15. Not verified on the ground.
- West of Åndalsnes the main road runs through tunnels that are closed to bikes, and the old road round the first of them is blocked. The route takes the Åfarnes–Sølsnes ferry and rides round the head of Fannefjorden to Molde, because the tunnel under that fjord is closed to bikes too. Molde to Bud is then a short day of its own.
- The Atlantic Road is ridden out to Kårvåg and back, because the tunnel onward to Kristiansund is closed to bikes.
- Trollstigen and the Geiranger road are closed in winter and normally open in late May or June.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lom – Geiranger | 106 | 1160 | 23 |  |
| Geiranger – Åndalsnes (Trollstigen) | 85 | 1670 | 1 | 1 |
| Åndalsnes – Molde | 92 | 810 |  | 1 |
| Molde – Bud | 47 | 370 |  |  |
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

**Åndalsnes – Molde**

- **Romsdalsfjorden** (on the route). Crossed on the Åfarnes–Sølsnes ferry, with the Romsdal Alps behind.
- **Fannefjorden** (on the route). Round the head of the fjord by Kleive and Hjelset, because the tunnel under it is closed to bikes.
- **Varden, Molde** (detour, +8 km return, 400 m climb). The Molde panorama: 222 snow-capped peaks across the fjord.

**Molde – Bud**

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
| Åndalsnes – Molde | [Skorgedalsbu](https://ut.no/hytte/skorgedalsbu) | Self-service cabin | 2.6 |  | 15 |  | Molde og Romsdals Turistforening |
| Åndalsnes – Molde | [Herjevassbu](https://ut.no/hytte/10914923) | No-service cabin | 4.4 |  | 5 | yes | DNT Romsdal |
| Molde – Bud | [Feskarbu](https://ut.no/hytte/feskarbu) | No-service cabin | 4.6 | 275 | 4 | yes | Molde og Romsdals Turistforening |
| Batnfjordsøra – Rindal | [Sætersetra](https://ut.no/hytte/10800/stersetra) | Self-service cabin | 1.7 | 320 | 4 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Hermannhytta](https://ut.no/hytte/10819/hermannhytta) | Self-service cabin | 2.1 | 420 | 12 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Jutulbu](https://ut.no/hytte/jutulbu) | Self-service cabin | 2.3 | 400 | 19 | yes | Kristiansund og Nordmøre Turistforening |
| Batnfjordsøra – Rindal | [Tverrlihytta](https://ut.no/hytte/tverrlihytta) | Self-service cabin | 4.5 | 560 | 12 | yes | Kristiansund og Nordmøre Turistforening |

### Farsund and Lista

The North Sea cycle route by Farsund and out over the flat Lista peninsula, with its beaches and lighthouse, then gravel coast roads and Kvinesdal to Flekkefjord.

- One more day.
- The second day has about 20 km of gravel along the north coast of Lista and towards Åpta, and it is hilly: 79 km and 1,400 m of climbing.
- Lista is flat and open. A west wind decides the day.
- Between Farsund and Østhassel the first day follows a gravel track along the coast. Some 300 m of it is closed to vehicles: walk the bike there, or stay on the main road.
- Shops in Lyngdal, Farsund, Borhaug and Liknes. Campsites near Farsund, at Borhaug, Åpta and Liknes.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lindesnes fyr – Borhaug (Farsund, Lista) | 64 | 770 | 4 |  |
| Borhaug – Flekkefjord (Åpta, Kvinesdal) | 79 | 1390 | 22 |  |

**Lindesnes fyr – Borhaug (Farsund, Lista)**

- **Lyngdalsfjorden cycle path** (on the route). The old road outside the tunnels, right on the water.
- **Farsund** (on the route). White harbour town. The old privateer village of Loshavn is 3 km to the south.
- **The Lista beaches** (on the route). Flat moraine coast with long white beaches, on the route at Østhassel.

**Borhaug – Flekkefjord (Åpta, Kvinesdal)**

- **Lista fyr** (on the route). Granite lighthouse, 34 m high, and a bird station on the open North Sea.
- **The north coast of Lista** (on the route). About 11 km of gravel road above the sea towards Åpta.
- **Fedafjorden** (on the route). Narrow fjord followed along its west shore before the drop to Flekkefjord.

### Lysefjord and Lysevegen

By boat the whole length of Lysefjord to Lysebotn, up the 27 hairpins of Lysevegen to 930 m, then down Sirdal and Hunnedalen back to Lauvvik.

- Two more days.
- Two boats sail from Lauvvik to Lysebotn: the public one, about 1 h 30, which takes at most ten bikes and must be booked, and a tourist ferry in summer that takes about 2.5 hours. Book either before the day.
- Lysevegen is closed in winter and normally opens in late May. The top is at 930 m, open to wind and fog.
- The Lyse tunnel above Lysebotn is 1.1 km, steep and narrow. Lights on and a reflective vest.
- Shops in Lysebotn, at Suleskard and at Sinnes, then Gilja, Oltedal and Høle.
- Kjerag is a five hour walk from Øygardstøl, the café at the top of the hairpins.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Lysebotn – Sinnes (Lysevegen) | 46 | 1280 |  | 1 |
| Sinnes – Lauvvik (Hunnedalen) | 75 | 700 |  | 1 |
| Lauvvik – Hjelmeland (Ryfylke) | 87 | 1070 |  | 1 |

**Lysebotn – Sinnes (Lysevegen)**

- **Lysefjord by boat** (on the route). 42 km between 1,000 m walls, under Preikestolen and Kjerag.
- **Flørli 4444** (detour, ferry stop, 4–5 h). The world's longest wooden staircase, 4,444 steps up beside an old power station pipeline.
- **Lysevegen** (on the route). 27 hairpins and a spiral tunnel: 630 m up in 8 km to the café at Øygardstøl. Opens when the snow is cleared, normally late May.
- **Kjeragbolten** (detour, 5–6 h hike from Øygardstøl at the top of the hairpins). The boulder wedged in a crack 984 m above the fjord.
- **The Lysevegen plateau** (on the route). Bare granite and small lakes at 930 m. Snow banks often last into July.

**Sinnes – Lauvvik (Hunnedalen)**

- **Hunnedalen** (on the route). 40 km of gentle descent from Sirdal to Byrkjedal.
- **Gloppedalsura** (detour, +4 km return from Byrkjedal). A scree of boulders as big as houses, dammed across the valley.

**Lauvvik – Hjelmeland (Ryfylke)**

- **Høgsfjorden** (on the route). Ten-minute ferry across the mouth of Lysefjord.
- **Preikestolen** (detour, +18 km return from Jørpeland and a 4 h hike). The flat rock platform 604 m straight above Lysefjord. Needs most of a day.
- **Tysdalsvatnet** (on the route). Narrow lake under steep rock walls on the road to Årdal.
- **Ryfylke fjord country** (on the route). Orchards, fjord arms and smooth granite domes on the national tourist route.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Lysebotn – Sinnes (Lysevegen) | [Børsteinen](https://ut.no/hytte/boersteinen) | No-service cabin | 0.8 | 870 | 12 |  | Stavanger Turistforening |
| Lysebotn – Sinnes (Lysevegen) | [Ådneram turisthytte](https://ut.no/hytte/aadneram-turisthytte) | No-service cabin | 1.5 | 580 | 56 | yes | Stavanger Turistforening |
| Lysebotn – Sinnes (Lysevegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |
| Lysebotn – Sinnes (Lysevegen) | [Langavatn](https://ut.no/hytte/langavatn) | Self-service cabin | 4.7 | 940 | 28 |  | Stavanger Turistforening |
| Sinnes – Lauvvik (Hunnedalen) | [Turbohytta](https://hyttebestilling.dnt.no/hytte/101317761) | No-service cabin | 0.3 |  | 34 |  | DNT Stavanger og omegn |
| Sinnes – Lauvvik (Hunnedalen) | [Nodhagen](https://ut.no/hytte/nodhagen) | No-service cabin | 3.7 |  | 10 | yes | Stavanger Turistforening |
| Lauvvik – Hjelmeland (Ryfylke) | [Veslebu](https://ut.no/hytte/veslebu) | No-service cabin | 2.5 | 237 | 5 | yes | Stavanger Turistforening |
| Lauvvik – Hjelmeland (Ryfylke) | [Preikestolhytta](https://preikestolenbasecamp.com/produkt/preikestolhytta/) | Staffed lodge | 2.7 | 270 | 150 | yes | Stavanger Turistforening |

### Sauda, Røldal and the Hardangerfjord

From Ryfylke over the mountain road from Sauda to Røldal and down to Odda, along Sørfjorden through the fruit villages to Utne, round to Jondal and by two ferries and Fusa to Bergen.

- One more day. Four days from Hjelmeland to Bergen instead of three.
- The second day is the hardest south of Bergen: 79 km and about 1,900 m of climbing, with no shop on the way. Røldal, 5 km down from the junction with the E134, has campsites and a shop and splits it in two.
- The road from Sauda to Røldal is closed in winter and opens in May or June. The Røldal and Seljestad tunnels are closed to bikes: the route uses the old roads over Røldalsfjellet and through Seljestadjuvet, which are open in summer only.
- The Folgefonn and Jondal tunnels are closed to bikes, so the route goes round the peninsula by Utne.
- You lose Vindafjord, Halsnøy, Stord and Tysnes.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Hjelmeland – Sauda | 76 | 1230 | 2 | 1 |
| Sauda – Odda (Saudafjellet, Røldalsfjellet) | 79 | 1880 | 3 |  |
| Odda – Jondal (Sørfjorden, Utne) | 82 | 860 | 1 |  |
| Tørvikbygd – Bergen (boat from Jondal) | 96 | 1070 |  | 2 |

**Hjelmeland – Sauda**

- **Jøsenfjorden** (on the route). Crossed on the Hjelmeland–Nesvik ferry, with steep fjord walls to the east.
- **Erfjord and Sandsfjorden** (on the route). The road climbs between small fjords and crosses Sandsfjorden on a high bridge.
- **Svandalsfossen** (on the route). Waterfall of 180 m beside the road, with steps up along the spray.

**Sauda – Odda (Saudafjellet, Røldalsfjellet)**

- **Allmannajuvet** (on the route). Gorge of the old zinc mines with Peter Zumthor's museum buildings, 7 km above Sauda.
- **Saudafjellet** (on the route). A narrow national tourist road to 974 m, with little traffic.
- **The old road over Røldalsfjellet** (on the route). The old main road over the top at 1,066 m, instead of the tunnel.
- **Låtefossen** (on the route). Twin 165 m waterfall that crosses under the road bridge.

**Odda – Jondal (Sørfjorden, Utne)**

- **Buerbreen** (detour, +14 km return from Odda and a 3 h hike). An arm of the Folgefonna glacier at the head of a green valley.
- **Sørfjorden orchards** (on the route). The quiet west side of the fjord through fruit farms under Folgefonna.
- **Agatunet and Utne** (on the route). A cluster of old farmhouses at Aga, then Utne with its old hotel and the Hardanger folk museum.
- **Utne to Jondal** (on the route). Quiet tourist road round the tip of the Folgefonna peninsula, past Herand.

**Tørvikbygd – Bergen (boat from Jondal)**

- **The Hardangerfjord crossing** (on the route). Twenty minutes on the ferry from Jondal, with the Folgefonna peninsula behind.
- **Fusa** (on the route). Lake and forest country between two fjords, then the ferry from Venjaneset to Hatvik.
- **Bryggen, Bergen** (on the route). The Hanseatic wharf, UNESCO World Heritage, at the end of the stage.
- **Fløyen** (detour, funicular or a 1 h walk). View over the city, the seven mountains and the islands to the west.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Sauda – Odda (Saudafjellet, Røldalsfjellet) | [Øvre Sandvatnhytta](https://ut.no/hytte/101361) | Self-service cabin | 4.4 | 1010 | 8 | yes | Sauda Turlag |

### Rosendal and the Hardangerfjord

By Etne and the Skånevik ferry over a small mountain road to Rosendal and its Barony, then across the Hardangerfjord and through Fusa to Bergen.

- The same two days as the default. The three ferries sail often, and none can be booked.
- This is also the way round when the Utbjoa ferry of the default, with its few sailings, does not fit.
- The second day is 88 km with two ferries. Fusa Camping, by the Venjaneset quay, cuts it short.
- You lose Halsnøy, Stord and Tysnes.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Ølen – Rosendal (Skånevik ferry) | 68 | 980 | 1 | 1 |
| Rosendal – Bergen (Gjermundshamn, Fusa) | 88 | 950 |  | 2 |

**Ølen – Rosendal (Skånevik ferry)**

- **Skånevik** (on the route). White wooden village on the fjord, where the ferry leaves.
- **The Matre mountain road** (on the route). Quiet county road from the fjord over 362 m to Rosendal.
- **Baroniet Rosendal** (detour, +3 km return). Manor from 1665 with a rose garden under 1,400 m peaks, above the village.

**Rosendal – Bergen (Gjermundshamn, Fusa)**

- **Bondhusdalen** (detour, +54 km return from Rosendal, an extra day). A gravel road to Bondhusvatnet, a lake under an arm of the Folgefonna glacier.
- **The Hardangerfjord crossing** (on the route). Twenty minutes on the ferry from Årsnes to Gjermundshamn, with the Folgefonna peninsula behind.
- **Bryggen, Bergen** (on the route). The Hanseatic wharf, UNESCO World Heritage, at the end of the stage.
- **Fløyen** (detour, funicular or a 1 h walk). View over the city, the seven mountains and the islands to the west.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Ølen – Rosendal (Skånevik ferry) | [Olabu](https://ut.no/hytte/3.1866/) | Self-service cabin | 4.8 | 467 | 4 | yes | Haugesund Turistforening |
| Ølen – Rosendal (Skånevik ferry) | [Olalia fjellstove](https://ut.no/hytte/olalihytta) | Self-service cabin | 4.8 | 467 | 60 | yes | Haugesund Turistforening |

### Sognefjord, Balestrand and Gaularfjellet

Along the north shore of Sognefjord to Nordeide, an hour on the express boat to Balestrand, then the Gaularfjellet tourist road over the mountain to Førde.

- One more day.
- The first day ends on the express boat from Nordeide to Balestrand, about an hour, past the Høyanger tunnel, which is closed to bikes. The timetable from May 2027 has two boats a day, late in the morning and in the evening. Whether bikes can be booked on it is not confirmed: ask before you leave Bergen.
- If the boat is missed, there is a road with no boat from Vadheim by Sande and Viksdalen to the Gaularfjellet road at Eldalsosen, 53 km. It leaves out Balestrand and the steep side of the mountain.
- The climb from Vetlefjorden is the steep side of Gaularfjellet: 670 m in 12 km. No shop on the mountain.
- You lose Dale and the outer coast of Sunnfjord.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Rutledal – Balestrand (Sognefjord) | 70 | 920 |  | 2 |
| Balestrand – Førde (Gaularfjellet) | 105 | 1470 | 2 |  |

**Rutledal – Balestrand (Sognefjord)**

- **Sognefjorden crossing** (on the route). The ferry crosses the outer fjord, 205 km from its head at Skjolden.
- **The north shore of Sognefjord** (on the route). Norway's longest fjord, followed from its mouth to Nordeide.
- **Balestrand** (on the route). Fjord village in the middle of Sognefjord, reached on the evening boat.

**Balestrand – Førde (Gaularfjellet)**

- **Utsikten** (on the route). Viewing platform over the hairpins, 700 m above Vetlefjorden.
- **Likholefossen** (on the route). Waterfall with a footbridge over the cascades, by the road.
- **Rørvikfjellet** (on the route). Second pass at 545 m, with hairpins down to the Holsen lakes.
- **Huldefossen** (detour, +16 km return from Førde). 90 m waterfall at Mo, east of Førde.

### Vestkapp and Stadlandet

A day loop from Åheim out the Stad peninsula to Vestkapp, the plateau almost 500 m above the stormiest corner of the coast, and down to the beach at Ervik.

- One more day: a loop of 89 km and 1,260 m of climbing that can be ridden without the luggage.
- Open to the wind the whole way, and the last climb to the plateau averages 11 %. In fog there is nothing to see.
- Shop and fuel at Leikanger. Vestkapp Camping lies on the road 2 km before the top, with tent pitches and a small shop.
- Work on the Stad ship tunnel starts in January 2027 at Kjøde, which the loop passes twice. Check for closures of the road before you ride.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Svelgen – Åheim (Nordfjord) | 73 | 940 |  | 1 |
| Åheim – Åheim (Vestkapp and back) | 89 | 1270 |  |  |

**Svelgen – Åheim (Nordfjord)**

- **Ålfoten** (on the route). Fjord village under the glacier, on a quiet road along the south shore of Nordfjord.
- **Nordfjorden crossing** (on the route). Isane–Stårheim ferry across the outer Nordfjord.
- **Hornelen** (detour, +50 km return on Rv15 towards Måløy for the view). Europe's highest sea cliff, 860 m straight out of the fjord.
- **Vestkapp, Stad** (detour, +80 km return from Åheim). Plateau 496 m above the sea at the tip of Stad, the stormiest headland on the coast. Hoddevik surf beach is on the way.

**Åheim – Åheim (Vestkapp and back)**

- **Vestkapp** (on the route). The Kjerringa plateau almost 500 m straight above the Stad sea. The last 3 km climb 350 m.
- **Ervik** (on the route). Sand beach facing the open sea, at the end of the road below Vestkapp.
- **Hoddevik** (detour, +29 km return with 575 m of climbing each way). Surf beach in a closed bowl of mountains.
- **Selja monastery** (detour, +21 km return from Kjøde, and a boat from Selje). Ruins of a monastery from about 1100 on the island of Selja.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Svelgen – Åheim (Nordfjord) | Knekkevasshytta | Cabin, type not recorded | 0.5 |  |  |  |  |

### Runde, the bird island

Out to Runde, the largest seabird cliff in southern Norway, for a night among the puffins, and on to Ålesund the next day.

- One more day: the day from Åheim to Ålesund is split in two, with a night on Runde.
- The puffins come in to the cliffs in the evening, so sleeping on the island is the point. They leave during August.
- Runde is a spur of 26 km from Dragsund, ridden out and back, on the outer coast and open to the wind.
- Stay on the marked paths: the bird reserves are closed from 15 March to 31 August.
- Shops in Fosnavåg and Ulsteinvik, nothing certain on Runde. Whether the campsite at Goksøyr takes tents in 2027 is not confirmed.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Åheim – Runde | 83 | 890 |  | 1 |
| Runde – Ålesund | 80 | 640 |  | 1 |

**Åheim – Runde**

- **Vanylvsfjorden** (on the route). Fjord road with the Stad peninsula across the water.
- **Runde miljøsenter** (on the route). Environment centre with an exhibition and rooms, by the road just after the bridge.
- **Lundeura, Runde** (on the route). The puffin colony on the west cliffs, 2 km and 300 m up on the marked path from Goksøyr. Best after six in the evening.

**Runde – Ålesund**

- **Sunnmøre Alps** (on the route). Seen from the Hareid–Sulesund ferry: sharp peaks rising straight from the fjords.
- **Ålesund and Aksla** (on the route). Art Nouveau town rebuilt after the fire of 1904. 418 steps lead up Aksla for the view.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Runde – Ålesund | [Runde fyr](https://ut.no/hytte/runde-fyr) | Self-service cabin | 2.2 |  | 24 | yes | Ålesund-Sunnmøre Turistforening |

### Hjørundfjord, Geiranger and Trollstigen

From Ålesund by ferries through the Hjørundfjord and over Norangsdalen to Hellesylt, by boat up Geirangerfjord, then Ørnevegen and Trollstigen to Åndalsnes, and by Molde back to the coast at Bud.

- Two more days: four stages from Ålesund to Bud instead of two.
- The first day hangs on the small boat from Standal to Sæbø, which sails two or three times a day. On some sailings it goes on to Sæbø only when asked an hour ahead: phone the boat the day before. If it does not fit, the road round by Ørsta and Bondalen is 47 km longer.
- The car ferry from Hellesylt to Geiranger sails in summer only. Who sails it in 2027, and when, was not settled in December 2026. Check before you leave Ålesund. Without it Geiranger is an out-and-back over Ørnevegen from Eidsdal.
- The second day is 85 km and 1,660 m of climbing after an hour on the boat. Valldal, 30 km from Geiranger, splits it in two.
- Trollstigen is closed in winter, and it can close at short notice after rockfall.
- West of Åndalsnes the main road runs through tunnels that are closed to bikes, and the old road round the first of them is blocked. The route takes the Åfarnes–Sølsnes ferry and rides round the head of Fannefjorden to Molde. Molde to Bud is then a short day of 47 km.
- You lose Brattvåg, the Dryna ferry and Midsund.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Ålesund – Hellesylt (Hjørundfjord) | 65 | 640 | 1 | 2 |
| Geiranger – Åndalsnes (boat from Hellesylt) | 85 | 1660 | 1 | 2 |
| Åndalsnes – Molde | 92 | 810 |  | 1 |
| Molde – Bud | 47 | 370 |  |  |

**Ålesund – Hellesylt (Hjørundfjord)**

- **Hjørundfjorden** (on the route). Fjord between the Sunnmøre Alps, crossed on the small ferry that calls at roadless Trandal.
- **Norangsdalen** (on the route). Narrow valley from Øye to Hellesylt under 1,500 m walls. The pass is at 329 m, and there are no tunnels.

**Geiranger – Åndalsnes (boat from Hellesylt)**

- **Geirangerfjorden by ferry** (on the route). UNESCO World Heritage fjord. About an hour on the car ferry, past the Seven Sisters and Suitor waterfalls.
- **Ørnesvingen** (on the route). Top of the eleven Eagle Road hairpins, with the widest view of the fjord.
- **Gudbrandsjuvet** (on the route). Walkways over a 25 m deep slot gorge in Valldalen.
- **Trollstigen** (on the route). Eleven hairpins at 9 % past Stigfossen waterfall, under the peaks Kongen, Dronninga and Bispen. You ride it downhill.
- **Trollveggen** (detour, +20 km return from Åndalsnes). Europe's tallest vertical rock face, 1,000 m of the 1,700 m wall is sheer.

**Åndalsnes – Molde**

- **Romsdalsfjorden** (on the route). Crossed on the Åfarnes–Sølsnes ferry, with the Romsdal Alps behind.
- **Fannefjorden** (on the route). Round the head of the fjord by Kleive and Hjelset, because the tunnel under it is closed to bikes.
- **Varden, Molde** (detour, +8 km return, 400 m climb). The Molde panorama: 222 snow-capped peaks across the fjord.

**Molde – Bud**

- **Bud and Hustadvika** (on the route). Fishing village on one of the most exposed stretches of the Norwegian coast.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Ålesund – Hellesylt (Hjørundfjord) | [Patchellhytta](https://ut.no/hytte/patchellhytta) | Self-service cabin | 2.9 | 818 | 50 | yes | Ålesund-Sunnmøre Turistforening |
| Ålesund – Hellesylt (Hjørundfjord) | [Standalhytta](https://ut.no/hytte/standalhytta) | No-service cabin | 4.4 | 396 | 10 | yes |  |
| Åndalsnes – Molde | [Skorgedalsbu](https://ut.no/hytte/skorgedalsbu) | Self-service cabin | 2.6 |  | 15 |  | Molde og Romsdals Turistforening |
| Åndalsnes – Molde | [Herjevassbu](https://ut.no/hytte/10914923) | No-service cabin | 4.4 |  | 5 | yes | DNT Romsdal |
| Molde – Bud | [Feskarbu](https://ut.no/hytte/feskarbu) | No-service cabin | 4.6 | 275 | 4 | yes | Molde og Romsdals Turistforening |

### The north shore of Trondheimsfjorden

By boat from Trondheim to Vanvikan, then the quiet road along the north shore by Leksvik and Mosvik, over the Skarnsund bridge and through Inderøy to Steinkjer.

- The same day, 28 km shorter, on a quiet road instead of the E6 corridor. National cycle route 1 goes this way.
- It starts with the express boat from Trondheim to Vanvikan, 25 minutes. Bikes travel free but are not given a place when the boat is full. If it is, the car ferry from Flakk to Rørvik makes the day 128 km.
- The hilly part is Leksvik to Mosvik: 570 m of climbing in 37 km. Shops at Vanvikan, Leksvik, Mosvik and Straumen.
- You lose Stjørdal, Levanger and Verdal.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Trondheim – Steinkjer (north shore) | 108 | 1180 |  | 1 |

**Trondheim – Steinkjer (north shore)**

- **Leksvik to Mosvik** (on the route). 37 km above the fjord on a road with a few hundred cars a day.
- **Skarnsundbrua** (on the route). Cable-stayed bridge a kilometre long across the sound between Mosvik and Inderøy.
- **Straumen, Inderøy** (on the route). Village at the tidal stream, then the farmland of Inderøy on to Steinkjer.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Trondheim – Steinkjer (north shore) | [Svarttjønnbua](https://ut.no/hytte/svarttjoennbua) | No-service cabin | 4.4 | 205 | 6 | yes | Nord-Trøndelag Turistforening |

### Leka and the coast road by Gravvik

From the Lund ferry by Kolvereid and the coast road past Gravvik to the island of Leka, round it, and back to Fv17 at the Holm ferry.

- One more day. National cycle route 1 goes this way, not by Foldereid.
- The ring round Leka is 28 km. The red and yellow hills on its west side are a piece of ocean floor.
- The last day is 93 km with two ferries.
- Shops in Kolvereid, at Naustbukta on the coast road, on Leka and at Bogen. Campsites in Kolvereid, on Leka and near Hålop.
- You lose Salsvatnet and Foldafjorden.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Namsos – Kolvereid | 68 | 810 | 1 | 1 |
| Kolvereid – Leka | 84 | 860 |  | 1 |
| Leka – Brønnøysund | 93 | 550 |  | 2 |

**Namsos – Kolvereid**

- **The Lund ferry** (on the route). Twenty-five minutes across the fjord to Hofles, where the coast road turns off towards Kolvereid.

**Kolvereid – Leka**

- **The coast road by Gravvik** (on the route). 53 km of coast road with very little traffic.
- **Herlaugshaugen** (on the route). One of Norway's largest burial mounds, at Skei beside the ferry.
- **The Leka ring** (on the route). 28 km round the island. The red and yellow hills on the west side are a piece of ocean floor, Norway's geological national monument.

**Leka – Brønnøysund**

- **Bindalsfjorden and the Helgeland coast** (on the route). From here the route runs between the sea and steep granite mountains.
- **Torghatten** (detour, +30 km return from Brønnøysund and a 30 min walk). The mountain with a 160 m long hole straight through it.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Leka – Brønnøysund | Holandsbua | Cabin, type not recorded | 3.9 |  |  |  | DNT Sør-Helgeland |

### Vega, Herøy and Dønna

Out to the World Heritage islands of Vega, on by ferry to Tjøtta, then island to island over Herøy and Dønna into Sandnessjøen. Flat, quiet roads and four ferries.

- One more day. Bikes travel free on these ferries, and nothing can be booked.
- Igerøy–Tjøtta is the boat to plan around: about four a day on weekdays and two on Saturday. Miss the morning one and Herøy and Dønna no longer fit that day. The default road from Tjøtta still reaches Sandnessjøen.
- Shops at Gladstad on Vega, on Herøy and at the Bjørn quay on Dønna. Campsites on Vega and Herøy, none mapped on Dønna.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Brønnøysund – Vega | 45 | 130 |  | 1 |
| Vega – Sandnessjøen (Herøy, Dønna) | 67 | 300 | 1 | 3 |

**Brønnøysund – Vega**

- **Torghatten** (detour, +29 km return from Brønnøysund and a 30 min walk). The mountain with a hole straight through it. Fits before the ferry if you start early.
- **Vega World Heritage Centre** (on the route). On Gardsøy at Nes: the story of the eider-down islands, on UNESCO's list since 2004.

**Vega – Sandnessjøen (Herøy, Dønna)**

- **Alstahaug church and the Petter Dass museum** (on the route). Medieval church and the museum of the poet-priest, 400 m off the road between Tjøtta and Søvik.
- **Herøy church** (on the route). Stone church from the 12th century, called the Helgeland cathedral, 1 km from the ferry quay.
- **De syv søstre from the sea side** (on the route). The Seven Sisters seen whole across the sound from Herøy and Dønna.

### Lovund, the puffin island

Splits the long day to Jektvik with a night on Lovund, up to two hours out to sea by ferry from Stokkvågen, where puffins nest by the thousand under Lovundfjellet.

- One more day. The road is the same as on the default.
- The first day is 100 km with 930 m of climbing, and it ends on the ferry from Stokkvågen, which sails three to five times a day. Plan the day around the afternoon boat.
- The puffins come in April and leave during August. Early in August they should still be there.
- Lovund has a shop and a hotel. Whether tents are welcome is not confirmed. Nesna is the last shop before the ferry.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Sandnessjøen – Lovund | 100 | 930 |  | 2 |
| Stokkvågen – Jektvik (boat from Lovund) | 24 | 240 |  | 2 |

**Sandnessjøen – Lovund**

- **Among the Lurøy islands** (on the route). Up to two hours on the car ferry, which calls at small islands on request on the way out.
- **Lundeura on Lovund** (on the route). Puffins by the thousand nest in the scree under Lovundfjellet, 15 minutes' walk from the village. They come ashore in the evening.

**Stokkvågen – Jektvik (boat from Lovund)**

- **Arctic Circle** (on the route). Crossed on the Kilboghamn–Jektvik ferry. A globe on the shore marks the line.

### Engabreen: the boat to Svartisen

The same day with a 10 km run up Holandsfjorden to the Braset viewpoint and a small boat across to the foot of the Svartisen glacier, which the default never sees.

- The same day, 26 km longer, with two more boats: a full day that has to be planned by the clock.
- The glacier boat from Holandsvika is a small summer service, from about late May to early September. In 2026 it sailed about every hour in the daytime from mid-June to mid-August, and four or five times a day before and after. Bikes go for a fee.
- From the quay a gravel road follows the glacier lake for 3 km. A path over rock leads on to the ice.
- The ferry from Vassdalsvik to Ørnes is the one that must not be missed: few sailings, and the last one is in the late afternoon on Saturdays.
- Without the boat, the Braset viewpoint alone is 9 km each way from Halsa.
- Tents are used at the glacier, where there is a café in season, and there is a campsite by the Forøy quay.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Jektvik – Ørnes (Engabreen) | 82 | 860 | 4 | 4 |

**Jektvik – Ørnes (Engabreen)**

- **Braset** (on the route). Viewpoint facing the Engabreen glacier across the fjord. The ice comes down to about 100 m above the sea.
- **Engabreen and the glacier lake** (on the route). A gravel road from the boat quay along the lake, with a café in season. A path over rock leads on to the ice.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Jektvik – Ørnes (Engabreen) | [Tåkeheimen](https://ut.no/hytte/taakeheimen) | No-service cabin | 4.3 | 1073 | 11 | yes | Bodø og Omegns Turistforening |

### Lofoten's outer side

The dead-end roads to Nusfjord, Haukland and Uttakleiv, Unstad and Eggum, then the north coast of Vestvågøy and Gimsøya: the beaches and villages that face the open sea.

- One more day: three days across Lofoten instead of two.
- Tents: an organised area at Uttakleiv, a paid field at Eggum, a campsite at Hov on Gimsøya. Camping at Haukland is forbidden. Rules and fees change from year to year.
- The last day is 117 km. Without the round by Hov it is 13 km shorter.
- From Unstad to Eggum the route goes round by the road at Bøstad, 21 km. The coast between them is a footpath.
- The E10 is busy in July. This line uses it from Moskenes to Napp, as the default does, and for 11 km east of Limstrandstraumen. Ride those early or late.
- The Nappstraum tunnel is closed to bikes while it is rebuilt, until December 2027. Cyclists are driven through at set times. Check them before the day.
- You lose the Valberg road on the south side of Vestvågøy.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Moskenes – Uttakleiv (Nusfjord) | 89 | 760 | 4 | 1 |
| Uttakleiv – Eggum (Unstad) | 55 | 460 | 4 |  |
| Eggum – Svolvær (Gimsøya) | 113 | 660 |  |  |

**Moskenes – Uttakleiv (Nusfjord)**

- **Å and Reine** (on the route). The classic Lofoten picture. Red fishing cabins under vertical granite peaks.
- **Reinebringen** (detour, 2 h return on stone steps). 448 m viewpoint over Reinefjorden.
- **Ramberg beach** (on the route). Wide white beach right beside the E10.
- **Nusfjord** (on the route). Preserved fishing village in a rock inlet, 6 km down a dead-end road.
- **Haukland and Uttakleiv** (on the route). Two white beaches side by side. Uttakleiv faces north-west, into the evening sun.

**Uttakleiv – Eggum (Unstad)**

- **Unstad** (on the route). Surf beach in a bowl of mountains, reached through two short tunnels.
- **Lofotr Viking Museum, Borg** (on the route). Rebuilt chieftain's longhouse, 83 m long, beside the road.
- **Eggum** (on the route). Hamlet on the outer coast with a wartime radar fort and open sea to the north.

**Eggum – Svolvær (Gimsøya)**

- **Hov, Gimsøya** (on the route). Flat north shore with a beach and an open horizon.
- **Henningsvær** (on the route). Fishing village spread over small islands under Vågakallen.
- **Trollfjorden** (detour, boat from Svolvær, 3 h). Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Moskenes – Uttakleiv (Nusfjord) | [Munkebu](https://ut.no/hytte/munkebu) | No-service cabin | 3.0 | 410 | 15 | yes | Lofoten Turlag |
| Moskenes – Uttakleiv (Nusfjord) | [Selfjordhytta](https://ut.no/hytte/10445/selfjordhytta) | No-service cabin | 4.0 | 30 | 9 | yes | Lofoten Turlag |

### Nyksund and Stø

Out to the north-west corner of Vesterålen: the gravel coast road to the fishing village of Nyksund, abandoned and rebuilt, and Stø at the end of the road.

- Two more days, out and back from Sortland.
- The last 10 km to Nyksund are gravel, along the open sea.
- Shops in Myre, none found in Nyksund or Stø. Guesthouses in Nyksund, a campsite that takes tents 3 km south of Myre.
- Without Stø the second day is 59 km. There is no boat from here to Andøya, so the way on is back through Sortland.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Svolvær – Sortland | 117 | 450 |  | 1 |
| Sortland – Nyksund | 54 | 320 | 10 |  |
| Nyksund – Sortland (Stø) | 88 | 500 | 10 |  |

**Svolvær – Sortland**

- **Austnesfjorden** (on the route). Viewpoint over the fjord and the Sildpollnes chapel.
- **Laukvik and the outer coast** (on the route). The quiet north side of Austvågøya, open to the midnight sun.
- **Møysalen from Hadseløya** (on the route). View across to the 1,262 m peak, the highest in Vesterålen.

**Sortland – Nyksund**

- **The Nyksund road** (on the route). 10 km of gravel along the shore from Høydal, with nothing between you and the open sea.
- **Nyksund** (on the route). Fishing village abandoned in the 1970s and rebuilt by newcomers, on two islets joined by a breakwater.

**Nyksund – Sortland (Stø)**

- **Stø** (on the route). Harbour at the northern tip of Langøya. Whale and seal boats leave from here.

### Gjesvær and the bird cliffs

A night at Skipsfjorden above Honningsvåg, then out to the fishing village of Gjesvær for the boat to the bird islands, and Nordkapp in the evening.

- One more day: the hard last stage is split in two, and both days are shorter.
- The bird boat from Gjesvær must be booked. In the timetable seen in December 2026 it sails until 25 August, once a day at 11:45 from 11 August. It does not sail in heavy swell.
- From the campsite at Skipsfjorden it is 27 km and about 400 m of climbing to Gjesvær, so leave by 08:30 for the 11:45 boat.
- The road to Gjesvær climbs to 300 m and is open to the wind. Shops in Honningsvåg. The shop in Gjesvær is open for a few hours in the middle of the day, and not on Sundays.
- By late August most puffins have left. Gannets and sea eagles stay.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Repvåg – Skipsfjorden | 67 | 610 |  |  |
| Skipsfjorden – Nordkapp (Gjesvær) | 67 | 1210 |  |  |

**Repvåg – Skipsfjorden**

- **Porsangerfjorden** (on the route). Along the fjord under layered slate cliffs, then under the sound to Magerøya, the island of Nordkapp.
- **Honningsvåg** (on the route). The last town, with shops and the quay of the coastal ship.

**Skipsfjorden – Nordkapp (Gjesvær)**

- **Gjesvær** (on the route). Fishing village at the end of a 20 km road over the bare plateau of Magerøya.
- **Gjesværstappan by boat** (detour, boat from Gjesvær, booked ahead). Bird islands with puffins, one of Norway's largest gannet colonies and sea eagles overhead.
- **Nordkapp plateau** (on the route). The 307 m cliff at 71°10'N and the end of the road.
- **Knivskjellodden** (detour, 18 km return hike, 5–6 h). The true northernmost point of the island, 1.5 km further north than Nordkapp.

### Bodø–Moskenes: the coastal ship to Stamsund

The daily coastal ship from Bodø to Stamsund instead of the ferry to Moskenes, a short evening ride, and the Valberg road to Svolvær the next day.

- For when the ferry to Moskenes is full or does not sail. The coastal ship leaves Bodø every day in the afternoon and is in Stamsund about four hours later. The same two days as the default.
- Book a deck passage and add the bike. Which company sails depends on the date. On a day when Havila sails, ask when you book whether bikes are unloaded at Stamsund. If they are not, stay on board to Svolvær.
- First try the ferry itself: bikes travel free as foot passengers but can be left behind in July. A small number of guaranteed places is sold for each departure until the evening before.
- Stamsund has a hostel and two shops. Lofoten Camp Storfjord is 8 km on, beside the road to Svolvær.
- You lose Å, Reine, Ramberg and Leknes.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Stamsund – Storfjord (coastal ship from Bodø) | 8 | 60 |  | 1 |
| Storfjord – Svolvær | 90 | 410 |  |  |

**Stamsund – Storfjord (coastal ship from Bodø)**

- **Stamsund** (on the route). Fishing village with a hostel and two shops, where the coastal ship lands.

**Storfjord – Svolvær**

- **Gimsøy** (on the route). Flat island with open sea views and marshland.
- **Henningsvær** (on the route). Fishing village spread over small islands under Vågakallen.
- **Trollfjorden** (detour, boat from Svolvær, 3 h). Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.

### Andenes–Gryllefjord: by Harstad, from Sortland

A quiet road and the Flesnes ferry to Harstad, a morning boat to Finnsnes, then across Senja to the tourist route and Botnhamn.

- For when you know in Sortland that the ferry from Andenes will not sail. The same number of days, and Andøya is lost.
- From Harstad two boats go to Finnsnes in the morning: the express boat, which takes bikes only when there is room, and the coastal ship, which sails every day and takes a booked bike.
- The day on Senja is 100 km with 1,100 m of climbing after the boat. The straight road from Finnsnes by Gibostad to Botnhamn is 55 km.
- The express boat also goes on to Tromsø, three hours from Harstad, if Senja has to be left out.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Sortland – Harstad | 71 | 540 |  | 2 |
| Finnsnes – Botnhamn (boat from Harstad) | 96 | 990 | 2 | 1 |

**Sortland – Harstad**

- **Kvæfjord** (on the route). Green farming fjord west of Harstad, on a road with little traffic.
- **Trondenes church** (detour, +6 km return from the quay in Harstad). Medieval stone church on a headland north of the town.

**Finnsnes – Botnhamn (boat from Harstad)**

- **Bergsbotn** (on the route). 44 m viewing platform over Bergsfjorden.
- **Tungeneset** (on the route). Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'.
- **Ersfjordstranda** (on the route). White beach at the head of a steep-sided fjord.
- **Segla** (detour, +24 km return to Fjordgård and a 3 h hike). The 639 m sail-shaped peak that drops vertically into Mefjorden.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Sortland – Harstad | [Grønnkollen](https://ut.no/hytte/groennkollen) | No-service cabin | 2.2 | 220 | 17 | yes | Harstad Turlag |
| Sortland – Harstad | [Maistua](https://ut.no/hytte/maistua) | No-service cabin | 4.5 | 320 | 4 | yes | Harstad Turlag |
| Sortland – Harstad | [Fossestua](https://ut.no/hytte/fossestua) | No-service cabin | 4.9 | 20 | 8 | yes | Harstad Turlag |
| Finnsnes – Botnhamn (boat from Harstad) | [Senjabu](https://ut.no/hytte/10971/senjabu) | No-service cabin | 0.2 |  | 8 | yes | Troms Turlag |

### Andenes–Gryllefjord: the coastal ship, from Andenes

Back down the east coast of Andøya to Risøyhamn, the northbound coastal ship to Finnsnes, then across Senja to the tourist route and Botnhamn.

- For when the ferry is cancelled while you stand in Andenes. One more day.
- Wait first if tomorrow looks better: in high summer the ferry sails three times a day.
- The ship leaves Risøyhamn very early in the morning and is in Finnsnes before noon. Ride down in the evening, 52 flat km, and wait at the quay. Book a deck passage and add the bike.
- Look up which company sails that morning. Hurtigruten takes bikes at every port. On a Havila day, phone and have the loading of bikes at Risøyhamn confirmed before you ride down, or wait for the next ship.
- The day on Senja is 100 km with 1,100 m of climbing after the ship. The straight road from Finnsnes by Gibostad to Botnhamn is 55 km.
- Shops at Dverberg and Risøyhamn.

| Stage | km | Climb m | Gravel km | Ferries |
|---|--:|--:|--:|--:|
| Andenes – Risøyhamn | 53 | 80 |  |  |
| Finnsnes – Botnhamn (coastal ship from Risøyhamn) | 96 | 990 | 2 | 1 |

**Andenes – Risøyhamn**

- **The east coast of Andøya** (on the route). Flat road along Andfjorden through Dverberg, the side of the island the default does not ride.

**Finnsnes – Botnhamn (coastal ship from Risøyhamn)**

- **Bergsbotn** (on the route). 44 m viewing platform over Bergsfjorden.
- **Tungeneset** (on the route). Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'.
- **Ersfjordstranda** (on the route). White beach at the head of a steep-sided fjord.
- **Segla** (detour, +24 km return to Fjordgård and a 3 h hike). The 639 m sail-shaped peak that drops vertically into Mefjorden.

Backup cabins:

| Stage | Cabin | Type | Off track km | Altitude m | Beds | DNT key | Run by |
|---|---|---|--:|--:|--:|:-:|---|
| Finnsnes – Botnhamn (coastal ship from Risøyhamn) | [Senjabu](https://ut.no/hytte/10971/senjabu) | No-service cabin | 0.2 |  | 8 | yes | Troms Turlag |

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

A switch that moves the route onto gravel roads wherever that makes sense. It also applies to any alternative route that is switched on.

With no alternative switched on: 184 km gravel instead of 97 km, +21 km, +930 m climbing, the same number of days. GPX in [variants/gravel.gpx](variants/gravel.gpx).

- A stretch is moved onto gravel only where that adds at least 3 km of gravel for at most 15 % more distance, and never onto hiking paths or extra boats. Elsewhere the route is unchanged.
- On the mountain route, gravel mode takes four days on mountain gravel roads between Tyin and Dombås: Slettefjellvegen, Jotunheimvegen, Murudalen and Slådalsvegen. You lose Tindevegen, Sognefjellet and Lom. With the Nigardsbreen or Geiranger option switched on these four days are not used, because those need Sognefjellet or Lom.
- Gravel mode works together with the alternative routes. Each of them has its own gravel version.
- Jotunheimvegen, Slettefjellvegen and Slådalsvegen are summer toll roads and normally open in late June. Check before leaving.
- Gravel days are slower. Count on 15 to 25 % less distance per hour than on asphalt.
- Surfaces come from OpenStreetMap tags and are not checked on the ground. Forest roads can be rough or gated.

Stages of the default route that change in gravel mode:

| Stage | km | Climb m | Gravel km | Without gravel mode |
|---|--:|--:|--:|--:|
| 3. Kragerø – Arendal | 83 | 980 | 3 | 81 km, 0 km gravel |
| 4. Arendal – Mandal | 123 | 1180 | 10 | 125 km, 3 km gravel |
| 6. Lindesnes fyr – Flekkefjord | 91 | 1690 | 22 | 90 km, 16 km gravel |
| 7. Flekkefjord – Egersund (Jøssingfjord) | 68 | 1220 | 6 | 68 km, 0 km gravel |
| 20. Bud – Batnfjordsøra (Atlantic Road) | 94 | 520 | 8 | 94 km, 0 km gravel |
| 23. Krokstadøra – Trondheim | 91 | 860 | 12 | 82 km, 4 km gravel |
| 25. Steinkjer – Namsos | 98 | 1200 | 29 | 92 km, 1 km gravel |
| 26. Namsos – Foldereid | 105 | 1250 | 5 | 105 km, 1 km gravel |
| 27. Foldereid – Brønnøysund | 96 | 670 | 6 | 92 km, 0 km gravel |
| 35. Sortland – Andenes | 114 | 350 | 11 | 112 km, 0 km gravel |

On the alternative **Over the mountains**, gravel mode also replaces its stages 10–12 (Tyinkrysset to Dombås) with four days on mountain gravel roads:

| Stage | km | Climb m | Gravel km |
|---|--:|--:|--:|
| Tyinkrysset – Beitostølen (Slettefjell) | 55 | 1240 | 29 |
| Beitostølen – Skåbu (Jotunheimvegen) | 76 | 970 | 53 |
| Skåbu – Vågåmo (Murudalen) | 69 | 870 | 44 |
| Vågåmo – Dombås (Slådalsvegen) | 48 | 1100 | 28 |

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

| Alternative | Gravel km | Gravel km in gravel mode | Distance change | Stages rerouted | GPX |
|---|--:|--:|--:|--:|---|
| Over the mountains | 210 | 330 | +1 km | 2, and four gravel days in place of three stages (+1 day) | [variants/mountains-gravel.gpx](variants/mountains-gravel.gpx) |
| Up Lysefjord to Setesdal | 28 | 44 | +4 km | 3 | [variants/lysefjord-gravel.gpx](variants/lysefjord-gravel.gpx) |
| Nigardsbreen and Jostedalen | 8 | 12 | +1 km | 1 | [variants/nigardsbreen-gravel.gpx](variants/nigardsbreen-gravel.gpx) |
| Geiranger, Trollstigen and the Atlantic Road | 49 | 71 | +1 km | 2 | [variants/geiranger-gravel.gpx](variants/geiranger-gravel.gpx) |
| Farsund and Lista | 26 | 36 | +1 km | 1 | [variants/lista-gravel.gpx](variants/lista-gravel.gpx) |
| Lysefjord and Lysevegen | 1 | 1 | ±0 km | 0 | same track |
| Sauda, Røldal and the Hardangerfjord | 6 | 6 | ±0 km | 0 | same track |
| Rosendal and the Hardangerfjord | 1 | 1 | ±0 km | 0 | same track |
| Sognefjord, Balestrand and Gaularfjellet | 2 | 2 | ±0 km | 0 | same track |
| Vestkapp and Stadlandet | 0 | 0 | ±0 km | 0 | same track |
| Runde, the bird island | 0 | 0 | ±0 km | 0 | same track |
| Hjørundfjord, Geiranger and Trollstigen | 2 | 2 | ±0 km | 0 | same track |
| The north shore of Trondheimsfjorden | 0 | 26 | −4 km | 1 | [variants/northshore-gravel.gpx](variants/northshore-gravel.gpx) |
| Leka and the coast road by Gravvik | 1 | 11 | +4 km | 2 | [variants/leka-gravel.gpx](variants/leka-gravel.gpx) |
| Vega, Herøy and Dønna | 1 | 1 | ±0 km | 0 | same track |
| Lovund, the puffin island | 1 | 1 | ±0 km | 0 | same track |
| Engabreen: the boat to Svartisen | 4 | 4 | ±0 km | 0 | same track |
| Lofoten's outer side | 8 | 11 | ±0 km | 1 | [variants/lofoten-gravel.gpx](variants/lofoten-gravel.gpx) |
| Nyksund and Stø | 21 | 21 | ±0 km | 0 | same track |
| Gjesvær and the bird cliffs | 0 | 0 | ±0 km | 0 | same track |
| Bodø–Moskenes: the coastal ship to Stamsund | 0 | 0 | ±0 km | 0 | same track |
| Andenes–Gryllefjord: by Harstad, from Sortland | 2 | 2 | ±0 km | 0 | same track |
| Andenes–Gryllefjord: the coastal ship, from Andenes | 2 | 2 | ±0 km | 0 | same track |
| Havøysund | 0 | 0 | ±0 km | 0 | same track |

<!-- VARIANTS:END -->

<!-- LANDMARKS:START -->
## Landmarks and detours by stage

**On the route** needs no extra riding. **Detour** leaves the track, with the added distance or time in brackets. All of them are marked in the [app](app/).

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

### 6. Lindesnes fyr – Flekkefjord

- **Lyngdalsfjorden and Kvinesheia** (on the route). Fjord arms and forested ridges. The hilliest part of the south coast.
- **Lista** (detour, +45 km). Flat, windswept peninsula with long sand beaches, a lighthouse and a major bird migration site.
- **Fedafjorden** (on the route). Narrow fjord crossed high above the water before the drop to Flekkefjord.

### 7. Flekkefjord – Egersund (Jøssingfjord)

- **Brufjell potholes** (detour, 3 h hike from Roligheten near Åna-Sira). Giant potholes ground into a sea cliff by Ice Age waves. Chains on the last steep section.
- **Jøssingfjord and Helleren** (on the route). Sheer-walled fjord where two old houses sit under a huge rock overhang.
- **Magma Geopark coast** (on the route). Fv44 winds through bare, pale anorthosite hills, the same rock as the Moon's highlands.
- **Eigerøy lighthouse** (detour, +16 km return and a 30 min walk). Cast-iron lighthouse on the open North Sea.

### 8. Egersund – Lauvvik (Jæren coast)

- **Jæren beaches** (on the route). Norway's flattest coast. Sand beaches, dunes and stone walls for 60 km.
- **Orrestranda** (detour, +8 km return). The longest sand beach in Norway, 5 km of dunes.
- **Gamle Stavanger** (detour, +30 km return from Sandnes). Old town of white wooden houses above the harbour. The last city before Bergen.

### 9. Lauvvik – Hjelmeland (Ryfylke)

- **Høgsfjorden** (on the route). Ten-minute ferry across the mouth of Lysefjord.
- **Preikestolen** (detour, +18 km return from Jørpeland and a 4 h hike). The flat rock platform 604 m straight above Lysefjord. Needs most of a day.
- **Tysdalsvatnet** (on the route). Narrow lake under steep rock walls on the road to Årdal.
- **Ryfylke fjord country** (on the route). Orchards, fjord arms and smooth granite domes on the national tourist route.

### 10. Hjelmeland – Ølen

- **Jøsenfjorden** (on the route). Crossed on the Hjelmeland–Nesvik ferry, with steep fjord walls to the east.
- **Erfjord and Sandsfjorden** (on the route). Fv13 climbs between small fjords and crosses Sandsfjorden on a high bridge.
- **Sandsfossen** (detour, +10 km return). Salmon waterfall at the mouth of the Suldalslågen river, with an underwater viewing window.
- **Vindafjorden** (on the route). Fv46 follows the fjord shore through Vikedal and Sandeid.

### 11. Ølen – Våge (Halsnøy, Stord, Tysnes)

- **Langfoss** (detour, +95 km return from Ølen on E134). 612 m waterfall running straight into Åkrafjorden.
- **Fjelberg islands** (on the route). The free ferry from Utbjoa calls at the small islands Borgundøy and Fjelbergøy on its way to Halsnøy.
- **Halsnøy Abbey** (detour, +2 km return). Ruins of an Augustinian monastery founded in 1163, by the shore just before the Ranavik ferry.
- **Hardangerfjord mouth** (on the route). The Ranavik–Skjersholmane ferry crosses the outer end of Hardangerfjorden to Stord.
- **Tysnes** (on the route). Quiet island roads between Hardangerfjorden and Bjørnafjorden.

### 12. Våge – Bergen

- **Bjørnafjorden** (on the route). Open fjord crossed on the Våge–Halhjem ferry.
- **Bryggen, Bergen** (on the route). The Hanseatic wharf, UNESCO World Heritage, at the end of the stage.
- **Fløyen** (detour, funicular or a 1 h walk). View over the city, the seven mountains and the islands to the west.

### 13. Bergen – Rutledal

- **Nordhordland bridge** (on the route). 1.6 km bridge that partly floats on pontoons, with a cycle path.
- **Lindås heath coast** (on the route). Low heather hills and sheltered sounds, the old coastal farming landscape.
- **Fensfjorden** (on the route). Crossed on the Leirvåg–Sløvåg ferry.
- **Gulatinget** (detour, +8 km return). Site of the Viking Age assembly for western Norway, with a stone monument park by the fjord.
- **Sognefjord mouth** (on the route). Rutledal sits where Norway's longest fjord meets the sea.

### 14. Rutledal – Førde (Sognefjord mouth)

- **Sognefjorden crossing** (on the route). The ferry crosses the outer fjord, 205 km from its head at Skjolden.
- **Dalsfjorden** (on the route). The fjord that Ingolfur Arnarson, the first settler of Iceland, sailed from.
- **Huldefossen** (detour, +16 km return from Førde). 90 m waterfall at Mo, east of Førde.

### 15. Førde – Svelgen

- **Førdefjorden** (on the route). The road follows the north shore to Naustdal.
- **Florø** (detour, +36 km return from the Fv614 junction at Grov). Norway's westernmost town, facing an archipelago of islands and lighthouses.
- **Ålfotbreen mountains** (on the route). Bare, stepped sandstone mountains under Norway's westernmost glacier. One of the wettest areas in Europe.

### 16. Svelgen – Åheim (Nordfjord)

- **Ålfoten** (on the route). Fjord village under the glacier, on a quiet road along the south shore of Nordfjord.
- **Nordfjorden crossing** (on the route). Isane–Stårheim ferry across the outer Nordfjord.
- **Hornelen** (detour, +50 km return on Rv15 towards Måløy for the view). Europe's highest sea cliff, 860 m straight out of the fjord.
- **Vestkapp, Stad** (detour, +80 km return from Åheim). Plateau 496 m above the sea at the tip of Stad, the stormiest headland on the coast. Hoddevik surf beach is on the way.

### 17. Åheim – Ålesund

- **Vanylvsfjorden** (on the route). Fjord road with the Stad peninsula across the water.
- **Runde** (detour, +60 km return from Gurskøya via Fosnavåg). Bird island with more than 100,000 pairs of seabirds. Puffins come in to the cliffs in the evening until early August.
- **Sunnmøre Alps** (on the route). Seen from the Hareid–Sulesund ferry: sharp peaks rising straight from the fjords.
- **Ålesund and Aksla** (on the route). Art Nouveau town rebuilt after the fire of 1904. 418 steps lead up Aksla for the view.

### 18. Ålesund – Midsund

- **Haram coast** (on the route). Farmland and skerries facing the open sea north of Ålesund.
- **Midfjorden** (on the route). Brattvåg–Dryna ferry out to the Midsund islands.
- **Rørsethornet stone stairs** (detour, 3 h hike from Midsund). Sherpa-built staircase of 2,200 stone steps to a 659 m summit above the open sea.

### 19. Midsund – Bud

- **Otrøya** (on the route). Island road under steep mountains, with the Romsdal Alps across the fjord.
- **Varden, Molde** (detour, +30 km return from Mordalsvågen, 400 m climb). The Molde panorama: 222 snow-capped peaks across the fjord.
- **Bud and Hustadvika** (on the route). Fishing village on one of the most exposed stretches of the Norwegian coast.

### 20. Bud – Batnfjordsøra (Atlantic Road)

- **Hustadvika coast road** (on the route). National tourist route along low farmland and skerries facing open ocean.
- **Atlanterhavsvegen** (on the route). Eight bridges hopping between islets. Storseisundet bridge is the famous curved one. Ridden out and back.
- **Trollkyrkja** (detour, 3 h hike from Fv64). Marble caves with an underground waterfall. Bring a headlamp.

### 21. Batnfjordsøra – Aure

- **Bergsøysundet floating bridge** (on the route). 900 m bridge resting on pontoons, part of the island-hopping road east.
- **Halsafjorden** (on the route). Crossed on the Kanestraum–Halsa ferry, with the Trollheimen mountains inland.
- **Arasvikfjorden** (on the route). The second ferry of the day, out to the islands of Aure.

### 22. Aure – Krokstadøra

- **Aure coast road** (on the route). Fv680 winds along sounds and inlets with the island of Hitra on the horizon.
- **Hemnfjorden** (on the route). Kyrksæterøra sits at the head of the fjord.
- **Snillfjorden** (on the route). Forested fjord arms and very little traffic.

### 23. Krokstadøra – Trondheim

- **Orkdalsfjorden** (on the route). Back at Trondheimsfjorden for the last 40 km into the city.
- **Trondheimsfjorden** (on the route). The road follows the fjord shore past Børsa and Buvika.

### 24. Trondheim – Steinkjer

- **Trondheimsfjorden** (on the route). Farmland and fjord views all day on the old roads beside the E6.
- **Tautra** (detour, +45 km return over Frosta). Bird reserve island reached by a causeway, with monastery ruins.

### 25. Steinkjer – Namsos

- **Beitstadfjorden** (on the route). The innermost arm of Trondheimsfjorden, then forest over to Namdalen.
- **Namsen** (on the route). The 'Queen of Rivers' for salmon meets the sea at Namsos.

### 26. Namsos – Foldereid

- **Salsvatnet** (on the route). Lake only 16 m above sea level and 464 m deep, among the deepest in Europe.
- **Foldafjorden** (on the route). The first Fv17 ferry crosses this long fjord.

### 27. Foldereid – Brønnøysund

- **Bindalsfjorden and the Helgeland coast** (on the route). From here the route runs between the sea and steep granite mountains.
- **Torghatten** (detour, +30 km return from Brønnøysund and a 30 min walk). The mountain with a 160 m long hole straight through it.

### 28. Brønnøysund – Sandnessjøen

- **Vega archipelago** (detour, ferry from Horn, add a day). UNESCO World Heritage islands with eider duck houses and long flat cycling roads.
- **De syv søstre** (on the route). Seven peaks in a row, about 1,000 m high, above Sandnessjøen.

### 29. Sandnessjøen – Jektvik

- **Helgelandsbrua and Sjona** (on the route). Kilometre-long bridge, then a road that winds around the Sjona fjord.
- **Lovund** (detour, express boat from Stokkvågen, add a day). Island with one of Norway's best-known puffin colonies.
- **Arctic Circle** (on the route). Crossed on the Kilboghamn–Jektvik ferry. A globe on the shore marks the line.

### 30. Jektvik – Ørnes

- **Svartisen from Holandsfjorden** (on the route). The road runs along the fjord facing Norway's second largest glacier.
- **Engabreen** (detour, boat across the fjord and 6 km return by bike, half day). Glacier tongue that comes down almost to sea level, the lowest in mainland Europe.

### 31. Ørnes – Bodø

- **Sandhornøya beaches** (on the route). White sand and green water along Fv17 south of Bodø.
- **Saltstraumen** (on the route). The world's strongest tidal current, with whirlpools up to 10 m across. Best at mid-tide.

### 32. Moskenes – Leknes (Lofoten)

- **Å and Reine** (on the route). The classic Lofoten picture. Red fishing cabins under vertical granite peaks.
- **Reinebringen** (detour, 2 h return on stone steps). 448 m viewpoint over Reinefjorden.
- **Kvalvika** (detour, +10 km return via Fredvang and a 2 h hike). Remote sand beach between cliffs on the outer coast.
- **Ramberg beach** (on the route). Wide white beach right beside the E10.
- **Nusfjord** (detour, +12 km return). Preserved fishing village in a narrow rock inlet.

### 33. Leknes – Svolvær

- **Haukland and Uttakleiv** (detour, +20 km return from Leknes). Two of Norway's finest beaches. Uttakleiv faces the midnight sun.
- **Gimsøy** (on the route). Flat island with open sea views and marshland.
- **Henningsvær** (on the route). Fishing village spread over small islands under Vågakallen.
- **Trollfjorden** (detour, boat from Svolvær, 3 h). Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.

### 34. Svolvær – Sortland

- **Austnesfjorden** (on the route). Viewpoint over the fjord and the Sildpollnes chapel.
- **Laukvik and the outer coast** (on the route). The quiet north side of Austvågøya, open to the midnight sun.
- **Møysalen from Hadseløya** (on the route). View across to the 1,262 m peak, the highest in Vesterålen.

### 35. Sortland – Andenes

- **Andøya west coast** (on the route). National tourist route between peat bogs, white beaches and jagged peaks.
- **Måtind** (detour, 3 h hike from the road). 408 m summit with a view straight down on Høyvika beach.
- **Bleik beach and Bleiksøya** (on the route). 2 km sand beach and a cone-shaped puffin island. Boat trips run in summer.
- **Whale safari, Andenes** (detour, boat, 3–4 h). The deep-sea canyon lies close to shore here, so sperm whales are seen all summer.

### 36. Gryllefjord – Botnhamn (Senja)

- **Bergsbotn** (on the route). 44 m viewing platform over Bergsfjorden.
- **Tungeneset** (on the route). Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'.
- **Ersfjordstranda** (on the route). White beach at the head of a steep-sided fjord.
- **Segla** (detour, +24 km return to Fjordgård and a 3 h hike). The 639 m sail-shaped peak that drops vertically into Mefjorden.
- **Mefjordvær and Husøy** (detour, +10 km and +20 km return). Dead-end fishing villages on the outer coast. Husøy fills a whole small island.

### 37. Brensholmen – Tromsø

- **Sommarøy** (detour, +10 km return from Brensholmen). White coral-sand beaches and turquoise water.
- **Kvaløya** (on the route). Fjord road past small farms under 1,000 m peaks.
- **Fjellheisen, Tromsø** (detour, cable car or 1 h on the Sherpa steps). 421 m view over Tromsø and the surrounding islands.

### 38. Tromsø – Olderdalen (Lyngen)

- **Lyngen Alps** (on the route). Glaciated peaks up to 1,834 m rise straight from the fjord between the two ferries.
- **Blåisvatnet** (detour, +8 km return and a 2 h hike). Milky-blue glacier lake under the Lenangstindane peaks.
- **Lyngenfjorden** (on the route). Crossed on the Lyngseidet–Olderdalen ferry with the whole range behind you.

### 39. Olderdalen – Burfjord

- **Reisa national park** (detour, river boat from Storslett, add a day). Canyon valley with the 269 m Mollisfossen waterfall.
- **Kvænangsfjellet and Gildetun** (on the route). The old road over the 402 m pass, with a view to the Øksfjordjøkelen glacier.
- **Sørstraumen** (on the route). Strong tidal stream under the bridge. Good fishing from the shore.

### 40. Burfjord – Alta

- **Langfjorden** (on the route). The road follows the whole 30 km fjord in and out.
- **Alta rock carvings** (on the route). UNESCO World Heritage. Thousands of carvings up to 7,000 years old, on the shore at Hjemmeluft.
- **Alta canyon, Sautso** (detour, +60 km return on gravel and a 2 h hike). Northern Europe's largest canyon, up to 400 m deep.

### 41. Alta – Skaidi

- **Sennalandet** (on the route). Treeless tundra plateau at 385 m with reindeer herds all summer. Exposed to wind.
- **Repparfjordelva** (on the route). Salmon river that the road follows down to Skaidi.

### 42. Skaidi – Repvåg

- **Porsangerfjorden** (on the route). The road hugs the shore under layered slate cliffs. Reindeer on the beach are common.
- **Trollholmsund** (detour, +50 km return south from Olderfjord). White dolomite pillars on the shore, said to be trolls turned to stone.

### 43. Repvåg – Nordkapp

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

The alternative Over the mountains has 31 cabins of its own, listed with it above. The default route has the 29 below. North of Trondheim there are few, so the backup there is a cabin at a campsite, which most campsites have.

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
| 7 | [Gården Li](https://ut.no/hytte/g%C3%A5rden-li) | No-service cabin | 3.8 |  | 36 | yes | Flekkefjord og Oplands Turistforening |
| 8 | [Nodhagen](https://ut.no/hytte/nodhagen) | No-service cabin | 1.4 |  | 10 | yes | Stavanger Turistforening |
| 8 | [Gramstad](https://ut.no/hytte/gramstad) | No-service cabin | 1.5 |  | 12 | yes |  |
| 9 | [Veslebu](https://ut.no/hytte/veslebu) | No-service cabin | 2.5 | 237 | 5 | yes | Stavanger Turistforening |
| 9 | [Preikestolhytta](https://preikestolenbasecamp.com/produkt/preikestolhytta/) | Staffed lodge | 2.7 | 270 | 150 | yes | Stavanger Turistforening |
| 14 | [Massbu](https://ut.no/hytte/massbu) | No-service cabin | 3.3 | 370 | 6 | yes | Indre Sunnfjord Turlag |
| 14 | [Nipebu](https://ut.no/hytte/nipebu) | Self-service cabin | 4.7 | 500 | 9 | yes | Indre Sunnfjord Turlag |
| 15 | [Grytadalsbu](https://ut.no/hytte/grytadalsbu) | No-service cabin | 0.4 | 325 | 5 | yes | Flora Turlag |
| 16 | Knekkevasshytta | Cabin, type not recorded | 0.5 |  |  |  |  |
| 21 | [Nersetra](https://ut.no/hytte/1099/nersetra) | Self-service cabin | 3.3 | 180 | 8 | yes | Kristiansund og Nordmøre Turistforening |
| 21 | [Jutulbu](https://ut.no/hytte/jutulbu) | Self-service cabin | 3.6 | 400 | 19 | yes | Kristiansund og Nordmøre Turistforening |
| 22 | [Rovangen](https://ut.no/hytte/10565/rovangen) | Self-service cabin | 3.0 | 447 | 14 | yes | Kristiansund og Nordmøre Turistforening |
| 25 | [Svarttjønnbua](https://ut.no/hytte/svarttjoennbua) | No-service cabin | 4.1 | 205 | 6 | yes | Nord-Trøndelag Turistforening |
| 27 | Holandsbua | Cabin, type not recorded | 3.8 |  |  |  | DNT Sør-Helgeland |
| 31 | [Gjælentunet](https://ut.no/hytte/gjaelentunet) | No-service cabin | 1.8 | 40 | 34 | yes | Bodø og Omegns Turistforening |
| 31 | Tussvatnet | Cabin, type not recorded | 3.8 |  |  |  | Bodø og omegn turistforening |
| 32 | [Munkebu](https://ut.no/hytte/munkebu) | No-service cabin | 3.0 | 410 | 15 | yes | Lofoten Turlag |
| 32 | [Selfjordhytta](https://ut.no/hytte/10445/selfjordhytta) | No-service cabin | 4.0 | 30 | 9 | yes | Lofoten Turlag |
| 40 | [Nordlysobservatoriet Halde](http://www.alta.museum.no/sider/tekst.asp?side=64&meny=BES%D8K%20OSS) | No-service cabin | 3.8 | 904 | 6 |  |  |

<!-- LANDMARKS:END -->

## Things that decide the route

**Tunnels closed to cyclists.** These are the reason the line looks the way it does.

- **North of Stavanger (stages 8–9).** The Byfjord and Mastrafjord tunnels are closed to bikes and the Skudeneshavn ferry stopped in 2013, so the outer coast cannot be ridden. The route leaves Jæren at Sandnes for the Lauvvik–Oanes ferry and goes through Ryfylke.
- **Halsnøy (stage 11).** The road tunnel to the island is closed to bikes. The route reaches it on the Utbjoa–Sydnes ferry and leaves it on the Ranavik–Skjersholmane ferry to Stord.
- **Kristiansund (stages 20–21).** Both roads into the town use subsea tunnels closed to bikes. The Atlantic Road is ridden out to Kårvåg and back, and the route goes on by Batnfjordsøra and the Kanestraum–Halsa ferry.
- **Svartisen tunnel on Fv17 (stage 30).** Closed to bikes. The route takes the Vassdalsvik–Ørnes ferry around it.
- **Nappstraum tunnel on the E10 in Lofoten (stage 32).** It is being rebuilt until December 2027 and is closed to bikes for that time. Cyclists are driven through. In summer 2026 that ran at 10:00, 12:30, 16:30 and 18:00. Check the arrangement for 2027 on Statens vegvesen's page for the E10 Nappstraum tunnel, and plan the day from Moskenes around it.
- **Kvænangsfjellet (stage 39).** The new E6 tunnels are closed to bikes. The route uses the old road over the mountain.
- **Nordkapp (stage 43).** The Nordkapp tunnel is 6.9 km long and goes 212 m under the sea: about 2.4 km down at 9 to 10 %, a level part, and the same climb up again. It and the Honningsvåg tunnel are open to bikes. Bring strong lights and a reflective vest. The climbing figures for stages 32 and 43 include the climb out of the Nappstraum and Nordkapp tunnels, which the router's height model does not have.

Many tunnels on the west coast (on Fv57, Rv5, Fv614 and Fv61) are open to bikes, so lights and a reflective vest are needed there too. The mountain alternative has its own closed tunnels, described with it under Alternative routes.

Tunnel rules change. Check each stage against Statens vegvesen's map at vegkart.no and the cycletourer.co.uk tunnel map before you go.

**Ferries.** All take bikes and most are frequent, with no booking. Passengers travel free on the public road ferries in Vestland, Møre og Romsdal and Trøndelag, where only vehicles pay. Check that a bicycle counts as free on each one.

<!-- FERRIES:START -->
| Stage | Crossing | On board | Note |
|--:|---|--:|---|
| 3 | Kragerø – Stabbestad | 15 min |  |
| 3 | Øysang – Risør | 15 min | A small passenger boat. Check its timetable before you leave Kragerø. |
| 8/9 | Lauvvik – Oanes | 10 min | Privately run (Høgsfjordferja), so its times are not in the national timetable. It sails through the day, about every half hour, with the last boat in the early evening. Tickets are sold on board. |
| 10 | Hjelmeland – Nesvik | 13 min |  |
| 11 | Utbjoa – Sydnes | 35 min | About five departures a day. |
| 11 | Ranavik – Skjersholmane | 40 min |  |
| 11 | Jektavik – Hodnanes | 10 min |  |
| 12 | Våge – Halhjem | 35 min |  |
| 13 | Leirvågen – Sløvågen | 20 min |  |
| 14 | Rutledal – Rysjedalsvika | 20 min |  |
| 16 | Isane – Stårheim | 15 min |  |
| 17 | Koparneset – Årvika | 10 min |  |
| 17 | Hareid – Sulesund | 23 min |  |
| 18 | Brattvåg – Dryna | 20 min |  |
| 19 | Solholmen – Mordalsvågen | 13 min |  |
| 21 | Kanestraum – Halsa | 20 min |  |
| 21 | Hennset – Arasvika | 12 min |  |
| 26 | Lund – Hofles | 25 min |  |
| 27 | Holm – Vennesund | 18 min |  |
| 28 | Horn – Andalsvåg | 18 min |  |
| 28 | Forvik – Tjøtta | 55 min | Few departures. |
| 29 | Levang – Nesna | 25 min |  |
| 29 | Kilboghamn – Jektvik | 57 min | Crosses the Arctic Circle. |
| 30 | Ågskardet – Forøy | 10 min |  |
| 30 | Vassdalsvik – Ørnes | 35 min | Few departures. |
| 31/32 | Bodø – Moskenes | 3 h 15 | 3 to 4 hours. Bikes go free as foot passengers, but can be left behind in July: a few guaranteed places are sold for each departure until the evening before. |
| 34 | Fiskebøl – Melbu | 25 min |  |
| 35/36 | Andenes – Gryllefjord | 1 h 40 | Summer only. Three a day in high summer, two from late August. It depends on the weather. |
| 36/37 | Botnhamn – Brensholmen | 35 min | Few departures a day. |
| 38 | Breivikeidet – Svensby | 20 min |  |
| 38 | Lyngseidet – Olderdalen | 40 min |  |
<!-- FERRIES:END -->

Andenes–Gryllefjord sails in summer only and depends on the weather. In 2026 it ran from 13 May to 27 September, three times a day until about 23 August and twice a day after that. If it does not sail there are two ways round, both under Alternative routes: by Harstad and a boat to Finnsnes when you know in Sortland, or back to Risøyhamn for the coastal ship when you are already in Andenes. Bodø–Moskenes can be full for bikes in July: a few guaranteed places are sold for each departure, and the coastal ship to Stamsund is the way round. Botnhamn–Brensholmen sails all year, five to seven times a day in summer. Check the 2027 timetables when they are published.

**Traffic.** The busy stretches are the roads around Sandnes, Bergen and Ålesund, the E6 north of Trondheim, the E10 in Lofoten in July, and the E6 from Olderdalen to Alta. Ride Lofoten early in the morning or in the light evening.

**Weather.** The west coast is the wettest part of Norway. Expect rain on more than half the days between Lindesnes and Trondheim.

**Supplies.** Shops are never more than a day apart. The longest empty stretch is Alta–Skaidi–Olderfjord (stages 41–42). Carry a full day of food there.

**Options on the way.**

- Stage 2: the summer bike ferry Helgeroa–Langesund cuts about 25 km.
- Stage 13: Bergen – Rutledal is 121 km. It can be cut at the Leirvåg–Sløvåg ferry.
- Stage 34: the track takes the quiet north side of Austvågøya via Laukvik. The E10 through the Sløverfjord tunnel is 30 km shorter.
- Stage 36: Mefjordvær and Husøy are worthwhile dead-end detours on Senja.

**Getting home.** See [Getting home from Nordkapp](#getting-home-from-nordkapp) below.

## Getting home from Nordkapp

Plan two extra days after Nordkapp: one to get to the airport town, one to box the bikes and fly.

**Recommended: bus to Alta, fly from Alta.**

1. **Nordkapp to Honningsvåg.** Ride the 32 km back, or take the summer bus from the plateau.
2. **Honningsvåg to Alta.** Snelandia bus with a change in Olderfjord, about 3.5 to 4 hours. A bike costs 76 kr on top of the ticket. Bike space is not guaranteed, so with more than one bike call Snelandia a few days ahead and take the first departure of the day. One source says there is no Saturday service.
3. **Night in Alta.** Book a place with room to pack bikes, for example a cabin at a campsite.
4. **Fly from Alta airport.** It is about 10 minutes from the centre. SAS, Norwegian and Widerøe fly there. Book the bike as sports equipment when you buy the ticket, since the number of bikes per flight is limited.

**Bike boxes.** You ride through Alta on the way north, at the end of stage 40. That is the moment to fix the boxes.

- **Call ahead.** Two to three weeks before, phone the shops in Alta and ask them to save one bike carton per bike with your name on it. Shops throw the cartons away within days of unpacking a bike, so do not count on finding one by walking in.
- **Confirm in person.** When you pass through on stage 40, go by the shop and agree the pick-up day. That is about four days before you come back.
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
- **Ride back to Alta.** 250 km, three days, on the same road as stages 41 to 43.
- **Fly from Honningsvåg.** Small Widerøe propeller planes with a change in Tromsø. Not a good choice with several boxed bikes, since space in the hold is small.
- **Lakselv airport.** 190 km from Nordkapp, closer than Alta, but a small town where bike boxes are unlikely to be found.

## Not verified

- Ferry timetables and the old-road opening dates for 2027.
- Whether the 0.5–2 km stretches the router sent over paths (short links near Risør and Stjørdal on the default route; the Måbødalen old road and links near Odda and Otta on the mountain alternative) are all rideable. Måbødalen is a known cycle route. The others are worth a look on the map.
- Accommodation. Stage ends are towns, villages and ferry quays, most with camping or rooms nearby, but nothing is checked or booked.
- Getting home: the 2027 bus timetable Honningsvåg–Alta and whether the bus takes several bikes, which airlines fly Alta–Oslo direct in August 2027 and their bike fees, the coastal express departure times, and whether the Alta shops will save boxes. The shop names and addresses come from business directories and are not confirmed.
