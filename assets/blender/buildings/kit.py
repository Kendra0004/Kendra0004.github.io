"""Shared Blender kit for the Hoshimura village buildings.

Everything here works in SITE coordinates — the same frame the React scene
uses: x = east, y = up, z = south (the side the entrance faces). The helpers
convert to Blender's frame on the way in (site z -> -blender y), which is the
convention My Home and the glTF exporter already use, so an exported GLB
arrives with its front at +Z and its origin on the ground at the footprint
centre.

Each building script calls `begin(...)`, builds with these helpers, and relies
on the headless driver to save, render and export. Geometry is deliberately
low-poly and material-shared: one mesh per material after the export join.
"""

import json
import math
import os

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(HERE)  # assets/blender
EXPORTS = os.path.join(ROOT_DIR, "exports")
RENDERS = os.path.join(ROOT_DIR, "renders")
MASTER = os.path.join(ROOT_DIR, "hoshimura_master.blend")

PREFIX = ""
ROOT = None
COLL = None

# ---------------------------------------------------------------- materials
# Mirrors src/village/buildings/materials.ts (see materials/palette.json).
ROUGHNESS = {
    "MAT_glass": 0.4, "MAT_lantern": 0.6, "MAT_roof": 0.85, "MAT_roofEdge": 0.85,
    "MAT_timber": 0.9, "MAT_timberDark": 0.9, "MAT_plaster": 0.95,
    "MAT_plasterWarm": 0.95, "MAT_stone": 1.0, "MAT_stoneDark": 1.0,
    "MAT_door": 0.85, "MAT_path": 1.0, "MAT_woodLight": 0.9, "MAT_woodPale": 0.9,
    "MAT_postRed": 0.65, "MAT_enamel": 0.55, "MAT_metal": 0.6, "MAT_metalDark": 0.7,
    "MAT_rail": 0.45, "MAT_ballast": 1.0, "MAT_concrete": 0.95,
    "MAT_bookRed": 0.9, "MAT_bookBlue": 0.9, "MAT_bookGreen": 0.9, "MAT_bookOchre": 0.9,
    "MAT_screen": 0.35, "MAT_signBlue": 0.6, "MAT_hedge": 1.0, "MAT_shingle": 0.9,
    "MAT_postRoof": 0.85, "MAT_flowerPink": 1.0, "MAT_flowerYellow": 1.0,
    "MAT_shrubLight": 1.0, "MAT_shrubDark": 1.0, "MAT_stoneScatter": 1.0,
}
METALNESS = {"MAT_metal": 0.25, "MAT_metalDark": 0.2, "MAT_rail": 0.4}


def _srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def _hex_rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def _palette():
    with open(os.path.join(ROOT_DIR, "materials", "palette.json")) as f:
        return json.load(f)


def ensure_materials():
    """(Re)create every palette material so all buildings share one look."""
    data = _palette()
    for name, hexcolor in data["palette"].items():
        mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_fake_user = True  # survive save + purge even if temporarily unused
        bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        lin = [_srgb_to_linear(c) for c in _hex_rgb(hexcolor)]
        bsdf.inputs["Base Color"].default_value = (*lin, 1.0)
        bsdf.inputs["Roughness"].default_value = ROUGHNESS.get(name, 0.9)
        bsdf.inputs["Metallic"].default_value = METALNESS.get(name, 0.0)
        bsdf.inputs["Emission Strength"].default_value = 0.0
        em = data["emissive"].get(name)
        if em:
            elin = [_srgb_to_linear(c) for c in _hex_rgb(em["color"])]
            bsdf.inputs["Emission Color"].default_value = (*elin, 1.0)
            bsdf.inputs["Emission Strength"].default_value = em["strength"]
        r, g, b = _hex_rgb(hexcolor)
        mat.diffuse_color = (r, g, b, 1.0)


def mat(name):
    return bpy.data.materials[name]


# ---------------------------------------------------------------- frame
_M4 = Matrix.Rotation(math.pi / 2, 4, "X")  # three.js frame -> Blender frame


def conv_rot(t_rot):
    """Exact three-euler -> blender-euler conjugation Rx90 . R . Rx90^-1."""
    rx, ry, rz = t_rot
    if rx == 0.0 and ry == 0.0 and rz == 0.0:
        return (0.0, 0.0, 0.0)
    r = Euler((rx, ry, rz), "XYZ").to_matrix().to_4x4()
    return (_M4 @ r @ _M4.inverted()).to_euler("XYZ")


FACE_ROT = {
    "front": (0.0, 0.0, 0.0),
    "east": (0.0, math.pi / 2, 0.0),
    "west": (0.0, -math.pi / 2, 0.0),
    "back": (0.0, math.pi, 0.0),
}


