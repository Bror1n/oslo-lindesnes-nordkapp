"""Tunnels under the sea. The height model has the sea surface there, so the router sees a flat road and counts no
climbing in them. This table puts the dip back: in the app's profile and climbing curve (app_build.py), and in the
climbing figures of the older map and the route text (build.py, docs_update.py).

name -> (metres below sea level at the lowest point, gradient of the ramps in per cent as drawn, the gradient as it is said)
Nordkapptunnelen: 6.9 km, 212 m below sea level; sources give 9 or 10 % for the ramps.
Nappstraumtunnelen: 1.8 km, 63 m below sea level, 8 %."""
SUBSEA = {"Nordkapptunnelen": (212, 9, "9 to 10 %"), "Nappstraumtunnelen": (63, 8, "8 %")}
# For the scripts that do not look up tunnels themselves: the stages these tunnels are on. app_build.py checks it.
ON_STAGE = {"Repvåg – Nordkapp": ["Nordkapptunnelen"], "Moskenes – Leknes (Lofoten)": ["Nappstraumtunnelen"],
            "Moskenes – Uttakleiv (Nusfjord)": ["Nappstraumtunnelen"], "Repvåg – Skipsfjorden": ["Nordkapptunnelen"]}


def extra_up(stage_name):
    """metres of climbing the router did not count on this stage"""
    return sum(SUBSEA[n][0] for n in ON_STAGE.get(stage_name, []))
