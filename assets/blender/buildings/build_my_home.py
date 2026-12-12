"""
My Home — Phase 3.4A Blender proof-of-concept build script.

Reproduces the procedural My Home (HousePrototype.tsx / BuildingDetails.tsx)
as Blender geometry with extra modeling depth (layered roof thickness,
ridge caps, rafter tails, shoji depth, engawa structure, garden details).

THREE.JS -> BLENDER conversions (front of house faces +Z in three.js,
-Y in Blender; the glTF exporter maps -Y back to +Z):
    size (sx, sy, sz)  ->  (sx, sz, sy)
    pos   (px, py, pz)  ->  (px, -pz, py)
    rot   euler        ->  Rx(90) . R . Rx(-90)      (exact conjugation)

Run inside Blender (via MCP execute_blender_code):
    exec(compile(open('.../build_my_home.py').read(), 'build_my_home.py', 'exec'))

The script is idempotent: it removes previous MyHome_* objects first.
"""

import bpy
import bmesh
import math
from mathutils import Euler, Matrix

# Reusable scene configuration (collections, palette, lighting, camera) —
# idempotent, so this script also rebuilds from a blank file.
_here = "/home/limboofren/hoshimura/assets/blender/buildings"
exec(compile(open(_here + "/scene_setup.py").read(), "scene_setup.py", "exec"))

# ---------------------------------------------------------------- core dims
W, D, WALL_H = 7.2, 4.4, 3.6          # house footprint + wall height
BASE = 0.5                            # stone foundation height
OVERHANG = 0.75                       # roof overhang
PITCH = 0.52                          # roof pitch, radians (~30 deg)

HALF_D = D / 2 + OVERHANG             # 2.95
SLOPE_LEN = HALF_D / math.cos(PITCH)  # 3.3993
RISE = HALF_D * math.tan(PITCH)       # 1.6893
BASE_Y = BASE + WALL_H                # 4.1  (wall top)
HALF_W = W / 2 + OVERHANG             # 4.35
ROOF_Y = BASE_Y + RISE / 2            # slope slab centre height
FRONT = D / 2 + 0.01                  # 2.21 (front wall plane, three.js +z)

# ------------------------------------------------------------ helpers
def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def make_mat(name, hexcolor, roughness, metalness=0.0, emissive=None, strength=0.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    lin = [srgb_to_linear(c) for c in hex_rgb(hexcolor)]
    bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metalness
    if emissive:
        elin = [srgb_to_linear(c) for c in hex_rgb(emissive)]
        bsdf.inputs["Emission Color"].default_value = (*elin, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    r, g, b = hex_rgb(hexcolor)
    mat.diffuse_color = (r, g, b, 1.0)
    return mat


M = {n: bpy.data.materials[n] for n in bpy.data.materials.keys()}
# My-Home-specific materials (palette additions, see materials/palette.json)
make_mat("MAT_flowerPink", "#f7b6c9", 1.0)
make_mat("MAT_flowerYellow", "#f6e27a", 1.0)
make_mat("MAT_shrubLight", "#8fc47a", 1.0)
make_mat("MAT_shrubDark", "#7ab86a", 1.0)
make_mat("MAT_stoneScatter", "#9b958c", 1.0)
M = {n: bpy.data.materials[n] for n in bpy.data.materials.keys()}

_M4 = Matrix.Rotation(math.pi / 2, 4, "X")  # three.js frame -> Blender frame


def conv_rot(t_rot):
    """Exact three-euler -> blender-euler conjugation Rx90 . R . Rx90^-1."""
    rx, ry, rz = t_rot
    if rx == 0.0 and ry == 0.0 and rz == 0.0:
        return (0.0, 0.0, 0.0)
    R = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    return (_M4 @ R @ _M4.inverted()).to_euler("XYZ")


def relink(obj, coll_name):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    bpy.data.collections[coll_name].objects.link(obj)


def box(name, t_args, t_pos, mat_name, coll, t_rot=(0, 0, 0)):
    """Box from THREE-style args/position/rotation."""
    sx, sy, sz = t_args
    px, py, pz = t_pos
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.scale = (sx, sz, sy)                 # local size swap
    obj.rotation_euler = conv_rot(t_rot)
    obj.location = (px, -pz, py)             # position swap
    obj.data.materials.append(M[mat_name])
    relink(obj, coll)
    return obj


def roof_underside(z):
    """Height of the roof slab underside above the ridge line at |z|."""
    half = SLOPE_LEN / 2
    return (ROOF_Y + half * math.sin(PITCH)
            - 0.11 / math.cos(PITCH) - abs(z) * math.tan(PITCH))


def gable(name, x_center, mat_name, coll):
    """Closed gable end: a pentagon filling the roof cross-section.

    Base at the wall top, shoulders at the eave (where the roof underside
    starts) and an apex under the ridge — so no daylight leaks through the
    hollow roof, which a plain triangle cannot close.
    """
    t = 0.04
    xs = (x_center - t, x_center + t)
    base_z = BASE_Y - 0.02
    shoulder_z = roof_underside(D / 2)
    apex_z = roof_underside(0.0) - 0.004
    profile = [(-D / 2, base_z), (-D / 2, shoulder_z), (0.0, apex_z),
               (D / 2, shoulder_z), (D / 2, base_z)]

    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = [[bm.verts.new((x, y, z)) for (y, z) in profile] for x in xs]
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])
    n = len(profile)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(M[mat_name])
    bpy.data.collections[coll].objects.link(obj)
    return obj