class Face:
    """A facade plane: u runs along the wall, v is up, w points outwards."""

    def __init__(self, origin, kind="front"):
        self.origin = origin
        self.kind = kind

    def p(self, u, v, w=0.0):
        ox, oy, oz = self.origin
        if self.kind == "front":
            return (ox + u, oy + v, oz + w)
        if self.kind == "east":
            return (ox + w, oy + v, oz - u)
        if self.kind == "west":
            return (ox - w, oy + v, oz + u)
        return (ox - u, oy + v, oz - w)

    def rot(self):
        return FACE_ROT[self.kind]

    def box(self, name, size, u, v, w, material, rot=None, cast=True):
        return box(name, size, self.p(u, v, w), material,
                   self.rot() if rot is None else rot, cast)


# ---------------------------------------------------------------- lifecycle
def begin(prefix, collection, position):
    """Reset one building: new collection, fresh root at its site position."""
    global PREFIX, ROOT, COLL
    PREFIX = prefix
    ensure_materials()

    for obj in [o for o in bpy.data.objects if o.name.startswith(prefix + "_")]:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)

    coll = bpy.data.collections.get(collection)
    if coll is None:
        coll = bpy.data.collections.new(collection)
    if coll.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(coll)
    COLL = coll

    root = bpy.data.objects.new(prefix + "_ROOT", None)
    root.empty_display_size = 1.0
    coll.objects.link(root)
    root.location = (position[0], -position[1], 0.0)  # site z -> -blender y
    ROOT = root
    return root


def finish(obj, name):
    target = f"{PREFIX}_{name}"
    if bpy.data.objects.get(target) is not None:
        raise RuntimeError("duplicate object name: " + target)
    obj.name = target
    obj.data.name = target
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    COLL.objects.link(obj)
    obj.parent = ROOT
    # Root only carries the site placement; parts stay in building-local
    # coordinates (identity parent inverse) so the export can zero the
    # root without moving anything.
    return obj


# ---------------------------------------------------------------- primitives
def box(name, size, pos, material, rot=(0, 0, 0), cast=True):
    sx, sy, sz = size          # site: width, height, depth
    px, py, pz = pos
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    obj = bpy.context.view_layer.objects.active
    obj.scale = (sx, sz, sy)
    obj.rotation_euler = conv_rot(rot)
    obj.location = (px, -pz, py)
    obj.data.materials.append(mat(material))
    return finish(obj, name)


def cyl(name, radius, height, pos, material, rot=(0, 0, 0), verts=12):
    px, py, pz = pos
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius,
                                        depth=height, location=(0, 0, 0))
    obj = bpy.context.view_layer.objects.active
    obj.rotation_euler = conv_rot(rot)
    obj.location = (px, -pz, py)
    obj.data.materials.append(mat(material))
    return finish(obj, name)


def blob(name, radius, pos, material, scale=(1, 1, 1), rot=(0, 0, 0), subdiv=1):
    px, py, pz = pos
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius,
                                          location=(0, 0, 0))
    obj = bpy.context.view_layer.objects.active
    obj.scale = (scale[0], scale[2], scale[1])
    obj.rotation_euler = conv_rot(rot)
    obj.location = (px, -pz, py)
    obj.data.materials.append(mat(material))
    for poly in obj.data.polygons:
        poly.use_smooth = False
    return finish(obj, name)


