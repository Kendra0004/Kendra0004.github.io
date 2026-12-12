"""Village Library — Education.

A plank-walled timber reading house with a hipped entrance portico, two tall
book windows (coloured spines behind the glass), a tiled gable roof with
porch depth, a hanging sign and a fenced reading garden with a bench, hedge
and stepping stones.

Local footprint 8.0 x 4.6, door at +Z, site position (-23, -12.3).
"""

import math

import kit as K

SPEC = {
    "prefix": "VillageLibrary",
    "collection": "Building_Library",
    "position": (-23.0, -12.3),
    "glb": "village_library.glb",
    "render": "library",
}

W, D = 8.0, 4.6
BASE, WALL = 0.45, 3.5
TOP = BASE + WALL                      # 3.95
PITCH, OVER = 0.5, 0.8
FRONT = D / 2                          # 2.3


def build():
    front = K.Face((0, 0, FRONT), "front")
    east = K.Face((W / 2, 0, 0), "east")
    west = K.Face((-W / 2, 0, 0), "west")

    K.foundation(W, D, BASE)

    # ---------------------------------------------------------------- walls
    K.box("Wall", (W, WALL, D), (0, BASE + WALL / 2, 0), "MAT_woodPale")
    for u in (-W / 2, 0, W / 2):
        K.box(f"PostFront{u}", (0.2, WALL, 0.2), (u, BASE + WALL / 2, FRONT),
              "MAT_timber")
        K.box(f"PostBack{u}", (0.2, WALL, 0.2), (u, BASE + WALL / 2, -FRONT),
              "MAT_timber")
    for s in (-1, 1):
        K.box(f"PostSide{s}", (0.2, WALL, 0.2),
              (s * (W / 2 + 0.01), BASE + WALL / 2, 0), "MAT_timber")
        K.box(f"SideLintel{s}", (0.18, 0.22, D),
              (s * (W / 2 + 0.02), TOP - 0.22, 0), "MAT_timber")
        K.box(f"SideSill{s}", (0.16, 0.16, D),
              (s * (W / 2 + 0.01), BASE + 0.38, 0), "MAT_timber")

    K.box("Lintel", (W, 0.24, 0.22), (0, TOP - 0.22, FRONT), "MAT_timber")
    K.box("Sill", (W, 0.18, 0.18), (0, BASE + 0.38, FRONT), "MAT_timber")
    K.box("WallHead", (W - 0.04, 0.18, D - 0.04), (0, TOP + 0.05, 0), "MAT_timberDark")

    # Vertical plank battens — the library reads as a timber reading room,
    # not as another plaster house.
    K.battens(front, "BattenW", -3.9, -3.35, BASE + 0.55, TOP - 0.3, step=0.5)
    K.battens(front, "BattenE", 3.35, 3.9, BASE + 0.55, TOP - 0.3, step=0.5)
    K.battens(east, "BattenS", -1.9, 1.9, BASE + 0.5, TOP - 0.45, step=0.5)

    # ----------------------------------------------------------------- roof
    K.roof(W, D, TOP, pitch=PITCH, overhang=OVER, gable_mat="MAT_plasterWarm")

    # ------------------------------------------------------- book windows
    for i, u in enumerate((-2.45, 2.45)):
        K.window(front, f"BookWindow{i}", u, BASE + 1.95, 0.02, 1.7, 1.9,
                 cols=2, rows=0, display=True)
        K.books(front, f"BookShelf{i}", u, BASE + 1.95, 0.02, 1.7, 1.9,
                seed=7 + i)

    # East side reading window (the orbit camera sees this face)
    K.window(east, "SideWindow", -0.6, BASE + 2.0, 0.02, 1.7, 1.6, cols=2, rows=1,
             display=True)
    K.books(east, "SideShelf", -0.6, BASE + 2.0, 0.02, 1.7, 1.6, seed=31, shelves=1)

    # Small shoji on the west face, toward the garden
    K.window(west, "GardenWindow", 0.6, BASE + 1.95, 0.02, 1.1, 1.3, cols=1, rows=2)

    # ------------------------------------------------------------ entrance
    K.door(front, "Door", 0, BASE + 1.15, 0.02, width=1.4, height=2.25)

    # Entrance portico: stone platform, four posts, hipped roof
    K.box("PorticoDeck", (3.1, 0.18, 1.6), (0, 0.36, FRONT + 0.8), "MAT_stone")
    K.box("PorticoDeckEdge", (3.3, 0.12, 1.7), (0, 0.24, FRONT + 0.8), "MAT_stoneDark")
    for sx in (-1, 1):
        for sz in (0, 1):
            K.box(f"PorticoPost{sx}{sz}", (0.16, 2.95, 0.16),
                  (sx * 1.42, 1.94, FRONT + 0.12 + sz * 1.36), "MAT_timber")
        K.box(f"PorticoBrace{sx}", (0.12, 0.75, 0.12),
              (sx * 1.42, 3.2, FRONT + 1.34), "MAT_timber", (0.5, 0, 0))
    K.box("PorticoBeam", (3.3, 0.22, 0.2), (0, 3.4, FRONT + 1.42), "MAT_timberDark")
    for s in (-1, 1):
        K.box(f"PorticoBeamSide{s}", (0.2, 0.22, 1.6),
              (s * 1.42, 3.4, FRONT + 0.72), "MAT_timberDark")
    K.hip_roof("PorticoRoof", 0, FRONT + 0.72, 3.9, 2.3, 3.47, 0.95,
               roof_mat="MAT_roof", edge_mat="MAT_roofEdge")

    # Warm lanterns on the wall either side of the door (under the porch)
    for s in (-1, 1):
        K.wall_lamp(front, s * 1.12, 2.55, name=f"EntryLamp{'L' if s < 0 else 'R'}")

    K.steps(front, "EntryStep", 0, FRONT + 1.6, width=2.6, count=2, rise=0.14,
            run=0.32, material="MAT_stoneDark")

    # Returned-books shelf beside the door
    K.box("ReturnShelf", (0.55, 0.75, 0.34), (1.2, 0.42, FRONT + 0.2), "MAT_timber")
    K.box("ReturnShelfTop", (0.62, 0.07, 0.4), (1.2, 0.82, FRONT + 0.2),
          "MAT_woodLight")
    K.box("ReturnBookA", (0.16, 0.3, 0.1), (1.1, 1.0, FRONT + 0.2), "MAT_bookBlue",
          cast=False)
    K.box("ReturnBookB", (0.14, 0.26, 0.1), (1.29, 0.98, FRONT + 0.2), "MAT_bookRed",
          cast=False)

    # Hanging sign on a post, clear of the facade
    K.sign(4.45, FRONT + 1.15, width=1.5, height=2.25, rotation=-0.12,
           name="LibSign", bars=1)
    K.lantern(-4.5, 1.4, height=1.7, name="GardenLantern")

    # ------------------------------------------------------------ garden
    K.fence([(-4.6, 1.9), (-4.6, 3.9), (-1.9, 3.9), (-1.9, 1.9)], name="GardenFence")
    K.bench(-3.2, 2.95, rotation=math.pi / 2, name="GardenBench")
    K.hedge(-3.25, 3.72, 2.5, 0.42, name="GardenHedge")
    K.flowers(-3.2, 2.42, 2.2, 0.6, 7, seed=99)
    K.stepping_stones(-2.15, 2.2, 3, dx=0.26, dz=0.42, radius=0.3)
    K.rocks(-4.05, 2.3, 3, spread=1.0, seed=5, name="LibRock")
    K.shrub(-4.45, 1.35, 0.5, name="GardenShrub")

    # Path: door apron out to the village path
    K.apron("EntryApron", 0, FRONT + 1.6, 2.4, 1.5, "MAT_path", y=0.05)
    K.apron("GardenApron", -3.2, 3.35, 2.4, 1.0, "MAT_stoneDark", y=0.03)