def shoji(tag, center, w, h, facing, coll="WindowsDoors"):
    """Shoji window. center = three.js position of window centre.
    facing 'front' (+Z three / -Y blender) or 'east' (+X three / +X blender).
    Built as thin boxes so no face can end up single-sided after export.
    The pane sits proud of the frame face (0.06) and the muntin bars sit
    proud of the pane, so the window reads with real depth."""
    X, Y, Z = center
    parts = [
        ("Frame", (w + 0.18, h + 0.18, 0.12), (0, 0, 0), "MAT_timberDark"),
        ("Pane", (w, h, 0.03), (0, 0, 0.07), "MAT_glass"),
    ]
    for i, b in enumerate((-0.25, 0.25)):
        parts.append((f"MuntinV{i}", (0.07, h, 0.14), (b * w, 0, 0.055), "MAT_timber"))
    for i, b in enumerate((-0.3, 0.0, 0.3)):
        parts.append((f"MuntinH{i}", (w, 0.07, 0.14), (0, b * h, 0.055), "MAT_timber"))

    for suffix, args, off, mat_name in parts:
        sx, sy, sz = args
        dx, dy, dz = off
        if facing == "front":
            # three.js coords; box() converts to the Blender frame
            box(f"MyHome_Shoji{tag}_{suffix}", args,
                (X + dx, Y + dy, Z + dz), mat_name, coll)
        else:
            # rotate the whole window +90 deg about the vertical (three +Y)
            box(f"MyHome_Shoji{tag}_{suffix}", args,
                (X + dz, Y + dy, Z - dx), mat_name, coll,
                (0, math.pi / 2, 0))


# ---------------------------------------------------------------- clean slate
for obj in [o for o in bpy.data.objects if o.name.startswith("MyHome_")]:
    bpy.data.objects.remove(obj, do_unlink=True)

root = bpy.data.objects.new("MyHome_ROOT", None)
bpy.data.collections["Buildings"].objects.link(root)

created = []


def keep(obj):
    created.append(obj)
    return obj


# ------------------------------------------------------------ foundation
keep(box("MyHome_Foundation", (W + 0.5, BASE, D + 0.5), (0, BASE / 2, 0),
         "MAT_stone", "Buildings"))
keep(box("MyHome_FoundationPlinth", (W + 0.8, 0.18, D + 0.8), (0, 0.09, 0),
         "MAT_stoneDark", "Buildings"))

# ------------------------------------------------------------ walls
keep(box("MyHome_Walls", (W, WALL_H, D), (0, BASE + WALL_H / 2, 0),
         "MAT_plaster", "Buildings"))
keep(box("MyHome_SkirtBoard", (W + 0.1, 0.26, D + 0.1), (0, 0.62, 0),
         "MAT_timberDark", "Buildings"))