def quad(name, corners, material):
    """Flat four-point patch from site-space corners (double-sided solid)."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new((x, -z, y)) for x, y, z in corners]
    bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat(material))
    COLL.objects.link(obj)
    obj.parent = ROOT
    obj.name = f"{PREFIX}_{name}"
    obj.data.name = obj.name
    return obj


# ---------------------------------------------------------------- roof
def roof_geo(depth, base_y, pitch, overhang, thickness=0.22):
    half = depth / 2 + overhang
    rise = half * math.tan(pitch)
    slope = half / math.cos(pitch)
    axis_y = base_y + rise / 2

    def underside(z):
        return (axis_y + (slope / 2) * math.sin(pitch)
                - (thickness / 2) / math.cos(pitch) - abs(z) * math.tan(pitch))

    return {"half": half, "rise": rise, "slope": slope, "y": axis_y,
            "underside": underside}


def gable(name, width, depth, base_y, pitch, overhang, material, side,
          thickness=0.22):
    """Closed pentagon gable end — fills the roof section, no daylight leak."""
    geo = roof_geo(depth, base_y, pitch, overhang, thickness)
    x = side * width / 2
    t = 0.045
    profile = [(-depth / 2, base_y - 0.02),
               (-depth / 2, geo["underside"](depth / 2)),
               (0.0, geo["underside"](0.0) - 0.004),
               (depth / 2, geo["underside"](depth / 2)),
               (depth / 2, base_y - 0.02)]
    xs = (x - t, x + t)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = [[bm.verts.new((xx, y, z)) for (y, z) in profile] for xx in xs]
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
    obj.data.materials.append(mat(material))
    COLL.objects.link(obj)
    obj.parent = ROOT
    obj.name = f"{PREFIX}_{name}"
    obj.data.name = obj.name
    return obj


def roof(width, depth, base_y, pitch=0.5, overhang=0.75,
         roof_mat="MAT_roof", edge_mat="MAT_roofEdge", prefix="",
         gable_mat="MAT_plasterWarm", ridge=True, tiles=True,
         gables=True, rafters=True, barge=True, thickness=0.22, seams=0):
    """Layered gable roof: slabs, ridge, fascia, soffit, rakes, rafter tails."""
    geo = roof_geo(depth, base_y, pitch, overhang, thickness)
    half_w = width / 2 + overhang
    half_d = geo["half"]
    y = geo["y"]

    for side, tag in ((1, "Front"), (-1, "Back")):
        box(f"{prefix}RoofSlope{tag}", (half_w * 2, thickness, geo["slope"]),
            (0, y, side * half_d / 2), roof_mat, (side * pitch, 0, 0))
        box(f"{prefix}Soffit{tag}", (half_w * 2 - 0.16, 0.04, geo["slope"] - 0.14),
            (0, y - 0.16, side * half_d / 2), "MAT_timberDark",
            (side * pitch, 0, 0))
        box(f"{prefix}Fascia{tag}", (half_w * 2, 0.3, 0.18),
            (0, base_y, side * (half_d - 0.05)), "MAT_timberDark")
        for s2 in (-1, 1):
            box(f"{prefix}Barge{tag}{s2}", (0.12, 0.32, geo["slope"] + 0.1),
                (s2 * (half_w + 0.02), y + 0.1, side * half_d / 2),
                "MAT_timberDark", (side * pitch, 0, 0))

    if ridge:
        box(f"{prefix}RidgeCap", (half_w * 2 + 0.15, 0.3, 0.55),
            (0, base_y + geo["rise"] + 0.08, 0), edge_mat)
        for s in (-1, 1):
            box(f"{prefix}Onigawara{s}", (0.2, 0.26, 0.54),
                (s * (half_w - 0.1), base_y + geo["rise"] + 0.12, 0), edge_mat)

    if tiles:
        for f in (0.38, 0.72):
            for s in (1, -1):
                box(f"{prefix}TileCourse{f}{s}", (half_w * 2 - 0.1, 0.07, 0.16),
                    (0, base_y + geo["rise"] * f + 0.13, s * half_d * (1 - f)),
                    edge_mat, (s * pitch, 0, 0))

    if seams:
        for i in range(seams):
            u = -half_w + (i + 0.5) * (2 * half_w / seams)
            for s in (1, -1):
                box(f"{prefix}Seam{i}{s}", (0.07, 0.06, geo["slope"] - 0.1),
                    (u, y + thickness / 2, s * half_d / 2), edge_mat,
                    (s * pitch, 0, 0), cast=False)

    if gables:
        for s in (-1, 1):
            gable(f"Gable{'E' if s > 0 else 'W'}", width, depth, base_y,
                  pitch, overhang, gable_mat, s, thickness)
            if barge:
                for sz in (-1, 1):
                    box(f"{prefix}GableRake{s}{sz}", (0.1, 0.24, depth / 2 - 0.1),
                        (s * (width / 2 + 0.07),
                         (geo["underside"](0.0) + geo["underside"](depth / 2)) / 2,
                         sz * depth / 4), "MAT_timberDark", (sz * pitch, 0, 0))
                box(f"{prefix}GablePlate{s}", (0.1, 0.2, depth + 0.06),
                    (s * (width / 2 + 0.05), base_y + 0.05, 0), "MAT_timberDark")
                apex = geo["underside"](0.0)
                box(f"{prefix}KingPost{s}", (0.1, apex - base_y - 0.2, 0.18),
                    (s * (width / 2 + 0.05), (apex + base_y) / 2 - 0.05, 0),
                    "MAT_timberDark")

    if rafters:
        rx = -half_w + 0.45
        i = 0
        while rx <= half_w - 0.3:
            for s, tag in ((1, "Front"), (-1, "Back")):
                box(f"{prefix}Rafter{tag}{i}", (0.16, 0.18, 0.5),
                    (rx, base_y - 0.05, s * (depth / 2 + 0.12)),
                    "MAT_timberDark")
            rx += 0.72
            i += 1
    return geo


def pent_roof(name, width, depth, base_y, pitch, overhang,
              roof_mat="MAT_roof", edge_mat="MAT_roofEdge", thickness=0.14):
    """Single-slope eave (porch/canopy): high at the wall, falling outwards."""
    span = depth + overhang
    slope = span / math.cos(pitch)
    cz = span / 2
    cy = base_y - (span / 2) * math.tan(pitch)
    box(f"{name}Slope", (width, thickness, slope),
        (0, cy, cz), roof_mat, (pitch, 0, 0))
    box(f"{name}Edge", (width, 0.18, 0.14),
        (0, base_y - span * math.tan(pitch) - 0.02, span - 0.07), edge_mat)
    for s in (-1, 1):
        box(f"{name}Side{s}", (0.1, 0.2, slope),
            (s * (width / 2 - 0.02), cy + 0.1, cz), edge_mat, (pitch, 0, 0))
    return cy


def hip_roof(name, cx, cz, width, depth, base_y, rise,
             roof_mat="MAT_roof", edge_mat="MAT_roofEdge", finial=False):
    """Solid four-sided hip (pyramid) roof for porches and entrance bays."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    base = [(cx - width / 2, base_y, cz - depth / 2),
            (cx + width / 2, base_y, cz - depth / 2),
            (cx + width / 2, base_y, cz + depth / 2),
            (cx - width / 2, base_y, cz + depth / 2)]
    vs = [bm.verts.new((x, -z, y)) for (x, y, z) in base]
    apex = bm.verts.new((cx, -cz, base_y + rise))
    bm.faces.new(list(reversed(vs)))
    for i in range(4):
        bm.faces.new((vs[i], vs[(i + 1) % 4], apex))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat(roof_mat))
    COLL.objects.link(obj)
    obj.parent = ROOT
    obj.name = f"{PREFIX}_{name}"
    obj.data.name = obj.name

    # Eave band + underside so the roof reads with thickness from below.
    box(f"{name}Band", (width + 0.18, 0.16, depth + 0.18),
        (cx, base_y + 0.02, cz), edge_mat)
    if finial:
        box(f"{name}Finial", (0.2, 0.3, 0.2), (cx, base_y + rise + 0.1, cz), edge_mat)
    return obj


