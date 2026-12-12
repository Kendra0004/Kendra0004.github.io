"""Post Office — Mail.

Compact white plaster under a muted red-brown gable, a red
fascia band, an enamel sign board with the circle emblem over the
door, a wall lamp, a red Japanese post box by the path and a
small garden (hedge, flowers, stepping stones).

Local coords: origin at the building centre. Site position (11.5, 1.7).
"""

import kit as K

SPEC = {
    "prefix": "PostOffice",
    "collection": "Building_Post_Office",
    "position": (11.5, 1.7),
    "glb": "post_office.glb",
    "render": "post_office",
}

W, D = 5, 3.4
BASE, WALL = 0.5, 2.9
TOP = BASE + WALL
FRONT = D / 2
DOOR_X = 1.0


def build():
    front = K.Face((0, 0, FRONT), "front")

    K.foundation(W, D, BASE)

    K.box("Wall", (W, WALL, D), (0, BASE + WALL / 2, 0), "MAT_plaster")
    for sx in (-1, 1):
        for sz in (-1, 1):
            K.box(f"CornerPost{sx}{sz}", (0.18, WALL, 0.18),
                  (sx * (W / 2 - 0.01), BASE + WALL / 2, sz * (D / 2 - 0.01)),
                  "MAT_timber")
    # postal red fascia band under the eaves
    K.box("Fascia", (W + 0.06, 0.3, D + 0.06), (0, TOP - 0.15, 0), "MAT_postRed")
    K.box("BaseBand", (W + 0.04, 0.2, D + 0.04), (0, BASE + 0.1, 0), "MAT_timberDark")

    # Gabled roof, muted red-brown
    K.roof(W, D, TOP, pitch=0.5, overhang=0.6, roof_mat="MAT_postRoof", prefix="Po")

    # Enamel sign board over the door
    K.box("SignPost", (0.1, 1.5, 0.1), (DOOR_X - 0.9, 0.75, FRONT + 0.05),
          "MAT_timberDark")
    K.box("SignPostR", (0.1, 1.5, 0.1), (DOOR_X + 0.9, 0.75, FRONT + 0.05),
          "MAT_timberDark")
    K.box("SignBoard", (2.2, 0.6, 0.12), (DOOR_X, BASE + 2.1, FRONT + 0.02),
          "MAT_postRed")
    K.box("SignEmblemA", (0.34, 0.08, 0.03), (DOOR_X - 0.55, BASE + 2.1, FRONT + 0.09),
          "MAT_enamel", cast=False)
    K.box("SignEmblemB", (0.34, 0.08, 0.03), (DOOR_X + 0.55, BASE + 2.1, FRONT + 0.09),
          "MAT_enamel", cast=False)

    # Door with a small transom glow above
    K.door(front, "Door", DOOR_X, BASE + 1.25, 0.02, width=1.2, height=2.1)
    K.box("DoorGlow", (1.2, 0.3, 0.03), (DOOR_X, BASE + 2.0, FRONT + 0.05),
          "MAT_lantern", cast=False)

    # Wall lamp beside the door
    K.wall_lamp(front, DOOR_X - 1.4, BASE + 2.0, name="DoorLamp")

    # Path: apron from door to the village path
    K.apron("PostApron", DOOR_X, FRONT + 1.0, 1.8, 1.4, "MAT_path", y=0.045)

    # Red Japanese post box by the path (local x 3.1, z 1.9)
    K.post_box(3.1, 1.9, name="MailBox")

    # Garden east of the building: hedge, flowers, stepping stones
    K.hedge(4.0, 0.6, 0.45, 2.6, name="MailGardenHedge")
    K.flowers(3.2, 0.6, 1.4, 0.8, 4, seed=53, name="MailFlower")
    K.stepping_stones(3.2, -0.4, 3, dx=0.26, dz=0.4, radius=0.3)
