"""Technology Center — Work.

A timber-and-glass skillion pavilion: plaster infill between exposed posts,
a clerestory band under the high south edge, two wide workstation windows
(desks, glowing monitors, chairs) either side of a glazed door under a
cantilevered concrete canopy, plus planters and meadow planting so the
modern box sits easily in the countryside.

Local footprint 9.5 x 5.4, door at +Z, site position (20, -11.2).
"""

import kit as K

SPEC = {
    "prefix": "TechnologyCenter",
    "collection": "Building_Technology_Center",
    "position": (20.0, -11.2),
    "glb": "technology_center.glb",
    "render": "tech_center",
}

W, D = 9.5, 5.4
BASE, WALL = 0.5, 3.1
TOP = BASE + WALL                     # 3.6
FRONT = D / 2                         # 2.7
EAVE_Z = FRONT + 0.7                  # 3.4
ROOF_BACK = 3.52
ROOF_FRONT = 4.42


def build():
    front = K.Face((0, 0, FRONT), "front")
    east = K.Face((W / 2, 0, 0), "east")
    west = K.Face((-W / 2, 0, 0), "west")

    K.foundation(W, D, BASE, material="MAT_concrete", skirt="MAT_stoneDark")

    # ---------------------------------------------------------------- walls
    K.box("Wall", (W, WALL, D), (0, BASE + WALL / 2, 0), "MAT_plaster")
    for sx in (-1, 1):
        for sz in (-1, 1):
            K.box(f"CornerPost{sx}{sz}", (0.26, WALL, 0.26),
                  (sx * (W / 2 - 0.02), BASE + WALL / 2, sz * (D / 2 - 0.02)),
                  "MAT_timber")
    for s in (-1, 1):
        K.box(f"SidePost{s}", (0.2, WALL, 0.2), (s * (W / 2 + 0.01), BASE + WALL / 2, 0.2),
              "MAT_timber")
    K.box("BaseBand", (W + 0.1, 0.22, D + 0.1), (0, BASE + 0.11, 0), "MAT_timberDark")
    K.box("HeadBand", (W + 0.06, 0.2, D + 0.06), (0, TOP - 0.1, 0), "MAT_timber")
    K.box("WallHead", (W - 0.04, 0.14, D - 0.04), (0, TOP + 0.04, 0), "MAT_timberDark")

    # ----------------------------------------------------------------- roof
    under_at, top_at, ang = K.skill_roof(
        W + 0.9, D + 1.35, -(FRONT + 0.65), ROOF_BACK, ROOF_FRONT,
        thickness=0.22, ribs=5, fascia=0.34)

    # ------------------------------------------------------------------ sides
    # Side walls continue up into the wedge under the skillion so no slot of
    # daylight shows between wall head and roof.
    for s in (-1, 1):
        K.prism_x(f"SideWedge{s}", s * (W / 2 - 0.03),
                  [(-FRONT, TOP - 0.02), (FRONT, TOP - 0.02),
                   (FRONT, under_at(FRONT) + 0.02)],
                  0.1, "MAT_plaster")
        # timber rake along the sloped top edge
        K.box(f"SideRake{s}", (0.12, 0.16, D + 0.1),
              (s * (W / 2 + 0.02), (under_at(FRONT) + under_at(-FRONT)) / 2,
               (FRONT - FRONT) / 2), "MAT_timberDark", (-ang, 0, 0))

    # --------------------------------------------------------- clerestory
    band_lo, band_hi = TOP + 0.05, under_at(FRONT) - 0.02
    K.box("ClerestoryBack", (W - 0.3, band_hi - band_lo, 0.02),
          (0, (band_lo + band_hi) / 2, FRONT - 0.02), "MAT_timberDark", cast=False)
    K.box("ClerestoryGlass", (W - 0.3, band_hi - band_lo - 0.08, 0.02),
          (0, (band_lo + band_hi) / 2, FRONT + 0.02), "MAT_glass", cast=False)
    for i in range(6):
        u = -W / 2 + 0.4 + i * (W - 0.8) / 5
        K.box(f"ClerestoryMull{i}", (0.08, band_hi - band_lo, 0.1),
              (u, (band_lo + band_hi) / 2, FRONT + 0.05), "MAT_metal", cast=False)
    for y in (band_lo, band_hi - 0.06):
        K.box(f"ClerestoryRail{int(y * 10)}", (W - 0.28, 0.07, 0.12),
              (0, y, FRONT + 0.05), "MAT_metal", cast=False)

    # ------------------------------------------------------ workstation bays
    for i, u in enumerate((-3.0, 3.0)):
        K.window(front, f"WorkWindow{i}", u, BASE + 1.95, 0.02, 2.5, 1.9,
                 cols=2, rows=1, display=True)
        for j, off in enumerate((-0.62, 0.62)):
            K.desk(front, f"WS{i}{j}", u + off, BASE + 1.28, 0.02, width=1.4)

    # Glazed entrance in the middle, canopy above it
    K.box("DoorReveal", (1.9, 2.6, 0.1), (0, BASE + 1.3, FRONT - 0.02),
          "MAT_timberDark")
    K.box("DoorGlass", (1.5, 2.3, 0.02), (0, BASE + 1.32, FRONT + 0.05), "MAT_glass",
          cast=False)
    for s in (-1, 1):
        K.box(f"DoorStile{s}", (0.1, 2.44, 0.07), (s * 0.78, BASE + 1.3, FRONT + 0.07),
              "MAT_metalDark")
    K.box("DoorRailTop", (1.6, 0.1, 0.07), (0, BASE + 2.46, FRONT + 0.07), "MAT_metalDark")
    K.box("DoorRailMid", (1.6, 0.08, 0.07), (0, BASE + 1.36, FRONT + 0.07), "MAT_metalDark")
    K.box("DoorRailBottom", (1.6, 0.1, 0.07), (0, BASE + 0.16, FRONT + 0.07),
          "MAT_metalDark")
    K.box("DoorHandle", (0.05, 0.4, 0.06), (0.52, BASE + 1.1, FRONT + 0.12), "MAT_metal")

    # Cantilevered concrete canopy on two slim steel posts
    K.box("Canopy", (2.9, 0.16, 1.25), (0, 3.46, FRONT + 0.55), "MAT_concrete")
    K.box("CanopyEdge", (2.96, 0.1, 0.1), (0, 3.4, FRONT + 1.16), "MAT_metalDark")
    for s in (-1, 1):
        K.box(f"CanopyPost{s}", (0.1, 3.4, 0.1), (s * 1.25, 1.7, FRONT + 0.98),
              "MAT_metal")
    # Warm downlight under the canopy
    K.box("CanopyLamp", (0.3, 0.05, 0.22), (0, 3.36, FRONT + 0.85), "MAT_lantern",
          cast=False)

    # --------------------------------------------------------------- ground
    K.box("EntryStep", (2.6, 0.16, 0.8), (0, 0.08, FRONT + 0.55), "MAT_concrete")
    K.apron("EntryApron", 0, FRONT + 1.45, 3.2, 1.3, "MAT_concrete", y=0.045)
    K.apron("Walk", 0, FRONT + 2.35, 1.6, 0.9, "MAT_path", y=0.04)

    # ------------------------------------------------------------ planting
    for s in (-1, 1):
        K.box(f"Planter{s}", (1.5, 0.46, 0.72), (s * 2.75, 0.23, FRONT + 1.15),
              "MAT_woodPale")
        K.box(f"PlanterSoil{s}", (1.34, 0.1, 0.56), (s * 2.75, 0.48, FRONT + 1.15),
              "MAT_stoneDark")
        K.hedge(s * 2.75, FRONT + 1.15, 1.24, 0.5, height=0.34,
                name=f"PlanterHedge{s}", material="MAT_hedge")
        K.flowers(s * 2.75, FRONT + 1.15, 1.0, 0.4, 3, seed=41 + s,
                  name=f"PlanterFlower{s}")

    K.shrub(-W / 2 - 0.85, FRONT - 0.4, 0.6, name="WestShrub")
    K.shrub(-W / 2 - 0.55, FRONT + 0.7, 0.42, material="MAT_shrubDark", name="WestShrub2")
    K.rocks(-W / 2 - 0.35, FRONT + 1.4, 4, spread=1.1, seed=17, name="TechRock")
    K.flowers(-W / 2 - 0.7, FRONT + 1.1, 1.2, 0.8, 4, seed=63, name="TechFlower")

    # Board on a post clear of the windows, east end
    K.sign(W / 2 + 0.55, FRONT + 1.0, width=1.35, height=2.0, rotation=-0.1,
           name="TechSign", bars=1, board="MAT_woodPale")

    # Narrow side windows (the orbit camera sees the east face)
    K.window(east, "EastWindow", -0.9, BASE + 2.05, 0.02, 1.5, 1.3, cols=2, rows=1)
    K.window(west, "WestWindow", 0.6, BASE + 2.05, 0.02, 1.2, 1.2, cols=1, rows=2)