def prism_x(name, x_center, profile, thickness, material):
    """Extrude a (z, y) profile along x — fills a roof wedge or wall gable."""
    xs = (x_center - thickness / 2, x_center + thickness / 2)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = [[bm.verts.new((x, -z, y)) for (z, y) in profile] for x in xs]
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
    obj.data.materials.append(mat(material))
    COLL.objects.link(obj)
    obj.parent = ROOT
    obj.name = f"{PREFIX}_{name}"
    obj.data.name = obj.name
    return obj


def skill_roof(width, depth, eave_z, base_low, base_high, thickness=0.2,
               roof_mat="MAT_roof", edge_mat="MAT_roofEdge", ribs=0,
               fascia=0.3):
    """One-slope (skillion) roof, high edge at +z. Returns its underside fn."""
    run = depth
    rise = base_high - base_low
    ang = math.atan2(rise, run)
    length = math.hypot(run, rise)
    y = (base_low + base_high) / 2
    z = eave_z + depth / 2

    def top_at(zz):
        return base_high - (eave_z + depth - zz) * (rise / run)

    def under_at(zz):
        return top_at(zz) - thickness / math.cos(ang)

    box("RoofSlope", (width, thickness, length), (0, y, z), roof_mat, (-ang, 0, 0))
    # Deep fascia on the high edge, slim one at the low edge.
    box("RoofFasciaHigh", (width, fascia, 0.16),
        (0, base_high - fascia / 2 + 0.02, eave_z + depth - 0.08), edge_mat)
    box("RoofFasciaLow", (width, 0.18, 0.14),
        (0, base_low - 0.04, eave_z + 0.07), edge_mat)
    for s in (-1, 1):
        box(f"RoofSide{s}", (0.08, thickness + 0.06, length),
            (s * (width / 2 - 0.03), y, z), edge_mat, (-ang, 0, 0))
    for i in range(ribs):
        u = -width / 2 + (i + 0.5) * (width / ribs)
        box(f"RoofRib{i}", (0.07, 0.05, length - 0.2),
            (u, y + thickness / 2, z), edge_mat, (-ang, 0, 0), cast=False)
    return under_at, top_at, ang


def battens(face, name, u0, u1, v0, v1, step=0.42, w=0.02,
            material="MAT_timber", depth=0.06):
    """Vertical board battens across a wall face (plank-wall texture)."""
    n = int((u1 - u0) / step)
    for i in range(n + 1):
        u = u0 + i * (u1 - u0) / n
        face.box(f"{name}{i}", (0.07, v1 - v0, depth), u, (v0 + v1) / 2, w,
                 material, cast=False)


