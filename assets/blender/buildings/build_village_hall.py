"""Village Hall — Civic.

Phase 4 refinement: the hall is the village's landmark — a broader,
taller civic massing (12.0 x 4.2 footprint, 3.9 walls) under a steep
tiled gable, with a WIDE covered entrance porch (four posts, beams,
hipped roof) over tall double doors, a stone stair down to the village
path, a front garden strip fenced along the path, side windows for the
orbit camera and a noticeboard beside the door.

Local coords: origin at the hall centre. Site position (0, -18.2).
World mapping: world_z = -18.2 + local_z (entrance faces +z / south),
world_x = local_x. The village path (map row 9) runs at world z
-15 .. -14 — i.e. local z 3.2 .. 4.2 — so every ground element stays
north of local z 3.15 except the entry stair, which deliberately
meets the path.
"""

import kit as K

SPEC = {
    "prefix": "VillageHall",
    "collection": "Building_Village_Hall",
    "position": (0.0, -18.2),
    "glb": "village_hall.glb",
    "render": "village_hall",
}

W, D = 12.0, 4.2
BASE, WALL = 0.6, 3.9
TOP = BASE + WALL          # 4.5 — the tallest wall in the village
PITCH, OVER = 0.55, 0.85
FRONT = D / 2              # 2.1  (world z -16.1)


