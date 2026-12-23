# Heads-up notes per stage for the web app. The facts come from RUTE.md ("Things that decide the route").
STAGE_NOTES = {
 "Tønsberg – Kragerø": ["The summer bike ferry Helgeroa–Langesund cuts about 25 km."],
 "Kragerø – Arendal": ["Two boats on cycle route 1: the Kragerø–Stabbestad ferry and the small passenger boat from Øysang to Risør. Check the Øysang timetable before you leave Kragerø, because without it you have to ride around the fjord."],
 "Lindesnes fyr – Evje": ["38 km of gravel side roads up the Mandal valley. Fv455 and Fv42 are the paved alternative."],
 "Haukeligrend – Røldal": ["The Haukeli and Røldal tunnels on the E134 are closed to bikes. The track uses the old road over Dyrskar, which opens when the snow is cleared, normally in June."],
 "Røldal – Eidfjord": ["The Seljestad tunnel is closed to bikes. The track uses the old road through Seljestadjuvet.",
                       "The ferry to Kinsarvik comes after the quiet west side of Sørfjorden from Odda."],
 "Eidfjord – Haugastøl": ["Hardangervidda has no shops. Carry a full day of food."],
 "Haugastøl – Flåm (Rallarvegen)": ["69 km of gravel over Finse. Usually rideable from mid to late July.",
                                     "If snow remains between Finse and Hallingskeid, take the train for that section.",
                                     "The descent from Myrdal to Flåm is steep and loose."],
 "Flåm – Lærdal (Aurlandsfjellet)": ["The Lærdal tunnel is closed to bikes, so the track climbs over Aurlandsfjellet."],
 "Lærdal – Tyinkrysset (Kongevegen over Filefjell)": ["The Fodnes and Amla tunnels are closed to bikes, so you cannot ride from Lærdal to Sogndal. The track climbs east on the old King's Road over Filefjell instead."],
 "Tyinkrysset – Turtagrø (Tindevegen)": ["Tindevegen is a private toll road, free for bikes, open in summer only."],
 "Trondheim – Steinkjer": ["The E6 north of Trondheim is a busy stretch."],
 "Brønnøysund – Sandnessjøen": ["Forvik–Tjøtta has few departures. Plan the day around it."],
 "Sandnessjøen – Jektvik": ["The Kilboghamn–Jektvik ferry crosses the Arctic Circle."],
 "Jektvik – Ørnes": ["The Svartisen tunnel on Fv17 is closed to bikes. The track takes the Vassdalsvik–Ørnes ferry around it, which has few departures."],
 "Moskenes – Leknes (Lofoten)": ["Bodø–Moskenes takes 3 to 4 hours. Bikes go as foot passengers.",
                                  "The E10 in Lofoten is busy in July. Ride early in the morning or in the light evening."],
 "Leknes – Svolvær": ["The E10 in Lofoten is busy in July. Ride early in the morning or in the light evening."],
 "Svolvær – Sortland": ["The track takes the quiet north side of Austvågøya via Laukvik. The E10 through the Sløverfjord tunnel is 30 km shorter."],
 "Sortland – Andenes": ["Andenes–Gryllefjord runs in summer only, about 3 departures a day, and depends on the weather. It normally runs until late August.",
                        "If it is cancelled, the fallback is the E10 and E6 through Bjerkvik and Nordkjosbotn, about 2 days longer."],
 "Gryllefjord – Botnhamn (Senja)": ["Mefjordvær and Husøy are worthwhile dead-end detours.",
                                     "Botnhamn–Brensholmen runs in summer only, normally until late August."],
 "Olderdalen – Burfjord": ["The new E6 tunnels at Kvænangsfjellet are closed to bikes. The track uses the old road over the mountain.",
                            "The E6 from Olderdalen to Alta is a busy stretch."],
 "Burfjord – Alta": ["Stop by the bike shop in Alta and confirm the bike boxes for the trip home.",
                     "The E6 from Olderdalen to Alta is a busy stretch."],
 "Alta – Skaidi": ["Very few shops between Alta, Skaidi and Olderfjord. Carry a full day of food."],
 "Skaidi – Repvåg": ["Very few shops between Alta, Skaidi and Olderfjord. Carry a full day of food."],
 "Repvåg – Nordkapp": ["The Nordkapp tunnel (6.9 km, under the sea, 9 % ramps) and the Honningsvåg tunnel are open to bikes. Bring strong lights and a reflective vest."],
}
# Suggested rest days: an extra night in these towns (RUTE.md: Flåm or Lom, Trondheim, Lofoten, Tromsø).
# By town, not by stage, so that they stay when an alternative changes the stages. Bergen stands in for Flåm on the coast alternative.
REST_AFTER = ["Flåm", "Bergen", "Trondheim", "Svolvær", "Tromsø"]
START_DATE = "2027-07-07"
# Names for ferries the router chose itself, where the quay names are known from RUTE.md.
FERRY_NAMES = {
 ("Kragerø", "Risør"): "Kragerø – Stabbestad",
 ("Odda", "Kinsarvik"): "Utne – Kinsarvik",
 ("Halsa, Meløy", "Ørnes"): "Vassdalsvik – Ørnes",
}
# Detours whose turn-off is not the point of the track nearest to the sight: name -> where you leave the route.
DETOUR_FROM = {"Langfoss": (59.6069, 5.8068)}      # from Ølen, although Halsnøy is closer as the crow flies