# ---------------------------------------------------------------- openings
def window(face, name, u, v, w, width, height, cols=1, rows=2,
           pane="MAT_glass", frame="MAT_timberDark", muntin="MAT_timber",
           dark="MAT_timberDark", depth=0.16, display=False):
    """Framed window with a shadowed interior, pane and proud muntins.

    `display=True` puts the pane BEHIND the contents, so shelves, desks and
    tools read through the opening (the glass material is opaque).
    """
    face.box(f"{name}_Back", (width, height, 0.02), u, v, w + 0.012, dark, cast=False)
    if display:
        face.box(f"{name}_Pane", (width - 0.07, height - 0.07, 0.02), u, v, w + 0.03,
                 pane, cast=False)
    else:
        face.box(f"{name}_Pane", (width - 0.07, height - 0.07, 0.02), u, v, w + 0.075,
                 pane, cast=False)
    t = 0.1
    face.box(f"{name}_Sill", (width + 0.18, t, depth), u, v - height / 2 - 0.04, w + 0.03,
             frame)
    face.box(f"{name}_Head", (width + 0.18, t, depth), u, v + height / 2 + 0.04, w + 0.03,
             frame)
    for s in (-1, 1):
        face.box(f"{name}_Jamb{s}", (t, height + 0.18, depth),
                 u + s * (width / 2 + 0.04), v, w + 0.03, frame)
    for i in range(1, cols + 1):
        face.box(f"{name}_MullV{i}", (0.055, height, depth * 0.55),
                 u - width / 2 + width * i / (cols + 1), v, w + 0.095, muntin, cast=False)
    for j in range(1, rows + 1):
        face.box(f"{name}_MullH{j}", (width, 0.055, depth * 0.55),
                 u, v - height / 2 + height * j / (rows + 1), w + 0.095, muntin,
                 cast=False)


def shoji(face, name, u, v, w, width, height, cols=2, rows=3):
    window(face, name, u, v, w, width, height, cols=cols, rows=rows,
           pane="MAT_glass", frame="MAT_timberDark", muntin="MAT_timber")


def books(face, name, u, v, w, width, height, seed=7, shelves=2):
    """Shelves of coloured spines, read through the glass."""
    state = {"s": seed}

    def rand():
        state["s"] = (state["s"] * 16807) % 2147483647
        return state["s"] / 2147483647

    colours = ["MAT_bookRed", "MAT_bookBlue", "MAT_bookGreen", "MAT_bookOchre"]
    for k in range(shelves):
        sy = v - height / 2 + height * (0.24 + 0.4 * k)
        face.box(f"{name}_Shelf{k}", (width - 0.12, 0.045, 0.04), u, sy, w + 0.045,
                 "MAT_woodLight", cast=False)
        x = -width / 2 + 0.1
        i = 0
        while x < width / 2 - 0.18:
            bw = 0.09 + rand() * 0.1
            if x + bw > width / 2 - 0.08:
                break
            bh = height * (0.16 + rand() * 0.09)
            face.box(f"{name}_Book{k}_{i}", (bw, bh, 0.03),
                     u + x + bw / 2, sy + bh / 2 + 0.02, w + 0.05,
                     colours[int(rand() * 4)], cast=False)
            x += bw + 0.012
            i += 1


def desk(face, name, u, v, w, width=1.6):
    """Shallow workstation diorama: desk, monitor, keyboard, chair."""
    face.box(f"{name}_Top", (width, 0.05, 0.08), u, v, w + 0.045, "MAT_woodLight",
             cast=False)
    for s in (-1, 1):
        face.box(f"{name}_Leg{s}", (0.05, 0.62, 0.05), u + s * (width / 2 - 0.1),
                 v - 0.34, w + 0.045, "MAT_metalDark", cast=False)
    face.box(f"{name}_Screen", (0.46, 0.3, 0.02), u - width * 0.08, v + 0.34, w + 0.05,
             "MAT_screen", cast=False)
    face.box(f"{name}_Stand", (0.05, 0.14, 0.02), u - width * 0.08, v + 0.19, w + 0.05,
             "MAT_metalDark", cast=False)
    face.box(f"{name}_Keys", (0.36, 0.025, 0.06), u - width * 0.02, v + 0.09, w + 0.045,
             "MAT_metal", cast=False)
    face.box(f"{name}_Chair", (0.36, 0.34, 0.02), u + width * 0.36, v - 0.02, w + 0.03,
             "MAT_metalDark", cast=False)
    face.box(f"{name}_ChairBack", (0.34, 0.06, 0.02), u + width * 0.36, v + 0.2,
             w + 0.03, "MAT_metalDark", cast=False)


def toolwall(face, name, u, v, w, width=1.8):
    """Pegboard with hand tools — the workshop's window silhouette."""
    face.box(f"{name}_Board", (width, 0.86, 0.03), u, v, w + 0.035, "MAT_woodLight",
             cast=False)
    face.box(f"{name}_HammerHead", (0.2, 0.09, 0.02), u - width * 0.3, v + 0.18,
             w + 0.055, "MAT_metalDark", cast=False)
    face.box(f"{name}_HammerGrip", (0.05, 0.36, 0.02), u - width * 0.3, v - 0.04,
             w + 0.055, "MAT_timber", cast=False)
    face.box(f"{name}_SawBlade", (0.46, 0.1, 0.02), u + width * 0.16, v + 0.16,
             w + 0.055, "MAT_rail", cast=False)
    face.box(f"{name}_SawGrip", (0.09, 0.24, 0.02), u + width * 0.02, v + 0.1,
             w + 0.055, "MAT_door", cast=False)
    face.box(f"{name}_Wrench", (0.06, 0.38, 0.02), u + width * 0.36, v + 0.02,
             w + 0.055, "MAT_metal", cast=False)
    face.box(f"{name}_PegRail", (width - 0.16, 0.03, 0.02), u, v - 0.34, w + 0.05,
             "MAT_timberDark", cast=False)


