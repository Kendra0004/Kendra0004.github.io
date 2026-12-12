"""Inventor's Workshop — Craft.

A working shop, not a house: plank walls under a shingle gable, a
stovepipe breaking the roofline, workshop windows with tool
silhouettes behind the glass, a sliding barn door standing half-open
over a warm interior glow, and a low EAST LEAN-TO annex sheltering
the exterior work area: workbench with vise, sawhorse, stacked
crates, barrel and log pile.

Local coords: origin at the main body centre; main body W=7 D=4,
lean-to annex east of it (x 3.5..6.2). Site position (20, 2.0).
"""

import math

import kit as K

SPEC = {
    "prefix": "InventorsWorkshop",
    "collection": "Building_Inventors_Workshop",
    "position": (20.0, 2.0),
    "glb": "inventors_workshop.glb",
    "render": "workshop",
}

W, D = 7, 4
BASE, WALL = 0.5, 3.2
TOP = BASE + WALL
FRONT = D / 2


def build():
    front = K.Face((0, 0, FRONT), "front")
    east = K.Face((W / 2, 0, 0), "east")

    K.foundation(W, D, BASE)

    # ---------------------------------------------------------------- walls
    K.box("Wall", (W, WALL, D), (0, BASE + WALL / 2, 0), "MAT_woodPale")
    for sx in (-1, 1):
        for sz in (-1, 1):
            K.box(f"CornerPost{sx}{sz}", (0.22, WALL, 0.22),
                  (sx * (W / 2 - 0.01), BASE + WALL / 2, sz * (D / 2 - 0.01)),
                  "MAT_timber")
    for s in (-1, 1):
        K.box(f"SidePost{s}", (0.2, WALL, 0.2), (s * (W / 2 + 0.01), BASE + WALL / 2, 0.0),
              "MAT_timber")
    K.box("BaseBand", (W + 0.06, 0.2, D + 0.06), (0, BASE + 0.1, 0), "MAT_timberDark")
    K.box("HeadBand", (W + 0.04, 0.2, D + 0.04), (0, TOP - 0.1, 0), "MAT_timber")

    # Plank grooves on the front
    K.battens(front, "BattenW", -W / 2, W / 2, BASE + 0.5, TOP - 0.5, step=0.5)

    # ----------------------------------------------------------------- roof
    K.roof(W, D, TOP, pitch=0.45, overhang=0.6, roof_mat="MAT_shingle")

    # Stovepipe breaking the north slope
    K.cyl("StovePipe", 0.16, 1.5, (-1.8, 0.75, -0.9), "MAT_metalDark", verts=10)
    K.cyl("StovePipeTop", 0.3, 0.25, (-1.8, 1.62, -0.9), "MAT_metal", verts=10)

    # ------------------------------------------------ workshop windows
    # Window 1: tool silhouettes behind the glass
    K.window(front, "WorkWindowL", -2.2, BASE + 2.0, 0.02, 1.5, 1.4, cols=2, rows=1,
             display=True)
    for j, off in enumerate((-0.5, 0.5)):
        K.desk(front, f"WSL{j}", -2.2 + off, BASE + 1.2, 0.02, width=1.1)
        K.toolwall(front, f"WSLT{j}", -2.2 + off, BASE + 1.6, 0.02, width=1.2)
    # Window 2: another tool diorama
    K.window(front, "WorkWindowC", 0.2, BASE + 2.0, 0.02, 1.5, 1.4, cols=2, rows=1,
             display=True)
    K.desk(front, "WSC0", 0.2 - 0.5, BASE + 1.2, 0.02, width=1.1)
    K.desk(front, "WSC1", 0.2 + 0.5, BASE + 1.2, 0.02, width=1.1)
    # East window (faces the lean-to), no tools
    K.window(east, "WorkWindowE", -0.6, BASE + 2.0, 0.02, 1.3, 1.3, cols=2, rows=1)

    # ---- sliding barn door (half open over a warm interior glow)
    K.box("DoorTrack", (2.6, 0.12, 0.1), (2.1, BASE + 1.35, FRONT - 0.06), "MAT_metalDark")
    K.box("DoorInterior", (1.9, 2.5, 0.05), (2.1, BASE + 1.35, FRONT - 0.02), "MAT_timberDark")
    K.box("DoorGlow", (1.0, 1.7, 0.03), (1.7, BASE + 1.35 + 0.2, FRONT - 0.02),
          "MAT_lantern", cast=False)
    K.box("DoorPanel", (1.5, 2.5, 0.1), (2.1 - 1.15, BASE + 1.35, FRONT - 0.02),
          "MAT_timber")
    for i in range(4):
        K.box(f"DoorPlank{i}", (0.07, 2.4, 0.05), (2.1 - 1.15 - 0.56 + i * 0.37,
                                                  BASE + 1.35, FRONT - 0.02 + 0.1),
              "MAT_timberDark", cast=False)
    K.box("DoorBraceA", (1.4, 0.12, 0.05), (2.1 - 1.15, BASE + 2.05, FRONT - 0.02),
          "MAT_timberDark", cast=False)
    K.box("DoorBraceB", (1.4, 0.12, 0.05), (2.1 - 1.15, BASE + 0.65, FRONT - 0.02),
          "MAT_timberDark", cast=False)

    # ---------------------------------------------------------------- annex
    AW, AD = 2.7, 4.6
    K.foundation(AW, AD, 0.5, name="AnnexFoundation")
    K.box("AnnexWall", (AW, 1.2, AD), (3.5 + AW / 2, 1.1, 0), "MAT_woodPale")
    K.roof(3.5 + AW, AD, 1.7, pitch=0.45, overhang=0.5, roof_mat="MAT_shingle", prefix="Annex")
    # workbench with vise at the annex front
    K.box("Workbench", (2.2, 0.14, 0.9), (4.9, 1.05, 3.6), "MAT_woodPale")
    for s in (-1, 1):
        K.box(f"WorkbenchLeg{s}", (0.12, 1.0, 0.12), (4.9 + s * 0.95, 0.5, 3.6),
              "MAT_timberDark")
    K.box("Vise", (0.3, 0.24, 0.3), (5.75, 1.24, 3.8), "MAT_metalDark")
    # sawhorse with a saw
    K.box("Sawhorse", (1.4, 0.12, 0.3), (5.6, 0.9, 1.8), "MAT_woodLight")
    K.box("Saw", (1.1, 0.1, 0.04), (5.7, 1.0, 1.85), "MAT_rail", (0, 0.12, 0))
    # stacked crates at the annex north end
    K.box("Crate1", (0.9, 0.8, 0.9), (4.6, 0.4, -2.2), "MAT_woodLight")
    K.box("Crate2", (0.85, 0.8, 0.85), (4.6, 0.8, -2.2), "MAT_woodPale", (0, 0.4, 0))
    # barrel east of the annex
    K.cyl("Barrel", 0.4, 1.0, (5.6, 0.5, 1.0), "MAT_metal", verts=12)
    for s in (0.25, 0.75):
        K.cyl(f"BarrelRim{s}", 0.42, 0.08, (5.6, s + 0.5, 1.0), "MAT_metalDark", verts=12)
    # log pile
    for i in range(3):
        K.cyl(f"Log{i}", 0.2, 1.1, (4.9 + i * 0.42, 0.24 + (0.4 if i == 1 else 0), -2.2 - 1.0),
              "MAT_timber", verts=7)
