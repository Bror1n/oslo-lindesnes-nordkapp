# Landmarks and detours per stage. LANDMARKS goes by the stage numbers of the first plan (the inland route, see
# FIRST_PLAN at the end); VLANDMARKS by stage name. Use landmarks_for(name): it knows both.
# (kind, name, geocode query or None, lat, lon, extra, text)
# kind: "route" = on or right beside the track, "detour" = leaves the track. extra = added distance/time.
R,D="route","detour"
LANDMARKS={
1:[(R,"Oslofjorden and Holmestrand cliffs",None,59.490,10.315,"","The route follows the west side of the Oslofjord. Holmestrand sits under a 70 m basalt cliff."),
   (D,"Verdens Ende, Færder national park","Verdens Ende, Færder",59.058,10.407,"+60 km return from Tønsberg","Smooth rock slabs and skerries at the southern tip of Tjøme, facing open Skagerrak.")],
2:[(D,"Mølen","Mølen, Larvik",58.968,9.826,"+8 km return from Helgeroa","Norway's largest rolling-stone beach, part of the Ice Age end moraine and a UNESCO Geopark site."),
   (D,"Jomfruland national park","Jomfruland",58.868,9.600,"Boat from Kragerø, half day","Long, flat moraine island with a pebble beach, oak forest and twin lighthouses.")],
3:[(R,"Risør skerries",None,58.720,9.235,"","White wooden town on the open coast, surrounded by polished rock islets."),
   (D,"Lyngør","Lyngør",58.633,9.137,"+25 km return and a short boat","Car-free island village in the outer skerries near Tvedestrand."),
   (D,"Raet national park, Hove","Hove, Arendal",58.432,8.834,"+25 km return from Arendal","Rolling-stone beaches and pine forest on the end moraine at Tromøy.")],
4:[(R,"Blindleia",None,58.215,8.300,"","Sheltered channel between hundreds of skerries, seen from the coast road between Lillesand and Kristiansand."),
   (R,"Sjøsanden, Mandal","Sjøsanden, Mandal",58.020,7.440,"","800 m sand beach backed by pine forest, at the end of the stage.")],
5:[(R,"Lindesnes fyr","Lindesnes fyr",57.9825,7.0467,"","Norway's southernmost mainland point and oldest lighthouse site. The real start of Norway end to end."),
   (R,"Spangereid canal","Spangereid",58.046,7.143,"","Short canal across the isthmus, first dug in Viking times.")],
6:[(R,"Mandalselva",None,58.213,7.514,"","Quiet gravel roads follow the salmon river through forest and small farms all morning."),
   (D,"Syrtveitsfossen","Syrtveitfossen",58.640,7.800,"+10 km return from Evje","Wide rapids on the Otra, a classic spot for rafting and kayaking.")],
7:[(R,"Byglandsfjorden","Byglandsfjord",58.830,7.798,"","35 km long lake that the road hugs most of the day."),
   (R,"Reiårsfossen","Reiårsfossen",58.944,7.686,"","A 300 m waterfall dropping beside the road at Ose."),
   (R,"Setesdal granite walls at Valle",None,59.212,7.537,"","Huge smooth granite slabs rise straight from the valley floor.")],
8:[(R,"Hartevatn, Hovden","Hartevatnet",59.565,7.340,"","Mountain lake at 760 m where the forest gives way to open highland."),
   (D,"Byklestigen",None,59.340,7.350,"30 min walk","Old path cut into the cliff above the Otra, the only way up the valley before 1870.")],
9:[(R,"Haukelifjell and Ståvatn",None,59.822,7.194,"","Bare high plateau with lakes at 1,000 m."),
   (R,"Dyrskar pass, 1,148 m","Dyrskar",59.838,7.036,"","The old road over the top instead of the tunnel. Snowbanks often last into July.")],
10:[(R,"Låtefossen","Låtefossen",59.948,6.584,"","Twin 165 m waterfall that crosses under the road bridge."),
   (D,"Buerbreen","Buerbreen",60.030,6.420,"+14 km return from Odda and a 3 h hike","An arm of the Folgefonna glacier at the head of a green valley."),
   (D,"Trolltunga","Trolltunga",60.124,6.740,"+16 km return from Tyssedal and a full-day hike","The rock ledge 700 m above Ringedalsvatnet. Needs a whole extra day."),
   (R,"Sørfjorden orchards",None,60.260,6.574,"","The quiet west side of the fjord through fruit farms under Folgefonna."),
   (D,"Husedalen waterfalls","Husedalen",60.355,6.770,"3–5 h hike from Kinsarvik","Four big waterfalls in a row up one valley.")],
11:[(R,"Måbødalen",None,60.418,7.200,"","The old road climbs the canyon as a car-free path with tunnels and hairpins."),
   (R,"Vøringsfossen","Vøringsfossen",60.4267,7.2509,"","182 m waterfall with a step bridge across the gorge. One of Norway's most famous."),
   (R,"Hardangervidda","Dyranut",60.372,7.512,"","Northern Europe's largest mountain plateau, home of wild reindeer. The road tops out at 1,250 m."),
   (D,"Kjeåsen",None,60.495,7.120,"+20 km return from Eidfjord, 600 m climb","Mountain farm perched on a ledge above Simadalsfjorden.")],
12:[(R,"Finse and Hardangerjøkulen","Finse",60.603,7.502,"","Highest point on the Bergen railway, under the Hardangerjøkulen ice cap."),
   (D,"Blåisen glacier tongue",None,60.565,7.455,"3–4 h hike from Finse","Walk to the blue ice at the edge of Hardangerjøkulen."),
   (R,"Fagernut, 1,343 m",None,60.630,7.400,"","The high point of Rallarvegen. Snowfields and meltwater lakes."),
   (R,"Kjosfossen","Kjosfossen",60.746,7.138,"","Powerful waterfall next to the Flåm railway, just below Myrdal."),
   (R,"Flåmsdalen and Rjoandefossen","Rjoandefossen",60.800,7.120,"","21 hairpins down from Myrdal, then a narrow valley with waterfalls to the fjord.")],
13:[(D,"Nærøyfjorden","Nærøyfjorden",60.930,6.930,"Fjord boat Flåm–Gudvangen, half day","UNESCO World Heritage fjord, 250 m wide with 1,400 m walls."),
   (R,"Stegastein","Stegastein",60.9086,7.2118,"","Viewing platform 650 m straight above Aurlandsfjorden."),
   (R,"Aurlandsfjellet, 1,306 m","Flotane, Aurland",61.008,7.331,"","The Snow Road. Bare rock, lakes and snowbanks across the top.")],
14:[(R,"Lærdalselvi",None,61.070,7.600,"","Famous salmon river along the valley floor."),
   (R,"Vindhellavegen and Borgund stave church","Borgund stavkyrkje",61.0472,7.8123,"","Stone-built hairpins of the old King's Road, beside the best-preserved stave church in Norway."),
   (R,"Filefjell",None,61.170,8.120,"","The historic mountain crossing between east and west, on the old road away from the E16.")],
15:[(R,"Tyin","Tyin, Vang",61.294,8.209,"","Large lake at 1,080 m with the Jotunheimen peaks behind."),
   (D,"Vettisfossen","Vettisfossen",61.378,7.948,"+24 km return from Øvre Årdal and a 2 h hike","275 m free fall, the highest unregulated waterfall in northern Europe, in Utladalen."),
   (R,"Hurrungane from Tindevegen",None,61.440,7.830,"","The toll road climbs to 1,315 m under the sharpest peaks in Norway."),
   (R,"Turtagrø",None,61.504,7.804,"","Cradle of Norwegian mountaineering, facing Store Skagastølstind.")],
16:[(R,"Sognefjellet, 1,434 m","Sognefjellshytta",61.565,7.998,"","Highest mountain pass in northern Europe, with glaciers on both sides of the road."),
   (D,"Juvasshytta and Galdhøpiggen","Juvasshytta",61.676,8.370,"+30 km return, 1,300 m climb","Northern Europe's highest road at 1,841 m, below Norway's highest peak. A guided glacier walk reaches the summit."),
   (R,"Bøverdalen",None,61.720,8.250,"","Long descent through a deep green valley to Lom.")],
17:[(R,"Vågåvatnet",None,61.860,8.900,"","Turquoise lake coloured by glacier meltwater from Jotunheimen."),
   (D,"Rondane national park, Mysusæter",None,61.810,9.690,"+26 km return from Otta, 650 m climb","Norway's first national park. Rounded peaks over 2,000 m above lichen-covered plateau."),
   (D,"Kvitskriuprestene","Kvitskriuprestene",61.790,9.640,"+10 km return from Otta and a short hike","Six metre high earth pillars capped by stones.")],
18:[(R,"Dovrefjell",None,62.223,9.550,"","Open mountain plateau and Norway's musk ox country. Keep 200 m distance to the animals."),
   (D,"Viewpoint Snøhetta","Viewpoint Snøhetta",62.228,9.480,"+6 km return from Hjerkinn and a 1.5 km walk","Award-winning pavilion facing Snøhetta, 2,286 m."),
   (R,"Drivdalen",None,62.400,9.620,"","Narrow valley down from Kongsvoll, known for its alpine flowers."),
   (D,"Magalaupet","Magalaupet",62.470,9.610,"Short walk from the E6","The Driva river squeezed through a 100 m long rock slot.")],
19:[(R,"Gauldalen",None,63.035,10.290,"","Easy day down one of Norway's best salmon rivers, the Gaula."),
   (D,"Bymarka","Bymarka, Trondheim",63.410,10.270,"On the edge of Trondheim","Forest and lakes above the city, with a view over the fjord.")],
20:[(R,"Trondheimsfjorden",None,63.600,11.000,"","Farmland and fjord views all day on the old roads beside the E6."),
   (D,"Tautra","Tautra",63.580,10.620,"+45 km return over Frosta","Bird reserve island reached by a causeway, with monastery ruins.")],
21:[(R,"Beitstadfjorden",None,64.070,11.217,"","The innermost arm of Trondheimsfjorden, then forest over to Namdalen."),
   (R,"Namsen",None,64.466,11.496,"","The 'Queen of Rivers' for salmon meets the sea at Namsos.")],
22:[(R,"Salsvatnet","Salsvatnet",64.700,11.800,"","Lake only 16 m above sea level and 464 m deep, among the deepest in Europe."),
   (R,"Foldafjorden",None,64.800,11.620,"","The first Fv17 ferry crosses this long fjord.")],
23:[(R,"Bindalsfjorden and the Helgeland coast",None,65.180,12.124,"","From here the route runs between the sea and steep granite mountains."),
   (D,"Torghatten","Torghatten",65.397,12.090,"+30 km return from Brønnøysund and a 30 min walk","The mountain with a 160 m long hole straight through it.")],
24:[(D,"Vega archipelago","Vega",65.670,11.950,"Ferry from Horn, add a day","UNESCO World Heritage islands with eider duck houses and long flat cycling roads."),
   (R,"De syv søstre","De syv søstre",65.950,12.570,"","Seven peaks in a row, about 1,000 m high, above Sandnessjøen.")],
25:[(R,"Helgelandsbrua and Sjona",None,66.040,12.840,"","Kilometre-long bridge, then a road that winds around the Sjona fjord."),
   (D,"Lovund","Lovund",66.370,12.360,"Express boat from Stokkvågen, add a day","Island with one of Norway's best-known puffin colonies."),
   (R,"Arctic Circle",None,66.553,13.100,"","Crossed on the Kilboghamn–Jektvik ferry. A globe on the shore marks the line.")],
26:[(R,"Svartisen from Holandsfjorden",None,66.725,13.690,"","The road runs along the fjord facing Norway's second largest glacier."),
   (D,"Engabreen","Engabreen",66.690,13.770,"Boat across the fjord and 6 km return by bike, half day","Glacier tongue that comes down almost to sea level, the lowest in mainland Europe.")],
27:[(R,"Sandhornøya beaches",None,67.090,14.090,"","White sand and green water along Fv17 south of Bodø."),
   (R,"Saltstraumen","Saltstraumen",67.233,14.620,"","The world's strongest tidal current, with whirlpools up to 10 m across. Best at mid-tide.")],
28:[(R,"Å and Reine","Reine",67.932,13.089,"","The classic Lofoten picture. Red fishing cabins under vertical granite peaks."),
   (D,"Reinebringen","Reinebringen",67.928,13.070,"2 h return on stone steps","448 m viewpoint over Reinefjorden."),
   (D,"Kvalvika","Kvalvika",68.075,13.060,"+10 km return via Fredvang and a 2 h hike","Remote sand beach between cliffs on the outer coast."),
   (R,"Ramberg beach","Ramberg, Flakstad",68.090,13.230,"","Wide white beach right beside the E10."),
   (D,"Nusfjord","Nusfjord",68.035,13.350,"+12 km return","Preserved fishing village in a narrow rock inlet.")],
29:[(D,"Haukland and Uttakleiv","Hauklandstranda",68.199,13.530,"+20 km return from Leknes","Two of Norway's finest beaches. Uttakleiv faces the midnight sun."),
   (R,"Gimsøy",None,68.300,14.150,"","Flat island with open sea views and marshland."),
   (R,"Henningsvær","Henningsvær",68.153,14.201,"","Fishing village spread over small islands under Vågakallen."),
   (D,"Trollfjorden","Trollfjorden",68.365,14.960,"Boat from Svolvær, 3 h","Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.")],
30:[(R,"Austnesfjorden","Austnesfjorden",68.320,14.720,"","Viewpoint over the fjord and the Sildpollnes chapel."),
   (R,"Laukvik and the outer coast",None,68.385,14.420,"","The quiet north side of Austvågøya, open to the midnight sun."),
   (R,"Møysalen from Hadseløya",None,68.530,14.850,"","View across to the 1,262 m peak, the highest in Vesterålen.")],
31:[(R,"Andøya west coast",None,69.120,15.700,"","National tourist route between peat bogs, white beaches and jagged peaks."),
   (D,"Måtind","Måtinden",69.245,15.880,"3 h hike from the road","408 m summit with a view straight down on Høyvika beach."),
   (R,"Bleik beach and Bleiksøya","Bleik",69.275,15.960,"","2 km sand beach and a cone-shaped puffin island. Boat trips run in summer."),
   (D,"Whale safari, Andenes",None,69.325,16.130,"Boat, 3–4 h","The deep-sea canyon lies close to shore here, so sperm whales are seen all summer.")],
32:[(R,"Bergsbotn","Bergsbotn",69.440,17.468,"","44 m viewing platform over Bergsfjorden."),
   (R,"Tungeneset","Tungeneset",69.494,17.398,"","Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'."),
   (R,"Ersfjordstranda","Ersfjordstranda",69.483,17.430,"","White beach at the head of a steep-sided fjord."),
   (D,"Segla","Segla",69.505,17.600,"+24 km return to Fjordgård and a 3 h hike","The 639 m sail-shaped peak that drops vertically into Mefjorden."),
   (D,"Mefjordvær and Husøy",None,69.519,17.438,"+10 km and +20 km return","Dead-end fishing villages on the outer coast. Husøy fills a whole small island.")],
33:[(D,"Sommarøy","Sommarøy",69.635,18.020,"+10 km return from Brensholmen","White coral-sand beaches and turquoise water."),
   (R,"Kvaløya",None,69.640,18.450,"","Fjord road past small farms under 1,000 m peaks."),
   (D,"Fjellheisen, Tromsø","Fjellheisen",69.632,19.000,"Cable car or 1 h on the Sherpa steps","421 m view over Tromsø and the surrounding islands.")],
34:[(R,"Lyngen Alps",None,69.650,19.900,"","Glaciated peaks up to 1,834 m rise straight from the fjord between the two ferries."),
   (D,"Blåisvatnet","Blåisvatnet",69.715,20.020,"+8 km return and a 2 h hike","Milky-blue glacier lake under the Lenangstindane peaks."),
   (R,"Lyngenfjorden",None,69.590,20.380,"","Crossed on the Lyngseidet–Olderdalen ferry with the whole range behind you.")],
35:[(D,"Reisa national park","Reisa nasjonalpark",69.300,21.900,"River boat from Storslett, add a day","Canyon valley with the 269 m Mollisfossen waterfall."),
   (R,"Kvænangsfjellet and Gildetun","Gildetun",69.853,21.670,"","The old road over the 402 m pass, with a view to the Øksfjordjøkelen glacier."),
   (R,"Sørstraumen",None,69.830,21.900,"","Strong tidal stream under the bridge. Good fishing from the shore.")],
36:[(R,"Langfjorden",None,70.020,22.500,"","The road follows the whole 30 km fjord in and out."),
   (R,"Alta rock carvings","Alta Museum",69.947,23.187,"","UNESCO World Heritage. Thousands of carvings up to 7,000 years old, on the shore at Hjemmeluft."),
   (D,"Alta canyon, Sautso",None,69.720,23.820,"+60 km return on gravel and a 2 h hike","Northern Europe's largest canyon, up to 400 m deep.")],
37:[(R,"Sennalandet","Sennalandet",70.250,24.000,"","Treeless tundra plateau at 385 m with reindeer herds all summer. Exposed to wind."),
   (R,"Repparfjordelva",None,70.432,24.502,"","Salmon river that the road follows down to Skaidi.")],
38:[(R,"Porsangerfjorden",None,70.600,25.300,"","The road hugs the shore under layered slate cliffs. Reindeer on the beach are common."),
   (D,"Trollholmsund","Trollholmsund",70.310,25.180,"+50 km return south from Olderfjord","White dolomite pillars on the shore, said to be trolls turned to stone.")],
39:[(R,"Nordkapp plateau","Nordkapp",71.1695,25.783,"","The 307 m cliff at 71°10'N and the end of the road."),
   (D,"Knivskjellodden","Knivskjellodden",71.185,25.676,"18 km return hike, 5–6 h","The true northernmost point of the island, 1.5 km further north than Nordkapp."),
   (D,"Kirkeporten, Skarsvåg","Kirkeporten",71.107,25.840,"+6 km return and a 30 min walk","Rock arch that frames the Nordkapp horn."),
   (D,"Gjesværstappan","Gjesværstappan",71.130,25.350,"+42 km return to Gjesvær and a boat trip","Bird cliffs with hundreds of thousands of puffins, gannets and sea eagles.")],
}