def door(face, name, u, v, w, width=1.4, height=2.2, double=False,
         panel="MAT_door", frame="MAT_timberDark", lit=False):
    face.box(f"{name}_Frame", (width + 0.3, height + 0.16, 0.14), u, v + 0.06, w + 0.03,
             frame)
    if double:
        half = (width - 0.08) / 2
        for s in (-1, 1):
            face.box(f"{name}_Leaf{s}", (half, height - 0.06, 0.05),
                     u + s * (half / 2 + 0.02), v, w + 0.075, panel)
            face.box(f"{name}_Rail{s}", (half - 0.1, 0.08, 0.03),
                     u + s * (half / 2 + 0.02), v + height * 0.22, w + 0.105,
                     "MAT_woodPale", cast=False)
    else:
        face.box(f"{name}_Leaf", (width - 0.08, height - 0.06, 0.05), u, v, w + 0.075,
                 panel)
        face.box(f"{name}_Inset", (width * 0.55, height * 0.42, 0.03), u, v + height * 0.12,
                 w + 0.105, "MAT_woodPale", cast=False)
        face.box(f"{name}_Handle", (0.07, 0.2, 0.07), u + width * 0.32, v, w + 0.14,
                 "MAT_metalDark", cast=False)
    if lit:
        face.box(f"{name}_Lamp", (0.26, 0.34, 0.1),
                 u - width / 2 - 0.28, v + height * 0.55, w + 0.08, "MAT_lantern",
                 cast=False)
        face.box(f"{name}_LampHood", (0.36, 0.07, 0.2),
                 u - width / 2 - 0.28, v + height * 0.55 + 0.2, w + 0.08,
                 "MAT_metalDark")


# ---------------------------------------------------------------- outdoors
def foundation(width, depth, base, material="MAT_stone", skirt="MAT_stoneDark",
               name="Foundation"):
    box(name, (width + 0.4, base - 0.06, depth + 0.4),
        (0, (base - 0.06) / 2, 0), material)
    box(name + "Skirt", (width + 0.72, 0.16, depth + 0.72), (0, 0.08, 0), skirt)


def steps(face, name, u, w, width=2.0, count=2, rise=0.16, run=0.4, material="MAT_stone"):
    for i in range(count):
        face.box(f"{name}{i}", (width - i * 0.12, 0.16, run),
                 u, rise * (count - i) - 0.02, w + run * i + run / 2, material)
    # no overhanging lip: the treads read as solid masonry


def apron(name, x, z, width, depth, material="MAT_path", y=0.04):
    box(name, (width, 0.05, depth), (x, y, z), material, cast=False)


def stepping_stones(x0, z0, count, dx=0.25, dz=0.6, radius=0.32):
    for i in range(count):
        cyl(f"StepStone{i}", radius, 0.06,
            (x0 + (dx if i % 2 else -dx), 0.03, z0 + i * dz),
            "MAT_stone" if i % 2 else "MAT_stoneDark", verts=7)


def veranda(width, depth_front, deck_y=0.5, deck_depth=1.0, x=0.0,
            railing=True, tag=""):
    z = depth_front + deck_depth / 2
    box(f"Deck{tag}", (width, 0.16, deck_depth), (x, deck_y, z), "MAT_timber")
    box(f"DeckFascia{tag}", (width, 0.18, 0.14), (x, deck_y - 0.02, z + deck_depth / 2),
        "MAT_timberDark")
    for s in (-1, 1):
        box(f"DeckPost{tag}{s}", (0.16, 0.4, 0.16),
            (x + s * (width / 2 - 0.12), 0.2, z + deck_depth / 2 - 0.12),
            "MAT_timberDark")
    if railing:
        for s in (-1, 1):
            box(f"RailTop{tag}{s}", (width, 0.09, 0.09),
                (x, deck_y + 0.86, z + deck_depth / 2 - 0.06), "MAT_timber")
            for k in (-1, 0, 1):
                box(f"RailPost{tag}{s}{k}", (0.1, 0.9, 0.1),
                    (x + k * (width / 2 - 0.16), deck_y + 0.45,
                     z + deck_depth / 2 - 0.06), "MAT_timber")
            box(f"RailMid{tag}{s}", (width, 0.06, 0.06),
                (x, deck_y + 0.5, z + deck_depth / 2 - 0.06), "MAT_timber")


