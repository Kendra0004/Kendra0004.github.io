"""Headless build driver for one village building.

    blender --background assets/blender/hoshimura_master.blend \
            --python assets/blender/buildings/build_headless.py -- village_library

Builds the building into its own collection at its site position, saves the
editable master, renders the five reference angles, then exports a local-space
GLB (transforms baked, one mesh per material) and exits without saving the
joined scene.
"""

import importlib
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import kit as K  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
slug = argv[0]
mod = importlib.import_module("build_" + slug)
spec = mod.SPEC

K.begin(spec["prefix"], spec["collection"], spec["position"])
mod.build()

bpy.ops.wm.save_as_mainfile(filepath=K.MASTER)
print("BUILT", spec["prefix"],
      len([o for o in bpy.data.objects if o.name.startswith(spec["prefix"] + "_")]) - 1,
      "parts")

# ------------------------------------------------------------------ renders
scene = bpy.context.scene
cam = bpy.data.objects["PreviewCamera"]
scene.camera = cam
cam.data.type = "ORTHO"
scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.resolution_x = 960
scene.render.resolution_y = 720
try:
    scene.eevee.taa_render_samples = 24
except Exception as exc:  # property naming differs across versions
    print("samples:", exc)

lo, hi = K.scene_bounds(spec["prefix"])
target = (lo + hi) / 2
size = hi - lo
scale = max(size.x, size.z) * 1.45
if size.y * 1.35 > scale:
    scale = size.y * 1.35
cam.data.ortho_scale = max(6.0, scale)

DIST = 40.0
ANGLES = [("front", 0, 8), ("front_left", -45, 15), ("front_right", 45, 15),
          ("side", 90, 10), ("iso", 45, 30)]


def place(az, el):
    a, e = math.radians(az), math.radians(el)
    cam.location = target + Vector((math.sin(a) * math.cos(e) * DIST,
                                    -math.cos(a) * math.cos(e) * DIST,
                                    math.sin(e) * DIST))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()


for name, az, el in ANGLES:
    place(az, el)
    scene.render.filepath = os.path.join(K.RENDERS, f"{spec['render']}_{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name)

place(45, 30)
bpy.ops.wm.save_as_mainfile(filepath=K.MASTER)

# ------------------------------------------------------------------- export
stats = K.export(spec["prefix"], os.path.join(K.EXPORTS, spec["glb"]))
print("EXPORTED", spec["glb"], stats)
print("HEADLESS_BUILD_DONE")