# Landmarks for variant stages, keyed by stage name. Same tuple format.
VLANDMARKS={
"Lindesnes fyr – Flekkefjord":[
   (R,"Lyngdalsfjorden and Kvinesheia",None,58.138,7.069,"","Fjord arms and forested ridges. The hilliest part of the south coast."),
   (D,"Lista","Lista fyr",58.109,6.568,"+45 km","Flat, windswept peninsula with long sand beaches, a lighthouse and a major bird migration site."),
   (R,"Fedafjorden",None,58.266,6.819,"","Narrow fjord crossed high above the water before the drop to Flekkefjord.")],
"Flekkefjord – Egersund (Jøssingfjord)":[
   (D,"Brufjell potholes","Brufjellhålene",58.270,6.400,"3 h hike from Roligheten near Åna-Sira","Giant potholes ground into a sea cliff by Ice Age waves. Chains on the last steep section."),
   (R,"Jøssingfjord and Helleren","Helleren",58.318,6.344,"","Sheer-walled fjord where two old houses sit under a huge rock overhang."),
   (R,"Magma Geopark coast",None,58.343,6.294,"","Fv44 winds through bare, pale anorthosite hills, the same rock as the Moon's highlands."),
   (D,"Eigerøy lighthouse","Eigerøy fyr",58.433,5.868,"+16 km return and a 30 min walk","Cast-iron lighthouse on the open North Sea.")],
"Lysebotn – Valle (Lysevegen, Suleskarvegen)":[
   (R,"Lysefjord by ferry",None,58.990,6.300,"","The boat from Lauvvik runs the whole 42 km fjord between 1,000 m walls, under Preikestolen and Kjerag."),
   (D,"Flørli 4444","Flørli",59.014,6.430,"Ferry stop, 4–5 h","The world's longest wooden staircase, 4,444 steps up beside an old power station pipeline."),
   (R,"Lysevegen",None,59.050,6.660,"","27 hairpins and a spiral tunnel, 900 m up from the fjord. Opens when the snow is cleared, normally late May."),
   (D,"Kjeragbolten","Kjeragbolten",59.034,6.577,"5–6 h hike from Øygardstøl at the top of the hairpins","The boulder wedged in a crack 984 m above the fjord."),
   (R,"Suleskarvegen",None,59.020,7.150,"","Southern Norway's highest road crossing, 1,050 m, over bare rock and lakes to Setesdal.")],
"Sogndal – Nigardsbreen (bus from Lærdal)":[
   (D,"Urnes stave church","Urnes stavkyrkje",61.298,7.322,"Ferry Solvorn–Ornes, +10 km return","Norway's oldest stave church, UNESCO World Heritage, above Lustrafjorden."),
   (R,"Lustrafjorden",None,61.350,7.250,"","The green, glacier-fed innermost arm of Sognefjorden."),
   (R,"Jostedalen",None,61.550,7.280,"","Narrow valley beside a milky glacier river, with side glaciers showing above."),
   (R,"Nigardsbreen","Nigardsbreen",61.686,7.196,"","An arm of Jostedalsbreen, mainland Europe's largest glacier. A short boat trip and walk reach the ice front. Guided walks go onto the blue ice.")],
"Nigardsbreen – Turtagrø":[
   (R,"Feigumfossen",None,61.380,7.440,"","218 m waterfall seen across Lustrafjorden from the road."),
   (R,"Skjolden",None,61.491,7.600,"","The innermost point of Sognefjorden, 205 km from the sea."),
   (R,"Climb to Turtagrø",None,61.500,7.740,"","900 m up in 11 km, with the Hurrungane peaks opening ahead.")],
"Lom – Geiranger":[
   (R,"Ottadalen and Pollfoss",None,61.930,7.930,"","Dry pine valley, one of the least rainy places in Norway, with rapids at Pollfoss."),
   (R,"Grotli and Breiddalsvatnet","Grotli",62.014,7.630,"","Bare highland at 900 m. Snow lies by the lake well into July."),
   (D,"Gamle Strynefjellsvegen",None,62.000,7.500,"27 km of gravel one way from Grotli","Hand-built mountain road from 1894 with stone guard posts, past summer ski slopes."),
   (D,"Dalsnibba","Dalsnibba",62.049,7.270,"+10 km return, 450 m climb, toll road","Viewpoint at 1,476 m straight down on Geirangerfjorden."),
   (R,"Flydalsjuvet","Flydalsjuvet",62.085,7.215,"","The classic postcard ledge above Geiranger, on the descent.")],
"Geiranger – Åndalsnes (Trollstigen)":[
   (D,"Geirangerfjorden by boat","De syv systrene",62.107,7.094,"Sightseeing boat, 1.5 h","UNESCO World Heritage fjord. The boat passes the Seven Sisters and Suitor waterfalls."),
   (R,"Ørnesvingen","Ørnesvingen",62.126,7.165,"","Top of the eleven Eagle Road hairpins, with the widest view of the fjord."),
   (R,"Gudbrandsjuvet","Gudbrandsjuvet",62.330,7.470,"","Walkways over a 25 m deep slot gorge in Valldalen."),
   (R,"Trollstigen","Trollstigen",62.456,7.666,"","Eleven hairpins at 9 % past Stigfossen waterfall, under the peaks Kongen, Dronninga and Bispen. You ride it downhill."),
   (D,"Trollveggen","Trollveggen",62.490,7.740,"+20 km return from Åndalsnes","Europe's tallest vertical rock face, 1,000 m of the 1,700 m wall is sheer."),
   (D,"Rampestreken","Rampestreken",62.563,7.705,"2–3 h hike from Åndalsnes","Steel ramp at 537 m above the town and Romsdalsfjorden.")],
"Åndalsnes – Molde":[
   (R,"Romsdalsfjorden",None,62.674,7.485,"","Crossed on the Åfarnes–Sølsnes ferry, with the Romsdal Alps behind."),
   (R,"Fannefjorden",None,62.77,7.55,"","Round the head of the fjord by Kleive and Hjelset, because the tunnel under it is closed to bikes."),
   (D,"Varden, Molde","Varden, Molde",62.752,7.150,"+8 km return, 400 m climb","The Molde panorama: 222 snow-capped peaks across the fjord.")],
"Molde – Bud":[
   (R,"Bud and Hustadvika",None,62.907,6.914,"","Fishing village on one of the most exposed stretches of the Norwegian coast.")],
"Bud – Batnfjordsøra (Atlantic Road)":[
   (R,"Hustadvika coast road",None,62.960,7.100,"","National tourist route along low farmland and skerries facing open ocean."),
   (R,"Atlanterhavsvegen","Storseisundbrua",63.017,7.354,"","Eight bridges hopping between islets. Storseisundet bridge is the famous curved one. Ridden out and back."),
   (D,"Trollkyrkja","Trollkyrkja",62.860,7.380,"3 h hike from Fv64","Marble caves with an underground waterfall. Bring a headlamp.")],
"Batnfjordsøra – Rindal":[
   (R,"Bergsøysundet floating bridge",None,63.010,7.930,"","900 m bridge resting on pontoons, part of the island-hopping road east."),
   (R,"Halsafjorden",None,63.060,8.170,"","Crossed on the Kanestraum–Halsa ferry, with the Trollheimen mountains inland."),
   (R,"Surnadalen",None,62.970,8.660,"","Broad farming valley along the salmon river Surna, under the Trollheimen range.")],
"Rindal – Trondheim":[
   (R,"Orkla valley",None,63.200,9.700,"","Forest and farmland down to the fjord at Orkanger."),
   (R,"Orkdalsfjorden",None,63.305,9.850,"","Back at Trondheimsfjorden for the last 40 km into the city.")],
"Lysebotn – Sinnes (Lysevegen)":[
   (R,"Lysefjord by boat",None,59.0139,6.4262,"","42 km between 1,000 m walls, under Preikestolen and Kjerag."),
   (D,"Flørli 4444","Flørli",59.014,6.430,"Ferry stop, 4–5 h","The world's longest wooden staircase, 4,444 steps up beside an old power station pipeline."),
   (R,"Lysevegen",None,59.0457,6.6537,"","27 hairpins and a spiral tunnel: 630 m up in 8 km to the café at Øygardstøl. Opens when the snow is cleared, normally late May."),
   (D,"Kjeragbolten","Kjeragbolten",59.034,6.577,"5–6 h hike from Øygardstøl at the top of the hairpins","The boulder wedged in a crack 984 m above the fjord."),
   (R,"The Lysevegen plateau",None,59.0344,6.7399,"","Bare granite and small lakes at 930 m. Snow banks often last into July.")],
"Sinnes – Lauvvik (Hunnedalen)":[
   (R,"Hunnedalen",None,58.8836,6.6253,"","40 km of gentle descent from Sirdal to Byrkjedal."),
   (D,"Gloppedalsura",None,58.7681,6.2789,"+4 km return from Byrkjedal","A scree of boulders as big as houses, dammed across the valley.")],
"Ålesund – Hellesylt (Hjørundfjord)":[
   (R,"Hjørundfjorden",None,62.261,6.5007,"","Fjord between the Sunnmøre Alps, crossed on the small ferry that calls at roadless Trandal."),
   (R,"Norangsdalen",None,62.1093,6.7454,"","Narrow valley from Øye to Hellesylt under 1,500 m walls. The pass is at 329 m, and there are no tunnels.")],
"Geiranger – Åndalsnes (boat from Hellesylt)":[
   (R,"Geirangerfjorden by ferry","De syv systrene",62.107,7.094,"","UNESCO World Heritage fjord. About an hour on the car ferry, past the Seven Sisters and Suitor waterfalls."),
   (R,"Ørnesvingen","Ørnesvingen",62.126,7.165,"","Top of the eleven Eagle Road hairpins, with the widest view of the fjord."),
   (R,"Gudbrandsjuvet","Gudbrandsjuvet",62.330,7.470,"","Walkways over a 25 m deep slot gorge in Valldalen."),
   (R,"Trollstigen","Trollstigen",62.456,7.666,"","Eleven hairpins at 9 % past Stigfossen waterfall, under the peaks Kongen, Dronninga and Bispen. You ride it downhill."),
   (D,"Trollveggen","Trollveggen",62.490,7.740,"+20 km return from Åndalsnes","Europe's tallest vertical rock face, 1,000 m of the 1,700 m wall is sheer.")],
"Brønnøysund – Vega":[
   (D,"Torghatten","Torghatten",65.3983,12.0911,"+29 km return from Brønnøysund and a 30 min walk","The mountain with a hole straight through it. Fits before the ferry if you start early."),
   (R,"Vega World Heritage Centre",None,65.7138,11.9143,"","On Gardsøy at Nes: the story of the eider-down islands, on UNESCO's list since 2004.")],
"Vega – Sandnessjøen (Herøy, Dønna)":[
   (R,"Alstahaug church and the Petter Dass museum",None,65.894,12.3979,"","Medieval church and the museum of the poet-priest, 400 m off the road between Tjøtta and Søvik."),
   (R,"Herøy church",None,65.9731,12.2783,"","Stone church from the 12th century, called the Helgeland cathedral, 1 km from the ferry quay."),
   (R,"De syv søstre from the sea side",None,66.03,12.45,"","The Seven Sisters seen whole across the sound from Herøy and Dønna.")],
"Sandnessjøen – Lovund":[
   (R,"Among the Lurøy islands",None,66.39,12.65,"","Up to two hours on the car ferry, which calls at small islands on request on the way out."),
   (R,"Lundeura on Lovund",None,66.369,12.3644,"","Puffins by the thousand nest in the scree under Lovundfjellet, 15 minutes' walk from the village. They come ashore in the evening.")],
"Lindesnes fyr – Borhaug (Farsund, Lista)":[
   (R,"Lyngdalsfjorden cycle path",None,58.123,6.9791,"","The old road outside the tunnels, right on the water."),
   (R,"Farsund",None,58.0948,6.8047,"","White harbour town. The old privateer village of Loshavn is 3 km to the south."),
   (R,"The Lista beaches",None,58.0818,6.65,"","Flat moraine coast with long white beaches, on the route at Østhassel.")],
"Borhaug – Flekkefjord (Åpta, Kvinesdal)":[
   (R,"Lista fyr","Lista fyr",58.1093,6.5669,"","Granite lighthouse, 34 m high, and a bird station on the open North Sea."),
   (R,"The north coast of Lista",None,58.1543,6.6264,"","About 11 km of gravel road above the sea towards Åpta."),
   (R,"Fedafjorden",None,58.266,6.819,"","Narrow fjord followed along its west shore before the drop to Flekkefjord.")],
"Hjelmeland – Sauda":[
   (R,"Jøsenfjorden",None,59.250,6.170,"","Crossed on the Hjelmeland–Nesvik ferry, with steep fjord walls to the east."),
   (R,"Erfjord and Sandsfjorden",None,59.400,6.230,"","The road climbs between small fjords and crosses Sandsfjorden on a high bridge."),
   (R,"Svandalsfossen",None,59.625,6.2907,"","Waterfall of 180 m beside the road, with steps up along the spray.")],
"Sauda – Odda (Saudafjellet, Røldalsfjellet)":[
   (R,"Allmannajuvet",None,59.6562,6.4466,"","Gorge of the old zinc mines with Peter Zumthor's museum buildings, 7 km above Sauda."),
   (R,"Saudafjellet",None,59.7568,6.7086,"","A narrow national tourist road to 974 m, with little traffic."),
   (R,"The old road over Røldalsfjellet",None,59.8437,6.726,"","The old main road over the top at 1,066 m, instead of the tunnel."),
   (R,"Låtefossen","Låtefossen",59.948,6.584,"","Twin 165 m waterfall that crosses under the road bridge.")],
"Odda – Jondal (Sørfjorden, Utne)":[
   (D,"Buerbreen","Buerbreen",60.030,6.420,"+14 km return from Odda and a 3 h hike","An arm of the Folgefonna glacier at the head of a green valley."),
   (R,"Sørfjorden orchards",None,60.260,6.574,"","The quiet west side of the fjord through fruit farms under Folgefonna."),
   (R,"Agatunet and Utne",None,60.424,6.6217,"","A cluster of old farmhouses at Aga, then Utne with its old hotel and the Hardanger folk museum."),
   (R,"Utne to Jondal",None,60.3439,6.3803,"","Quiet tourist road round the tip of the Folgefonna peninsula, past Herand.")],
"Tørvikbygd – Bergen (boat from Jondal)":[
   (R,"The Hardangerfjord crossing",None,60.288,6.21,"","Twenty minutes on the ferry from Jondal, with the Folgefonna peninsula behind."),
   (R,"Fusa",None,60.2411,5.7513,"","Lake and forest country between two fjords, then the ferry from Venjaneset to Hatvik."),
   (R,"Bryggen, Bergen","Bryggen, Bergen",60.397,5.324,"","The Hanseatic wharf, UNESCO World Heritage, at the end of the stage."),
   (D,"Fløyen","Fløyen",60.395,5.343,"Funicular or a 1 h walk","View over the city, the seven mountains and the islands to the west.")],
"Ølen – Rosendal (Skånevik ferry)":[
   (R,"Skånevik",None,59.7333,5.933,"","White wooden village on the fjord, where the ferry leaves."),
   (R,"The Matre mountain road",None,59.8924,6.0198,"","Quiet county road from the fjord over 362 m to Rosendal."),
   (D,"Baroniet Rosendal",None,59.9895,6.029,"+3 km return","Manor from 1665 with a rose garden under 1,400 m peaks, above the village.")],
"Rosendal – Bergen (Gjermundshamn, Fusa)":[
   (D,"Bondhusdalen",None,60.0865,6.2873,"+54 km return from Rosendal, an extra day","A gravel road to Bondhusvatnet, a lake under an arm of the Folgefonna glacier."),
   (R,"The Hardangerfjord crossing",None,60.0614,5.9201,"","Twenty minutes on the ferry from Årsnes to Gjermundshamn, with the Folgefonna peninsula behind."),
   (R,"Bryggen, Bergen","Bryggen, Bergen",60.397,5.324,"","The Hanseatic wharf, UNESCO World Heritage, at the end of the stage."),
   (D,"Fløyen","Fløyen",60.395,5.343,"Funicular or a 1 h walk","View over the city, the seven mountains and the islands to the west.")],
"Rutledal – Balestrand (Sognefjord)":[
   (R,"Sognefjorden crossing",None,61.09,5.24,"","The ferry crosses the outer fjord, 205 km from its head at Skjolden."),
   (R,"The north shore of Sognefjord",None,61.105,5.508,"","Norway's longest fjord, followed from its mouth to Nordeide."),
   (R,"Balestrand",None,61.2102,6.5377,"","Fjord village in the middle of Sognefjord, reached on the evening boat.")],
"Balestrand – Førde (Gaularfjellet)":[
   (R,"Utsikten",None,61.3516,6.5188,"","Viewing platform over the hairpins, 700 m above Vetlefjorden."),
   (R,"Likholefossen",None,61.3271,6.2729,"","Waterfall with a footbridge over the cascades, by the road."),
   (R,"Rørvikfjellet",None,61.4023,6.226,"","Second pass at 545 m, with hairpins down to the Holsen lakes."),
   (D,"Huldefossen","Huldefossen",61.47,5.96,"+16 km return from Førde","90 m waterfall at Mo, east of Førde.")],
"Åheim – Åheim (Vestkapp and back)":[
   (R,"Vestkapp",None,62.1867,5.126,"","The Kjerringa plateau almost 500 m straight above the Stad sea. The last 3 km climb 350 m."),
   (R,"Ervik",None,62.166,5.1238,"","Sand beach facing the open sea, at the end of the road below Vestkapp."),
   (D,"Hoddevik",None,62.1271,5.1636,"+29 km return with 575 m of climbing each way","Surf beach in a closed bowl of mountains."),
   (D,"Selja monastery",None,62.0444,5.3474,"+21 km return from Kjøde, and a boat from Selje","Ruins of a monastery from about 1100 on the island of Selja.")],
"Åheim – Runde":[
   (R,"Vanylvsfjorden",None,62.1,5.58,"","Fjord road with the Stad peninsula across the water."),
   (R,"Runde miljøsenter",None,62.399,5.6603,"","Environment centre with an exhibition and rooms, by the road just after the bridge."),
   (R,"Lundeura, Runde",None,62.4042,5.6242,"","The puffin colony on the west cliffs, 2 km and 300 m up on the marked path from Goksøyr. Best after six in the evening.")],
"Runde – Ålesund":[
   (R,"Sunnmøre Alps",None,62.38,6.1,"","Seen from the Hareid–Sulesund ferry: sharp peaks rising straight from the fjords."),
   (R,"Ålesund and Aksla","Fjellstua, Ålesund",62.474,6.165,"","Art Nouveau town rebuilt after the fire of 1904. 418 steps lead up Aksla for the view.")],
"Trondheim – Steinkjer (north shore)":[
   (R,"Leksvik to Mosvik",None,63.74,10.82,"","37 km above the fjord on a road with a few hundred cars a day."),
   (R,"Skarnsundbrua",None,63.8435,11.0766,"","Cable-stayed bridge a kilometre long across the sound between Mosvik and Inderøy."),
   (R,"Straumen, Inderøy",None,63.8716,11.2964,"","Village at the tidal stream, then the farmland of Inderøy on to Steinkjer.")],
"Namsos – Kolvereid":[
   (R,"The Lund ferry",None,64.80,11.62,"","Twenty-five minutes across the fjord to Hofles, where the coast road turns off towards Kolvereid.")],
"Stokkvågen – Jektvik (boat from Lovund)":[
   (R,"Arctic Circle",None,66.553,13.1,"","Crossed on the Kilboghamn–Jektvik ferry. A globe on the shore marks the line.")],
"Repvåg – Skipsfjorden":[
   (R,"Porsangerfjorden",None,70.85,25.72,"","Along the fjord under layered slate cliffs, then under the sound to Magerøya, the island of Nordkapp."),
   (R,"Honningsvåg",None,70.9803,25.9778,"","The last town, with shops and the quay of the coastal ship.")],
"Kolvereid – Leka":[
   (R,"The coast road by Gravvik",None,64.9895,11.771,"","53 km of coast road with very little traffic."),
   (R,"Herlaugshaugen",None,65.0922,11.734,"","One of Norway's largest burial mounds, at Skei beside the ferry."),
   (R,"The Leka ring",None,65.0518,11.5529,"","28 km round the island. The red and yellow hills on the west side are a piece of ocean floor, Norway's geological national monument.")],
"Leka – Brønnøysund":[
   (R,"Bindalsfjorden and the Helgeland coast",None,65.18,12.124,"","From here the route runs between the sea and steep granite mountains."),
   (D,"Torghatten","Torghatten",65.397,12.09,"+30 km return from Brønnøysund and a 30 min walk","The mountain with a 160 m long hole straight through it.")],
"Jektvik – Ørnes (Engabreen)":[
   (R,"Braset",None,66.7156,13.6711,"","Viewpoint facing the Engabreen glacier across the fjord. The ice comes down to about 100 m above the sea."),
   (R,"Engabreen and the glacier lake",None,66.7031,13.7336,"","A gravel road from the boat quay along the lake, with a café in season. A path over rock leads on to the ice.")],
"Moskenes – Uttakleiv (Nusfjord)":[
   (R,"Å and Reine","Reine",67.932,13.089,"","The classic Lofoten picture. Red fishing cabins under vertical granite peaks."),
   (D,"Reinebringen","Reinebringen",67.928,13.07,"2 h return on stone steps","448 m viewpoint over Reinefjorden."),
   (R,"Ramberg beach","Ramberg, Flakstad",68.09,13.23,"","Wide white beach right beside the E10."),
   (R,"Nusfjord",None,68.0352,13.3479,"","Preserved fishing village in a rock inlet, 6 km down a dead-end road."),
   (R,"Haukland and Uttakleiv",None,68.2121,13.5213,"","Two white beaches side by side. Uttakleiv faces north-west, into the evening sun.")],
"Uttakleiv – Eggum (Unstad)":[
   (R,"Unstad",None,68.2673,13.5876,"","Surf beach in a bowl of mountains, reached through two short tunnels."),
   (R,"Lofotr Viking Museum, Borg",None,68.2407,13.7569,"","Rebuilt chieftain's longhouse, 83 m long, beside the road."),
   (R,"Eggum",None,68.3081,13.6844,"","Hamlet on the outer coast with a wartime radar fort and open sea to the north.")],
"Eggum – Svolvær (Gimsøya)":[
   (R,"Hov, Gimsøya",None,68.3398,14.1119,"","Flat north shore with a beach and an open horizon."),
   (R,"Henningsvær","Henningsvær",68.153,14.201,"","Fishing village spread over small islands under Vågakallen."),
   (D,"Trollfjorden","Trollfjorden",68.365,14.96,"Boat from Svolvær, 3 h","Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.")],
"Sortland – Nyksund":[
   (R,"The Nyksund road",None,68.96,15.03,"","10 km of gravel along the shore from Høydal, with nothing between you and the open sea."),
   (R,"Nyksund",None,68.9952,15.0098,"","Fishing village abandoned in the 1970s and rebuilt by newcomers, on two islets joined by a breakwater.")],
"Nyksund – Sortland (Stø)":[
   (R,"Stø",None,69.0188,15.124,"","Harbour at the northern tip of Langøya. Whale and seal boats leave from here.")],
"Skipsfjorden – Nordkapp (Gjesvær)":[
   (R,"Gjesvær",None,71.0991,25.3771,"","Fishing village at the end of a 20 km road over the bare plateau of Magerøya."),
   (D,"Gjesværstappan by boat",None,71.13,25.35,"Boat from Gjesvær, booked ahead","Bird islands with puffins, one of Norway's largest gannet colonies and sea eagles overhead."),
   (R,"Nordkapp plateau","Nordkapp",71.1695,25.783,"","The 307 m cliff at 71°10'N and the end of the road."),
   (D,"Knivskjellodden","Knivskjellodden",71.185,25.676,"18 km return hike, 5–6 h","The true northernmost point of the island, 1.5 km further north than Nordkapp.")],
"Stamsund – Storfjord (coastal ship from Bodø)":[
   (R,"Stamsund",None,68.1301,13.8492,"","Fishing village with a hostel and two shops, where the coastal ship lands.")],
"Storfjord – Svolvær":[
   (R,"Gimsøy",None,68.3,14.15,"","Flat island with open sea views and marshland."),
   (R,"Henningsvær","Henningsvær",68.153,14.201,"","Fishing village spread over small islands under Vågakallen."),
   (D,"Trollfjorden","Trollfjorden",68.365,14.96,"Boat from Svolvær, 3 h","Fjord with a 100 m wide mouth and 1,000 m walls. Sea eagles on the way.")],
"Sortland – Harstad":[
   (R,"Kvæfjord",None,68.7726,16.1716,"","Green farming fjord west of Harstad, on a road with little traffic."),
   (D,"Trondenes church",None,68.823,16.563,"+6 km return from the quay in Harstad","Medieval stone church on a headland north of the town.")],
"Andenes – Risøyhamn":[
   (R,"The east coast of Andøya",None,69.1063,15.9639,"","Flat road along Andfjorden through Dverberg, the side of the island the default does not ride.")],
"Finnsnes – Botnhamn (boat from Harstad)":[
   (R,"Bergsbotn","Bergsbotn",69.44,17.468,"","44 m viewing platform over Bergsfjorden."),
   (R,"Tungeneset","Tungeneset",69.494,17.398,"","Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'."),
   (R,"Ersfjordstranda","Ersfjordstranda",69.483,17.43,"","White beach at the head of a steep-sided fjord."),
   (D,"Segla","Segla",69.505,17.6,"+24 km return to Fjordgård and a 3 h hike","The 639 m sail-shaped peak that drops vertically into Mefjorden.")],
"Finnsnes – Botnhamn (coastal ship from Risøyhamn)":[
   (R,"Bergsbotn","Bergsbotn",69.44,17.468,"","44 m viewing platform over Bergsfjorden."),
   (R,"Tungeneset","Tungeneset",69.494,17.398,"","Boardwalk over the rocks facing Okshornan, the 'Devil's Jaw'."),
   (R,"Ersfjordstranda","Ersfjordstranda",69.483,17.43,"","White beach at the head of a steep-sided fjord."),
   (D,"Segla","Segla",69.505,17.6,"+24 km return to Fjordgård and a 3 h hike","The 639 m sail-shaped peak that drops vertically into Mefjorden.")],
"Skaidi – Havøysund":[
   (R,"Havøysund tourist route",None,70.800,24.950,"","Bare rock, sea and sky. Shattered slate cliffs and almost no traffic."),
   (R,"Selvika",None,70.860,24.780,"","Concrete ramp winding down to a beach, one of the tourist route's art stops."),
   (D,"Arctic View","Arctic View",71.010,24.600,"+8 km return, 250 m climb","Hilltop above Havøysund with a view over the Barents Sea and the islands.")],
"Havøysund – Olderfjord":[
   (R,"The same coast southbound",None,70.700,24.950,"","The road back, with Porsangerfjorden opening ahead.")],
"Olderfjord – Repvåg":[
   (R,"Porsangerfjorden",None,70.600,25.300,"","The road hugs the shore under layered slate cliffs. Reindeer on the beach are common.")],
"Egersund – Lauvvik (Jæren coast)":[
   (R,"Jæren beaches",None,58.540,5.745,"","Norway's flattest coast. Sand beaches, dunes and stone walls for 60 km."),
   (D,"Orrestranda","Orrestranda",58.740,5.520,"+8 km return","The longest sand beach in Norway, 5 km of dunes."),
   (D,"Gamle Stavanger","Gamle Stavanger",58.972,5.725,"+30 km return from Sandnes","Old town of white wooden houses above the harbour. The last city before Bergen.")],
"Lauvvik – Hjelmeland (Ryfylke)":[
   (R,"Høgsfjorden",None,58.900,6.064,"","Ten-minute ferry across the mouth of Lysefjord."),
   (D,"Preikestolen","Preikestolen",58.986,6.190,"+18 km return from Jørpeland and a 4 h hike","The flat rock platform 604 m straight above Lysefjord. Needs most of a day."),
   (R,"Tysdalsvatnet",None,59.110,6.100,"","Narrow lake under steep rock walls on the road to Årdal."),
   (R,"Ryfylke fjord country",None,59.200,6.180,"","Orchards, fjord arms and smooth granite domes on the national tourist route.")],
"Hjelmeland – Ølen":[
   (R,"Jøsenfjorden",None,59.250,6.170,"","Crossed on the Hjelmeland–Nesvik ferry, with steep fjord walls to the east."),
   (R,"Erfjord and Sandsfjorden",None,59.400,6.230,"","Fv13 climbs between small fjords and crosses Sandsfjorden on a high bridge."),
   (D,"Sandsfossen","Sandsfossen",59.485,6.260,"+10 km return","Salmon waterfall at the mouth of the Suldalslågen river, with an underwater viewing window."),
   (R,"Vindafjorden",None,59.500,5.900,"","Fv46 follows the fjord shore through Vikedal and Sandeid.")],
"Ølen – Våge (Halsnøy, Stord, Tysnes)":[
   (D,"Langfoss","Langfoss",59.846,6.340,"+95 km return from Ølen on E134","612 m waterfall running straight into Åkrafjorden."),
   (R,"Fjelberg islands",None,59.733,5.737,"","The free ferry from Utbjoa calls at the small islands Borgundøy and Fjelbergøy on its way to Halsnøy."),
   (D,"Halsnøy Abbey","Halsnøy kloster",59.797,5.655,"+2 km return","Ruins of an Augustinian monastery founded in 1163, by the shore just before the Ranavik ferry."),
   (R,"Hardangerfjord mouth",None,59.780,5.560,"","The Ranavik–Skjersholmane ferry crosses the outer end of Hardangerfjorden to Stord."),
   (R,"Tysnes",None,59.980,5.550,"","Quiet island roads between Hardangerfjorden and Bjørnafjorden.")],
"Våge – Bergen":[
   (R,"Bjørnafjorden",None,60.100,5.470,"","Open fjord crossed on the Våge–Halhjem ferry."),
   (R,"Bryggen, Bergen","Bryggen, Bergen",60.397,5.324,"","The Hanseatic wharf, UNESCO World Heritage, at the end of the stage."),
   (D,"Fløyen","Fløyen",60.395,5.343,"Funicular or a 1 h walk","View over the city, the seven mountains and the islands to the west.")],
"Bergen – Rutledal":[
   (R,"Nordhordland bridge",None,60.523,5.280,"","1.6 km bridge that partly floats on pontoons, with a cycle path."),
   (R,"Lindås heath coast",None,60.700,5.180,"","Low heather hills and sheltered sounds, the old coastal farming landscape."),
   (R,"Fensfjorden",None,60.820,5.050,"","Crossed on the Leirvåg–Sløvåg ferry."),
   (D,"Gulatinget","Gulatinget",60.955,5.083,"+8 km return","Site of the Viking Age assembly for western Norway, with a stone monument park by the fjord."),
   (R,"Sognefjord mouth",None,61.070,5.188,"","Rutledal sits where Norway's longest fjord meets the sea.")],
"Rutledal – Førde (Sognefjord mouth)":[
   (R,"Sognefjorden crossing",None,61.090,5.240,"","The ferry crosses the outer fjord, 205 km from its head at Skjolden."),
   (R,"Dalsfjorden",None,61.360,5.400,"","The fjord that Ingolfur Arnarson, the first settler of Iceland, sailed from."),
   (D,"Huldefossen","Huldefossen",61.470,5.960,"+16 km return from Førde","90 m waterfall at Mo, east of Førde.")],
"Førde – Svelgen":[
   (R,"Førdefjorden",None,61.490,5.750,"","The road follows the north shore to Naustdal."),
   (D,"Florø","Florø",61.600,5.030,"+36 km return from the Fv614 junction at Grov","Norway's westernmost town, facing an archipelago of islands and lighthouses."),
   (R,"Ålfotbreen mountains",None,61.720,5.400,"","Bare, stepped sandstone mountains under Norway's westernmost glacier. One of the wettest areas in Europe.")],
"Svelgen – Åheim (Nordfjord)":[
   (R,"Ålfoten",None,61.830,5.650,"","Fjord village under the glacier, on a quiet road along the south shore of Nordfjord."),
   (R,"Nordfjorden crossing",None,61.900,5.740,"","Isane–Stårheim ferry across the outer Nordfjord."),
   (D,"Hornelen","Hornelen",61.856,5.250,"+50 km return on Rv15 towards Måløy for the view","Europe's highest sea cliff, 860 m straight out of the fjord."),
   (D,"Vestkapp, Stad","Vestkapp",62.190,5.130,"+80 km return from Åheim","Plateau 496 m above the sea at the tip of Stad, the stormiest headland on the coast. Hoddevik surf beach is on the way.")],
"Åheim – Ålesund":[
   (R,"Vanylvsfjorden",None,62.100,5.580,"","Fjord road with the Stad peninsula across the water."),
   (D,"Runde","Runde",62.400,5.620,"+60 km return from Gurskøya via Fosnavåg","Bird island with more than 100,000 pairs of seabirds. Puffins come in to the cliffs in the evening until early August."),
   (R,"Sunnmøre Alps",None,62.380,6.100,"","Seen from the Hareid–Sulesund ferry: sharp peaks rising straight from the fjords."),
   (R,"Ålesund and Aksla","Fjellstua, Ålesund",62.474,6.165,"","Art Nouveau town rebuilt after the fire of 1904. 418 steps lead up Aksla for the view.")],
"Ålesund – Midsund":[
   (R,"Haram coast",None,62.560,6.330,"","Farmland and skerries facing the open sea north of Ålesund."),
   (R,"Midfjorden",None,62.620,6.480,"","Brattvåg–Dryna ferry out to the Midsund islands."),
   (D,"Rørsethornet stone stairs","Rørsethornet",62.700,6.720,"3 h hike from Midsund","Sherpa-built staircase of 2,200 stone steps to a 659 m summit above the open sea.")],
"Midsund – Bud":[
   (R,"Otrøya",None,62.700,6.850,"","Island road under steep mountains, with the Romsdal Alps across the fjord."),
   (D,"Varden, Molde","Varden, Molde",62.752,7.150,"+30 km return from Mordalsvågen, 400 m climb","The Molde panorama: 222 snow-capped peaks across the fjord."),
   (R,"Bud and Hustadvika",None,62.907,6.914,"","Fishing village on one of the most exposed stretches of the Norwegian coast.")],
"Batnfjordsøra – Aure":[
   (R,"Bergsøysundet floating bridge",None,63.010,7.930,"","900 m bridge resting on pontoons, part of the island-hopping road east."),
   (R,"Halsafjorden",None,63.060,8.170,"","Crossed on the Kanestraum–Halsa ferry, with the Trollheimen mountains inland."),
   (R,"Arasvikfjorden",None,63.130,8.400,"","The second ferry of the day, out to the islands of Aure.")],
"Aure – Krokstadøra":[
   (R,"Aure coast road",None,63.280,8.750,"","Fv680 winds along sounds and inlets with the island of Hitra on the horizon."),
   (R,"Hemnfjorden",None,63.290,9.090,"","Kyrksæterøra sits at the head of the fjord."),
   (R,"Snillfjorden",None,63.390,9.450,"","Forested fjord arms and very little traffic.")],
"Krokstadøra – Trondheim":[
   (R,"Orkdalsfjorden",None,63.305,9.850,"","Back at Trondheimsfjorden for the last 40 km into the city."),
   (R,"Trondheimsfjorden",None,63.380,10.200,"","The road follows the fjord shore past Børsa and Buvika.")],
"Tyinkrysset – Beitostølen (Slettefjell)":[
   (R,"Vangsmjøse",None,61.130,8.650,"","Long lake under the Grindane peaks on the way down Valdres."),
   (R,"Slettefjell",None,61.190,8.800,"","Gravel toll road over open mountain at about 1,300 m, with the whole Jotunheimen skyline to the north."),
   (D,"Bitihorn","Bitihorn",61.290,8.800,"3 h hike from Fv51 north of Beitostølen","1,607 m summit standing alone above the lake Bygdin.")],
"Beitostølen – Skåbu (Jotunheimvegen)":[
   (R,"Bygdin",None,61.327,8.790,"","Mountain lake 25 km long at 1,060 m, running straight into Jotunheimen."),
   (R,"Jotunheimvegen",None,61.360,9.050,"","45 km gravel toll road at 1,000 to 1,150 m along the lakes Vinstre and Kaldfjorden, between Jotunheimen and the Gudbrandsdalen hills."),
   (R,"Skåbu",None,61.526,9.409,"","One of Norway's highest villages, at about 850 m.")],
"Skåbu – Vågåmo (Murudalen)":[
   (R,"Murudalen",None,61.620,9.200,"","Quiet gravel valley road through pine forest and summer farms."),
   (D,"Ridderspranget","Ridderspranget",61.670,9.030,"+8 km return","Narrow gorge where the river Sjoa is squeezed between rock walls."),
   (D,"Besseggen and Gjende","Gjendesheim",61.495,8.810,"+66 km return from Randsverk, then a full day on foot","Norway's most walked ridge, between the green lake Gjende and the blue Bessvatnet."),
   (R,"Lemonsjøen",None,61.776,9.070,"","Lake at 860 m with the Jotunheimen peaks behind.")],
"Vågåmo – Dombås (Slådalsvegen)":[
   (R,"Slådalsvegen",None,61.990,8.980,"","Gravel toll road over the mountain at about 1,250 m. Jotunheimen behind, Dovrefjell and Rondane ahead."),
   (R,"Lesja",None,62.118,8.864,"","Wide farming valley at 600 m, on the watershed between east and west.")],
}