def rail_line(points, name="Railing", height=0.95, spacing=1.1):
    """Open post-and-rail (engawa edge, garden terrace)."""
    for i in range(len(points) - 1):
        ax, az = points[i]
        bx, bz = points[i + 1]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        if length < 0.05:
            continue
        theta = math.atan2(-dz, dx)
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        box(f"{name}Top{i}", (length, 0.09, 0.09), (mx, height, mz), "MAT_timber",
            (0, theta, 0))
        box(f"{name}Mid{i}", (length, 0.06, 0.06), (mx, height * 0.55, mz),
            "MAT_timber", (0, theta, 0))
        n = max(1, int(length / spacing))
        for k in range(n + 1):
            px = ax + dx * k / n
            pz = az + dz * k / n
            box(f"{name}Post{i}_{k}", (0.1, height, 0.1), (px, height / 2, pz),
                "MAT_timberDark")


def fence(points, name="Fence", height=1.0):
    for i in range(len(points) - 1):
        ax, az = points[i]
        bx, bz = points[i + 1]
        dx, dz = bx - ax, bz - az
        length = math.hypot(dx, dz)
        if length < 0.05:
            continue
        theta = math.atan2(-dz, dx)
        mx, mz = (ax + bx) / 2, (az + bz) / 2
        box(f"{name}RailA{i}", (length, 0.11, 0.08), (mx, height * 0.72, mz),
            "MAT_timber", (0, theta, 0))
        box(f"{name}RailB{i}", (length, 0.09, 0.08), (mx, height * 0.36, mz),
            "MAT_timber", (0, theta, 0))
        n = max(1, round(length / 1.2))
        for k in range(n + 1):
            px = ax + dx * k / n
            pz = az + dz * k / n
            box(f"{name}Post{i}_{k}", (0.13, height, 0.13), (px, height / 2, pz),
                "MAT_timberDark")


def hedge(x, z, width, depth, height=0.55, name="Hedge", material="MAT_hedge"):
    box(name, (width, height, depth), (x, height / 2, z), material)


def shrub(x, z, radius=0.55, material="MAT_hedge", name="Shrub", squash=0.85):
    blob(name, radius, (x, radius * squash, z), material,
         scale=(1.0, squash, 1.0))


def flowers(x, z, spread_x, spread_z, count, seed=11, name="Flower"):
    state = {"s": seed}

    def rand():
        state["s"] = (state["s"] * 16807) % 2147483647
        return state["s"] / 2147483647

    for i in range(count):
        fx = x - spread_x / 2 + rand() * spread_x
        fz = z - spread_z / 2 + rand() * spread_z
        blob(f"{name}{i}", 0.14, (fx, 0.18, fz),
             "MAT_flowerPink" if i % 2 else "MAT_flowerYellow", subdiv=1)


def rocks(x, z, count, spread=1.2, seed=5, name="Rock"):
    state = {"s": seed}

    def rand():
        state["s"] = (state["s"] * 16807) % 2147483647
        return state["s"] / 2147483647

    for i in range(count):
        r = 0.16 + rand() * 0.16
        blob(f"{name}{i}", r, (x - spread / 2 + rand() * spread, r * 0.7,
                               z - spread / 2 + rand() * spread),
             "MAT_stoneScatter", rot=(0, rand() * 3, 0), subdiv=1)


def lantern(x, z, height=2.1, name="Lantern"):
    """Stone lantern: base, shaft, light box, cap."""
    box(f"{name}Base", (0.62, 0.2, 0.62), (x, 0.1, z), "MAT_stoneDark")
    cyl(f"{name}Shaft", 0.16, height - 0.55, (x, (height - 0.55) / 2 + 0.15, z),
        "MAT_stone")
    box(f"{name}Box", (0.44, 0.42, 0.44), (x, height - 0.16, z), "MAT_lantern")
    box(f"{name}Cap", (0.72, 0.16, 0.72), (x, height + 0.12, z), "MAT_stoneDark")
    box(f"{name}CapTop", (0.4, 0.14, 0.4), (x, height + 0.26, z), "MAT_stone")


def wall_lamp(face, u, v, w=0.0, name="WallLamp"):
    face.box(f"{name}Bracket", (0.42, 0.09, 0.12), u, v + 0.2, w + 0.12, "MAT_metalDark")
    face.box(f"{name}Box", (0.28, 0.36, 0.26), u, v, w + 0.24, "MAT_lantern")
    face.box(f"{name}Hood", (0.38, 0.07, 0.36), u, v + 0.21, w + 0.24, "MAT_metalDark")
    face.box(f"{name}Foot", (0.3, 0.06, 0.28), u, v - 0.2, w + 0.24, "MAT_metalDark")