# ------------------------------------------------------------ roof
keep(box("MyHome_RoofSlopeFront", (HALF_W * 2, 0.22, SLOPE_LEN),
         (0, ROOF_Y, HALF_D / 2), "MAT_roof", "Roofs", (PITCH, 0, 0)))
keep(box("MyHome_RoofSlopeBack", (HALF_W * 2, 0.22, SLOPE_LEN),
         (0, ROOF_Y, -HALF_D / 2), "MAT_roof", "Roofs", (-PITCH, 0, 0)))
keep(box("MyHome_RidgeCap", (HALF_W * 2 + 0.15, 0.3, 0.55),
         (0, BASE_Y + RISE + 0.08, 0), "MAT_roofEdge", "Roofs"))
# Eave fascia — sits exactly on the slab edge (bottom 3.95, top 4.25) so no
# floating bar and no exposed slab edge.
keep(box("MyHome_FasciaFront", (HALF_W * 2, 0.3, 0.18),
         (0, BASE_Y, HALF_D - 0.05), "MAT_timberDark", "Roofs"))
keep(box("MyHome_FasciaBack", (HALF_W * 2, 0.3, 0.18),
         (0, BASE_Y, -HALF_D + 0.05), "MAT_timberDark", "Roofs"))
# Dark soffit boards under each slope — stops the deep eave reading as an
# open, over-lit cavity from the elevated isometric view.
for side, tag in ((1, "Front"), (-1, "Back")):
    keep(box(f"MyHome_Soffit{tag}", (HALF_W * 2 - 0.16, 0.04, SLOPE_LEN - 0.12),
             (0, ROOF_Y - 0.16, side * HALF_D / 2), "MAT_timberDark", "Roofs",
             (side * PITCH, 0, 0)))
keep(gable("MyHome_GableEast", W / 2, "MAT_plasterWarm", "Roofs"))
keep(gable("MyHome_GableWest", -W / 2, "MAT_plasterWarm", "Roofs"))

# Hafu — dark timber rake boards framing each gable face along the roof pitch
for sx in (-1, 1):
    for sz in (-1, 1):
        keep(box(f"MyHome_GableRake_{sx}_{sz}", (0.1, 0.24, 2.5),
                 (sx * (W / 2 + 0.06), (roof_underside(0.0) + roof_underside(D / 2)) / 2,
                  sz * D / 4), "MAT_timberDark", "ArchitecturalDetails",
                 (sz * PITCH, 0, 0)))
    # Gable framing: top plate across the wall head + king post to the ridge
    keep(box(f"MyHome_GablePlate_{sx}", (0.1, 0.2, D + 0.06),
             (sx * (W / 2 + 0.05), 4.15, 0), "MAT_timberDark",
             "ArchitecturalDetails"))
    keep(box(f"MyHome_GableKingPost_{sx}", (0.1, 1.5, 0.18),
             (sx * (W / 2 + 0.05), 4.9, 0), "MAT_timberDark",
             "ArchitecturalDetails"))

# rafter tails under both eaves — they project past the wall face and sit
# just under the slab, so a row of dark nubs reads beneath each eave
rx = -HALF_W + 0.45
i = 0
while rx <= HALF_W - 0.3:
    for side, tag in ((1, "Front"), (-1, "Back")):
        keep(box(f"MyHome_Rafter_{tag}{i}", (0.16, 0.18, 0.5),
                 (rx, BASE_Y - 0.05, side * (D / 2 + 0.12)),
                 "MAT_timberDark", "Roofs"))
    rx += 0.72
    i += 1

# bargeboards following the rake on both gable ends
for sx in (-1, 1):
    for sz in (-1, 1):
        keep(box(f"MyHome_Bargeboard_{sx}_{sz}", (0.12, 0.32, SLOPE_LEN + 0.1),
                 (sx * (HALF_W + 0.02), ROOF_Y + 0.1, sz * HALF_D / 2),
                 "MAT_timberDark", "Roofs", (sz * PITCH, 0, 0)))

# tile courses
for f in (0.38, 0.72):
    for side in (1, -1):
        keep(box(f"MyHome_TileCourse_{f}_{side}",
                 (HALF_W * 2 - 0.1, 0.07, 0.16),
                 (0, BASE_Y + RISE * f + 0.13, side * HALF_D * (1 - f)),
                 "MAT_roofEdge", "Roofs", (side * PITCH, 0, 0)))

