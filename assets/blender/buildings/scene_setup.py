"""
Hoshimura master-scene setup (idempotent).

Creates the reusable scene configuration used by every building:
collections, the shared material palette, warm-afternoon lighting,
the orthographic preview camera and render settings.

Safe to re-run: only creates what is missing, never duplicates.

Run inside Blender (via MCP execute_blender_code):
    exec(compile(open('.../scene_setup.py').read(), 'scene_setup.py', 'exec'))
"""

import bpy
import math
from mathutils import Vector

COLLECTIONS = [
    "Buildings", "Roofs", "ArchitecturalDetails", "WindowsDoors",
    "Vegetation", "Props", "Lighting", "Cameras",
]

# (name, sRGB hex, roughness, metalness, emissive hex, emissive strength)
PALETTE = [
    ("MAT_plaster", "#f3ead8", 0.95, 0.0, None, 0.0),
    ("MAT_plasterWarm", "#ead9c2", 0.95, 0.0, None, 0.0),
    ("MAT_timber", "#6b4a33", 0.90, 0.0, None, 0.0),
    ("MAT_timberDark", "#4a3325", 0.90, 0.0, None, 0.0),
    ("MAT_roof", "#4f5b6b", 0.85, 0.0, None, 0.0),
    ("MAT_roofEdge", "#3d4753", 0.85, 0.0, None, 0.0),
    ("MAT_stone", "#a8a29a", 1.00, 0.0, None, 0.0),
    ("MAT_stoneDark", "#8d8880", 1.00, 0.0, None, 0.0),
    ("MAT_glass", "#ffe9c4", 0.40, 0.0, "#ffd9a0", 0.35),
    ("MAT_door", "#7a5238", 0.85, 0.0, None, 0.0),
    ("MAT_lantern", "#f6e7c8", 0.60, 0.0, "#ffcf8a", 0.50),
    ("MAT_path", "#d8b98b", 1.00, 0.0, None, 0.0),
    ("MAT_woodLight", "#c9a876", 0.90, 0.0, None, 0.0),
    ("MAT_woodPale", "#e0c9a0", 0.90, 0.0, None, 0.0),
    ("MAT_postRed", "#c93a2b", 0.65, 0.0, None, 0.0),
    ("MAT_enamel", "#f5f2ea", 0.55, 0.0, None, 0.0),
    ("MAT_metal", "#5c5f66", 0.60, 0.25, None, 0.0),
    ("MAT_metalDark", "#3f4247", 0.70, 0.20, None, 0.0),
    ("MAT_concrete", "#cfc9bd", 0.95, 0.0, None, 0.0),
    ("MAT_hedge", "#5f8f5a", 1.00, 0.0, None, 0.0),
    ("MAT_shingle", "#6b5546", 0.90, 0.0, None, 0.0),
    ("MAT_postRoof", "#8a5a4a", 0.85, 0.0, None, 0.0),
]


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


# ---------------------------------------------------------------- collections
scene = bpy.context.scene
for name in COLLECTIONS:
    if name not in bpy.data.collections:
        bpy.data.collections.new(name)
        scene.collection.children.link(bpy.data.collections[name])

# ---------------------------------------------------------------- palette
# Fake users keep the full palette in the saved file even when a material is
# not yet assigned to any object (otherwise Blender purges it on save).
for args in PALETTE:
    make_mat(*args).use_fake_user = True

# ---------------------------------------------------------------- world
world = bpy.data.worlds.get("HoshimuraWorld")
if world is None:
    world = bpy.data.worlds.new("HoshimuraWorld")
scene.world = world
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
sky = hex_rgb("#cfe0ea")
bg.inputs["Color"].default_value = (*[srgb_to_linear(c) for c in sky], 1.0)
bg.inputs["Strength"].default_value = 0.65

# ---------------------------------------------------------------- lighting
if "AfternoonSun" not in bpy.data.objects:
    sun_data = bpy.data.lights.new("AfternoonSun", type="SUN")
    sun_data.energy = 3.5
    sun_data.color = (1.0, 0.91, 0.78)     # warm afternoon key
    sun_data.angle = 0.105                 # ~6 deg soft shadow penumbra
    sun = bpy.data.objects.new("AfternoonSun", sun_data)
    bpy.data.collections["Lighting"].objects.link(sun)
    sun.rotation_euler = (0.9, 0.0, 0.7)

if "SkyFill" not in bpy.data.objects:
    fill_data = bpy.data.lights.new("SkyFill", type="SUN")
    fill_data.energy = 0.6
    fill_data.color = (0.75, 0.85, 1.0)    # cool sky bounce
    fill_data.angle = 1.2
    fill = bpy.data.objects.new("SkyFill", fill_data)
    bpy.data.collections["Lighting"].objects.link(fill)
    fill.rotation_euler = (2.2, 0.0, -2.4)

# ---------------------------------------------------------------- camera
if "PreviewCamera" not in bpy.data.objects:
    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 16.0
    cam = bpy.data.objects.new("PreviewCamera", cam_data)
    bpy.data.collections["Cameras"].objects.link(cam)
    az, el = math.radians(45), math.radians(30)   # the site's ISO view
    dist = 30.0
    cam.location = (
        dist * math.cos(el) * math.sin(az),
        -dist * math.cos(el) * math.cos(az),
        dist * math.sin(el),
    )
    target = Vector((0.0, 0.0, 2.5))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
scene.camera = bpy.data.objects["PreviewCamera"]

# ---------------------------------------------------------------- render
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 960
scene.render.resolution_y = 720
scene.render.film_transparent = False

print("SCENE_SETUP_OK", sorted(c.name for c in bpy.data.collections))