# The stage names behind the numbers of LANDMARKS: the order of the first plan, which went inland from Lindesnes.
FIRST_PLAN = [
 "Oslo – Tønsberg",
 "Tønsberg – Kragerø",
 "Kragerø – Arendal",
 "Arendal – Mandal",
 "Mandal – Lindesnes fyr",
 "Lindesnes fyr – Evje",
 "Evje – Valle",
 "Valle – Haukeligrend",
 "Haukeligrend – Røldal",
 "Røldal – Eidfjord",
 "Eidfjord – Haugastøl",
 "Haugastøl – Flåm (Rallarvegen)",
 "Flåm – Lærdal (Aurlandsfjellet)",
 "Lærdal – Tyinkrysset (Kongevegen over Filefjell)",
 "Tyinkrysset – Turtagrø (Tindevegen)",
 "Turtagrø – Lom (Sognefjellet)",
 "Lom – Dombås",
 "Dombås – Berkåk (Dovrefjell)",
 "Berkåk – Trondheim",
 "Trondheim – Steinkjer",
 "Steinkjer – Namsos",
 "Namsos – Foldereid",
 "Foldereid – Brønnøysund",
 "Brønnøysund – Sandnessjøen",
 "Sandnessjøen – Jektvik",
 "Jektvik – Ørnes",
 "Ørnes – Bodø",
 "Moskenes – Leknes (Lofoten)",
 "Leknes – Svolvær",
 "Svolvær – Sortland",
 "Sortland – Andenes",
 "Gryllefjord – Botnhamn (Senja)",
 "Brensholmen – Tromsø",
 "Tromsø – Olderdalen (Lyngen)",
 "Olderdalen – Burfjord",
 "Burfjord – Alta",
 "Alta – Skaidi",
 "Skaidi – Repvåg",
 "Repvåg – Nordkapp",
]
_BY_NAME = dict(VLANDMARKS)
for _i, _n in enumerate(FIRST_PLAN, 1):
    _BY_NAME.setdefault(_n, LANDMARKS.get(_i, []))


def landmarks_for(name):
    """the landmarks and detours of a stage, whichever list the stage is in"""
    return _BY_NAME.get(name, [])