# onigawara — upright end plates capping the ridge (broad across the ridge
# so they read as decorative plates, not a flue)
for side in (1, -1):
    keep(box(f"MyHome_Onigawara_{side}", (0.12, 0.42, 0.68),
             (side * (HALF_W - 0.06), BASE_Y + RISE + 0.2, 0),
             "MAT_roofEdge", "Roofs"))

# ------------------------------------------------------------ front facade
for idx in (-1, 0, 1):
    keep(box(f"MyHome_PostFront_{idx}", (0.22, 3, 0.22),
             (idx * W / 2, 2, FRONT), "MAT_timber", "ArchitecturalDetails"))
for side in (-1, 1):
    keep(box(f"MyHome_PostBack_{side}", (0.22, 3, 0.22),
             (side * W / 2, 2, -FRONT), "MAT_timber", "ArchitecturalDetails"))
    # Mid-span posts on the side walls — breaks up the long blank plaster runs
    keep(box(f"MyHome_PostSideMid_{side}", (0.22, 3, 0.22),
             (side * (W / 2 + 0.01), 2, 0), "MAT_timber", "ArchitecturalDetails"))
keep(box("MyHome_Lintel", (W, 0.26, 0.24), (0, 3.3, FRONT),
         "MAT_timber", "ArchitecturalDetails"))
keep(box("MyHome_Sill", (W, 0.2, 0.2), (0, 0.62, FRONT),
         "MAT_timber", "ArchitecturalDetails"))
for side in (-1, 1):
    keep(box(f"MyHome_SideLintel_{side}", (0.2, 0.24, D),
             (side * (W / 2 + 0.02), 3.28, 0), "MAT_timber", "ArchitecturalDetails"))
    keep(box(f"MyHome_SideSill_{side}", (0.18, 0.18, D),
             (side * (W / 2 + 0.01), 0.62, 0), "MAT_timber", "ArchitecturalDetails"))

# ------------------------------------------------------------ entrance door
# Proud of the wall face so the doorway reads in the isometric view — the
# procedural version placed the frame inside the solid wall box, invisible.
keep(box("MyHome_DoorFrame", (1.7, 2.3, 0.1), (0, 1.7, FRONT + 0.04),
         "MAT_timberDark", "WindowsDoors"))
keep(box("MyHome_DoorPanelWarm", (0.78, 2.1, 0.03), (0.42, 1.7, FRONT + 0.055),
         "MAT_door", "WindowsDoors"))
keep(box("MyHome_DoorPanelLight", (0.78, 2.1, 0.03), (-0.42, 1.7, FRONT + 0.055),
         "MAT_woodPale", "WindowsDoors"))
keep(box("MyHome_DoorStep", (2.1, 0.18, 0.6), (0, 0.5, FRONT + 0.18),
         "MAT_stone", "ArchitecturalDetails"))

# ------------------------------------------------------------ shoji windows
shoji("FrontL", (-W / 2 + 1.35, 2, FRONT + 0.02), 1.1, 1.2, "front")
shoji("FrontR", (W / 2 - 1.35, 2, FRONT + 0.02), 1.1, 1.2, "front")
shoji("EastA", (W / 2 + 0.01, 2, -0.6), 1.3, 1.0, "east")
shoji("EastB", (W / 2 + 0.01, 2.1, 1.25), 0.9, 0.85, "east")