def sign(x, z, width=1.5, height=2.2, rotation=0.0, name="Sign",
         board="MAT_woodLight", bars=2):
    """Post-mounted board (abstract, no text: the site adds real labels)."""
    box(f"{name}Post", (0.16, height, 0.16), (x, height / 2, z), "MAT_timberDark",
        (0, rotation, 0))
    box(f"{name}Board", (width, 0.8, 0.1), (x, height - 0.3, z), board,
        (0, rotation, 0))
    for i in range(bars):
        box(f"{name}Bar{i}", (width * (0.72 - i * 0.16), 0.09, 0.04),
            (x, height - 0.16 - i * 0.18, z + 0.08), "MAT_timberDark",
            (0, rotation, 0), cast=False)
    box(f"{name}Cap", (width + 0.24, 0.12, 0.28), (x, height + 0.16, z), "MAT_roof",
        (0, rotation, 0))


def bench(x, z, rotation=0.0, name="Bench"):
    box(f"{name}Seat", (1.5, 0.1, 0.46), (x, 0.46, z), "MAT_woodLight", (0, rotation, 0))
    box(f"{name}BackTop", (1.5, 0.12, 0.1), (x, 0.92, z - 0.21), "MAT_woodLight",
        (0, rotation, 0))
    box(f"{name}BackMid", (1.5, 0.09, 0.3), (x, 0.7, z - 0.21), "MAT_woodLight",
        (0, rotation, 0), cast=False)
    for s in (-1, 1):
        box(f"{name}Leg{s}", (0.1, 0.46, 0.4), (x + s * 0.62, 0.23, z - 0.04),
            "MAT_timberDark", (0, rotation, 0))
        box(f"{name}BackPost{s}", (0.08, 0.44, 0.08), (x + s * 0.62, 0.72, z - 0.21),
            "MAT_timberDark", (0, rotation, 0))


def post_box(x, z, rotation=0.0, name="PostBox"):
    """Japanese post box: red cylinder, enamel band, cap, slot (readable)."""
    cyl(f"{name}Body", 0.34, 1.05, (x, 0.62, z), "MAT_postRed", verts=14)
    box(f"{name}Band", (0.7, 0.1, 0.08), (x, 1.02, z + 0.3), "MAT_enamel",
        (0, rotation, 0))
    box(f"{name}Slot", (0.42, 0.08, 0.06), (x, 0.92, z + 0.33), "MAT_metalDark",
        (0, rotation, 0), cast=False)
    cyl(f"{name}Cap", 0.4, 0.14, (x, 1.2, z), "MAT_postRed", verts=14)
    box(f"{name}Foot", (0.78, 0.12, 0.78), (x, 0.06, z), "MAT_stoneDark")
    box(f"{name}Emblem", (0.2, 0.2, 0.05), (x, 0.72, z + 0.32), "MAT_enamel",
        (0, rotation, 0), cast=False)


# ---------------------------------------------------------------- export
def scene_bounds(prefix):
    lo = Vector((1e9, 1e9, 1e9))
    hi = Vector((-1e9, -1e9, -1e9))
    deps = bpy.context.evaluated_depsgraph_get()
    for obj in bpy.data.objects:
        if obj.type != "MESH" or not obj.name.startswith(prefix + "_"):
            continue
        ev = obj.evaluated_get(deps)
        for corner in ev.bound_box:
            world = ev.matrix_world @ Vector(corner)
            for i in range(3):
                lo[i] = min(lo[i], world[i])
                hi[i] = max(hi[i], world[i])
    return lo, hi


def export(prefix, path):
    """Bake transforms, join per material, export a local-space GLB."""
    root = bpy.data.objects[prefix + "_ROOT"]
    saved = root.matrix_world.copy()
    root.matrix_world = Matrix.Identity(4)
    bpy.context.view_layer.update()

    parts = [o for o in bpy.data.objects
             if o.type == "MESH" and o.name.startswith(prefix + "_")]
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    groups = {}
    for obj in parts:
        key = obj.data.materials[0].name if obj.data.materials else "MAT_none"
        groups.setdefault(key, []).append(obj)

    joined = []
    for key, group in sorted(groups.items()):
        bpy.ops.object.select_all(action="DESELECT")
        for obj in group:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = group[0]
        if len(group) > 1:
            bpy.ops.object.join()
        obj = bpy.context.view_layer.objects.active
        obj.name = f"{prefix}_{key.removeprefix('MAT_')}"
        obj.data.name = obj.name
        joined.append(obj)

    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in joined:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root

    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_yup=True,
        export_apply=True, export_cameras=False, export_lights=False,
        export_materials="EXPORT", export_extras=False)

    tris = 0
    for obj in joined:
        obj.data.calc_loop_triangles()
        tris += len(obj.data.loop_triangles)
    root.matrix_world = saved
    return {"meshes": len(joined), "materials": len(groups), "triangles": tris,
            "bytes": os.path.getsize(path)}
