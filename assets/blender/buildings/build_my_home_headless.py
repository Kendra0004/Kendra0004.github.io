"""
Headless driver: build My Home, render the reference angles, export the GLB.

Runs inside plain background Blender (no MCP socket, no GUI), which keeps
the pipeline reproducible and immune to the GUI crash on file reload:

    blender --background assets/blender/hoshimura_master.blend \
            --python assets/blender/buildings/build_my_home_headless.py

Steps
  1. exec build_my_home.py   (scene setup + full My Home geometry)
  2. save the master .blend
  3. render five reference stills into assets/blender/renders/
  4. export assets/blender/exports/my_home.glb (My Home only, +Y up)
  5. save the .blend again (camera moved back to the site ISO view)
"""

import bpy
import math
import os

from mathutils import Vector

ROOT = "/home/limboofren/hoshimura/assets/blender"
RENDERS = os.path.join(ROOT, "renders")
EXPORTS = os.path.join(ROOT, "exports")
os.makedirs(RENDERS, exist_ok=True)
os.makedirs(EXPORTS, exist_ok=True)

# ------------------------------------------------------------------ 1. build
exec(compile(open(os.path.join(ROOT, "buildings", "build_my_home.py")).read(),
             "build_my_home.py", "exec"))

# ------------------------------------------------------------------ 2. save
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "hoshimura_master.blend"))

# ------------------------------------------------------------------ 3. render
scene = bpy.context.scene
cam = bpy.data.objects["PreviewCamera"]
cam.data.type = "ORTHO"
cam.data.ortho_scale = 14.0
scene.camera = cam
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 960
scene.render.resolution_y = 720
try:
    scene.eevee.taa_render_samples = 24
except Exception as exc:  # older/newer property naming
    print("samples:", exc)

TARGET = Vector((0.0, 0.0, 2.6))
DIST = 30.0
ANGLES = [
    ("front", 0, 8),
    ("front_left", -45, 15),
    ("front_right", 45, 15),
    ("side", 90, 10),
    ("iso", 45, 30),
]
for name, az, el in ANGLES:
    a, e = math.radians(az), math.radians(el)
    cam.location = TARGET + Vector((
        math.sin(a) * math.cos(e) * DIST,
        -math.cos(a) * math.cos(e) * DIST,
        math.sin(e) * DIST,
    ))
    cam.rotation_euler = (TARGET - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(RENDERS, f"my_home_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)

# Restore the site ISO framing and persist the editable master (one object
# per part) BEFORE the export-time join below flattens it.
a, e = math.radians(45), math.radians(30)
cam.location = TARGET + Vector((
    math.sin(a) * math.cos(e) * DIST,
    -math.cos(a) * math.cos(e) * DIST,
    math.sin(e) * DIST,
))
cam.rotation_euler = (TARGET - cam.location).to_track_quat("-Z", "Y").to_euler()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "hoshimura_master.blend"))

# ------------------------------------------------------------------ 4. export
# Runtime optimisation: bake every transform into the mesh and join the parts
# per material. 183 small objects → ~18 draw calls, which is what keeps the
# GLB cheap to render (and avoids a per-frame cost that matters on software
# renderers). The .blend above still holds the editable per-part objects.
bpy.ops.object.select_all(action="DESELECT")
parts = [o for o in bpy.data.objects
         if o.type == "MESH" and o.name.startswith("MyHome_")]
for obj in parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

by_material = {}
for obj in parts:
    mat = obj.data.materials[0] if obj.data.materials else None
    by_material.setdefault(mat.name if mat else "none", []).append(obj)

root = bpy.data.objects["MyHome_ROOT"]
for mat_name, group in sorted(by_material.items()):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    if len(group) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = f"MyHome_{mat_name.removeprefix('MAT_')}"
    joined.data.name = joined.name  # no Cube.199 datablocks in the GLB

joined_parts = [o for o in bpy.data.objects
                if o.type == "MESH" and o.name.startswith("MyHome_")]
bpy.ops.object.select_all(action="DESELECT")
root.select_set(True)
for obj in joined_parts:
    obj.select_set(True)
bpy.context.view_layer.objects.active = root

glb = os.path.join(EXPORTS, "my_home.glb")
bpy.ops.export_scene.gltf(
    filepath=glb,
    export_format="GLB",
    use_selection=True,
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
    export_materials="EXPORT",
    export_extras=False,
)
print("EXPORTED", len(joined_parts) + 1, "objects", os.path.getsize(glb), "bytes")
print("EXPORT_MATERIALS", len(by_material))

foreign = sorted(o.name for o in bpy.data.objects
                 if not o.name.startswith("MyHome_"))
print("FOREIGN_OBJECTS", foreign)
print("MATERIALS", len(bpy.data.materials))
print("HEADLESS_BUILD_DONE")