# ------------------------------------------------------------ engawa veranda
WING_W = W * 0.29                     # 2.088
DECK_Z = D / 2 + 0.52                 # 2.72
for side in (1, -1):
    x0 = side * (W / 2 - WING_W / 2 - 0.4)
    tag = "E" if side > 0 else "W"
    keep(box(f"MyHome_EngawaDeck_{tag}", (WING_W, 0.16, 1.05),
             (x0, 0.42, DECK_Z), "MAT_timber", "ArchitecturalDetails"))
    for j, dz in enumerate((-0.25, 0.25)):
        keep(box(f"MyHome_EngawaBoards_{tag}{j}", (WING_W - 0.2, 0.03, 0.06),
                 (x0, 0.51, DECK_Z + dz), "MAT_timberDark", "ArchitecturalDetails"))
    keep(box(f"MyHome_EngawaFascia_{tag}", (WING_W, 0.16, 0.14),
             (x0, 0.4, DECK_Z + 0.52), "MAT_timberDark", "ArchitecturalDetails"))
    for px in (-1, 1):
        keep(box(f"MyHome_EngawaPost_{tag}{px}", (0.14, 0.34, 0.14),
                 (x0 + px * (WING_W - 0.2) / 2, 0.17, DECK_Z + 0.42),
                 "MAT_timberDark", "ArchitecturalDetails"))
    keep(box(f"MyHome_EngawaStep_{tag}", (WING_W * 0.6, 0.2, 0.6),
             (x0, 0.1, DECK_Z + 1.05), "MAT_stone", "ArchitecturalDetails"))

# ------------------------------------------------------------ garden fence
# House-local polyline (three.js world points moved to the house origin),
# listed as three.js (x, z); blender uses (x, -z).
FENCE = [
    (-4.7, 3.1), (-4.7, -1.3), (4.7, -1.3), (4.7, 3.1),
]
FENCE_RUNS = [
    (FENCE[0], FENCE[1]), (FENCE[1], FENCE[2]), (FENCE[2], FENCE[3]),
    (FENCE[0], (-1.4, 3.1)), ((1.4, 3.1), FENCE[3]),
]
for si, (a, b) in enumerate(FENCE_RUNS):
    ax, az = a
    bx, bz = b
    dx, dz = bx - ax, bz - az
    length = math.hypot(dx, dz)
    # blender-space direction
    ddx, ddy = dx, -dz
    phi = math.atan2(-ddx, ddy)
    mx, my = (ax + bx) / 2, -(az + bz) / 2
    for ri, h in enumerate((0.75, 0.38)):
        keep(box(f"MyHome_Fence{si}_Rail{ri}", (0.1, 0.14, length),
                 (mx, 0, 0), "MAT_timber", "Props"))
        rail = created[-1]
        rail.location = (mx, my, h)
        rail.rotation_euler = (0, 0, phi)
    n_posts = max(2, math.floor(length / 1.4 + 0.5))
    for p in range(n_posts):
        t = p / (n_posts - 1)
        keep(box(f"MyHome_Fence{si}_Post{p}", (0.16, 0.95, 0.16),
                 (0, 0, 0), "MAT_timberDark", "Props"))
        post = created[-1]
        post.location = (ax + dx * t, -(az + dz * t), 0.475)

# ------------------------------------------------------------ stone lantern
LX, LZ = -4.6, 2.8                   # house-local (three.js x, z)
keep(box("MyHome_LanternBase", (0.55, 0.3, 0.55), (LX, 0.15, LZ),
         "MAT_stone", "Props"))
keep(box("MyHome_LanternPillar", (0.22, 0.9, 0.22), (LX, 0.72, LZ),
         "MAT_stoneDark", "Props"))
keep(box("MyHome_LanternChamber", (0.62, 0.5, 0.62), (LX, 1.35, LZ),
         "MAT_stone", "Props"))
keep(box("MyHome_LanternWindow", (0.34, 0.3, 0.04), (LX, 1.35, LZ + 0.32),
         "MAT_lantern", "Props"))
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.438, depth=0.33,
                                location=(0, 0, 0))
cap = bpy.context.view_layer.objects.active
cap.name = "MyHome_LanternCap"
cap.location = (LX, -LZ, 1.73)
cap.rotation_euler = (0, 0, math.pi / 4)
cap.data.materials.append(M["MAT_roofEdge"])
relink(cap, "Props")
keep(cap)

# ------------------------------------------------------------ stepping stones
for i in range(4):
    x = 0.15 if i % 2 == 0 else -0.15
    z = 2.6 + i * 0.45                # house-local three.js z
    bpy.ops.mesh.primitive_circle_add(vertices=7, radius=0.42, fill_type="NGON",
                                      location=(0, 0, 0))
    stone = bpy.context.view_layer.objects.active
    stone.name = f"MyHome_SteppingStone{i}"
    stone.location = (x, -z, 0.06)
    stone.rotation_euler = (0, 0, i * 1.1)
    stone.data.materials.append(M["MAT_stone" if i % 2 else "MAT_stoneDark"])
    relink(stone, "Props")
    keep(stone)