def build():
    front = K.Face((0, 0, FRONT), "front")
    east = K.Face((W / 2, 0, 0), "east")
    west = K.Face((-W / 2, 0, 0), "west")

    K.foundation(W, D, BASE)

    # ---------------------------------------------------------------- walls
    K.box("Wall", (W, WALL, D), (0, BASE + WALL / 2, 0), "MAT_plasterWarm")
    for sx in (-1, 1):
        for sz in (-1, 1):
            K.box(f"CornerPost{sx}{sz}", (0.26, WALL, 0.26),
                  (sx * (W / 2 - 0.03), BASE + WALL / 2, sz * (D / 2 - 0.03)),
                  "MAT_timber")
    # Mid posts articulate the long facades (civic rhythm, not a bare box).
    for s in (-1, 1):
        K.box(f"FrontPost{s}", (0.2, WALL, 0.2),
              (s * 3.7, BASE + WALL / 2, FRONT + 0.01), "MAT_timber")
        K.box(f"PostBack{s}", (0.2, WALL, 0.2),
              (s * 3.7, BASE + WALL / 2, -(FRONT + 0.01)), "MAT_timber")
        K.box(f"SidePost{s}", (0.22, WALL, 0.22),
              (s * (W / 2 + 0.01), BASE + WALL / 2, 0), "MAT_timber")
        K.box(f"SideLintel{s}", (0.2, 0.22, D),
              (s * (W / 2 + 0.02), TOP - 0.22, 0), "MAT_timber")
        K.box(f"SideSill{s}", (0.18, 0.18, D),
              (s * (W / 2 + 0.01), BASE + 0.4, 0), "MAT_timber")
    K.box("BaseBand", (W + 0.06, 0.22, D + 0.06), (0, BASE + 0.11, 0), "MAT_timberDark")
    K.box("HeadBand", (W + 0.04, 0.24, D + 0.04), (0, TOP - 0.12, 0), "MAT_timber")
    K.box("FrontLintel", (W, 0.24, 0.22), (0, TOP - 0.22, FRONT), "MAT_timber")

    # ------------------------------------------------------------ main roof
    # Steeper pitch + deep overhang + seam rows: the landmark silhouette.
    K.roof(W, D, TOP, pitch=PITCH, overhang=OVER, gable_mat="MAT_plasterWarm",
           seams=9)

    # ------------------------------------------------- windows (orbit faces)
    K.window(front, "FrontWindowW", -4.6, BASE + 2.3, 0.02, 1.7, 1.7,
             cols=3, rows=2)
    for i, u in enumerate((-1.05, 1.05)):
        K.window(east, f"SideWindow{i}", u, BASE + 2.3, 0.02, 1.6, 1.6,
                 cols=3, rows=2)
    K.window(west, "WestWindow", 0.6, BASE + 2.25, 0.02, 1.5, 1.5,
             cols=2, rows=2)

    # ------------------------------------------------------- double doors
    K.door(front, "HallDoor", 0, BASE + 1.4, 0.02, width=2.8, height=2.7,
           double=True)
    K.box("DoorLintel", (3.7, 0.3, 0.2), (0, BASE + 3.0, FRONT + 0.03),
          "MAT_timber")
    for s in (-1, 1):
        K.wall_lamp(front, s * 1.85, BASE + 2.45,
                    name=f"EntryLamp{'L' if s < 0 else 'R'}")

    # ------------------------------------------- wide covered entrance porch
    # Deck sits just north of the village path (local z <= 3.15).
    K.box("PorchDeck", (6.4, 0.18, 1.1), (0, BASE - 0.09, FRONT + 0.5),
          "MAT_stone")
    K.box("PorchDeckEdge", (6.7, 0.14, 1.2), (0, BASE - 0.2, FRONT + 0.5),
          "MAT_stoneDark")
    for sx in (-1, 1):
        for sz, dz in ((0, 0.1), (1, 1.0)):
            K.box(f"PorchPost{sx}{sz}", (0.2, 3.5, 0.2),
                  (sx * 2.95, BASE + 1.75, FRONT + dz), "MAT_timber")
        K.box(f"PorchBrace{sx}", (0.13, 0.8, 0.13),
              (sx * 2.95, BASE + 3.2, FRONT + 1.02), "MAT_timber", (0.5, 0, 0))
    K.box("PorchBeam", (6.6, 0.26, 0.24), (0, BASE + 3.45, FRONT + 1.05),
          "MAT_timberDark")
    for s in (-1, 1):
        K.box(f"PorchBeamSide{s}", (0.24, 0.26, 1.3),
              (s * 2.95, BASE + 3.45, FRONT + 0.5), "MAT_timberDark")
    K.hip_roof("PorchRoof", 0, FRONT + 0.55, 7.2, 2.2, BASE + 3.52, 1.1,
               roof_mat="MAT_roof", edge_mat="MAT_roofEdge")

    # Stone stair: deck (top y 0.6) down onto the village path.
    K.box("EntryStep0", (3.0, 0.4, 0.34), (0, 0.2, FRONT + 1.07), "MAT_stone")
    K.box("EntryStep1", (3.1, 0.2, 0.34), (0, 0.1, FRONT + 1.41), "MAT_stoneDark")

    # Noticeboard on the front wall, east of the porch.
    K.box("NoticePostA", (0.1, 1.5, 0.1), (3.75, 0.75, FRONT + 0.05),
          "MAT_timberDark")
    K.box("NoticePostB", (0.1, 1.5, 0.1), (5.55, 0.75, FRONT + 0.05),
          "MAT_timberDark")
    K.box("NoticeBoard", (1.9, 0.8, 0.12), (4.65, BASE + 2.15, FRONT + 0.02),
          "MAT_woodLight")
    K.box("NoticeTitle", (1.2, 0.14, 0.03), (4.4, BASE + 2.32, FRONT + 0.09),
          "MAT_timberDark", cast=False)

    # --------------------------------------- front garden (north of the path)
    # Two fenced beds flanking the porch; the fence line stops at the path.
    for s in (-1, 1):
        x = s * 4.5
        K.box(f"GardenLawn{s}", (2.2, 0.06, 0.9), (x, 0.05, 2.68),
              "MAT_hedge", cast=False)
        K.hedge(x, 3.0, 2.0, 0.36, name=f"GardenHedge{s}")
        K.flowers(x, 2.5, 1.9, 0.5, 6, seed=71 + s, name=f"GardenFlower{s}")
        K.shrub(s * 5.45, 2.35, 0.48, name=f"GardenShrub{s}")
    K.fence([(3.5, 3.14), (5.6, 3.14), (5.6, 2.2)], name="HallFenceE")
    K.fence([(-3.5, 3.14), (-5.6, 3.14), (-5.6, 2.2)], name="HallFenceW")
    K.rocks(5.3, 2.9, 2, spread=0.7, seed=23, name="HallRock")