# ------------------------------------------------------------ flower bed
seed = 99


def rand():
    global seed
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647


for i in range(26):
    fx = -3.6 + rand() * 2.2
    fz = 2.4 + rand() * 2.4           # house-local three.js z
    color = "#f7b6c9" if rand() > 0.5 else "#f6e27a"
    bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=5, radius=0.13,
                                         location=(0, 0, 0))
    fl = bpy.context.view_layer.objects.active
    fl.name = f"MyHome_Flower{i:02d}"
    fl.location = (fx, -(fz - 0.6), 0.22)
    fl.data.materials.append(M["MAT_flowerPink" if color == "#f7b6c9"
                               else "MAT_flowerYellow"])
    for poly in fl.data.polygons:
        poly.use_smooth = True
    relink(fl, "Vegetation")
    keep(fl)

# ------------------------------------------------------------ shrubs
SHRUBS = [
    (-3.6, 2.3, "MAT_shrubLight"),
    (3.1, -1.2, "MAT_shrubDark"),
    (-3.9, -1.0, "MAT_shrubLight"),
]
for i, (sx_, sz_, mat_name) in enumerate(SHRUBS):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.55,
                                         location=(0, 0, 0))
    sh = bpy.context.view_layer.objects.active
    sh.name = f"MyHome_Shrub{i}"
    sh.location = (sx_, -sz_, 0.3)
    sh.scale = (1, 1, 0.75)
    sh.data.materials.append(M[mat_name])
    for poly in sh.data.polygons:
        poly.use_smooth = False
    relink(sh, "Vegetation")
    keep(sh)

# ------------------------------------------------------------ foundation scatter
SCATTER = [
    (-W / 2 - 0.35, 0.14, D / 2 + 0.75, 0.24, "MAT_stoneDark"),
    (W / 2 + 0.4, 0.12, D / 2 + 0.55, 0.29, "MAT_stoneScatter"),
    (W / 2 + 0.55, 0.15, -D / 2 - 0.35, 0.34, "MAT_stoneDark"),
]
for i, (px, py, pz, r, mat_name) in enumerate(SCATTER):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r,
                                          location=(0, 0, 0))
    rock = bpy.context.view_layer.objects.active
    rock.name = f"MyHome_Scatter{i}"
    rock.location = (px, -pz, py)
    rock.rotation_euler = (i, -i * 1.7, 0)
    rock.data.materials.append(M[mat_name])
    relink(rock, "Props")
    keep(rock)

# ------------------------------------------------------------ dirt path to village
keep(box("MyHome_Path", (2.2, 0.04, 1.6), (0, 0.05, 3.4),
         "MAT_path", "Props"))

# ------------------------------------------------------------ root + save
# Parent every MyHome_* object (the shoji helper builds its parts directly,
# so `created` is not authoritative here). Mesh datablocks take their object's
# name too, so no primitive defaults (Cube.199, Cone.001) leak into the master
# or the exported GLB.
for obj in bpy.data.objects:
    if obj is not root and obj.name.startswith("MyHome_"):
        obj.parent = root

# Mesh datablocks take their object's name too, so no primitive defaults
# (Cube.199, Cone.001) leak into the master or the exported GLB. Orphans are
# purged first and the rename runs in two passes: leftover datablocks from an
# earlier build would otherwise force a `.001` suffix.
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
mesh_parts = [o for o in bpy.data.objects
              if o.type == "MESH" and o.name.startswith("MyHome_")]
for obj in mesh_parts:
    obj.data.name = "TMP_" + obj.name
for obj in mesh_parts:
    obj.data.name = obj.name

bpy.ops.wm.save_as_mainfile(
    filepath="/home/limboofren/hoshimura/assets/blender/hoshimura_master.blend")

print("MYHOME_OBJECTS", len(created))
print("MYHOME_MATS", len({o.data.materials[0].name for o in created
                          if o.type == 'MESH' and o.data.materials}))
