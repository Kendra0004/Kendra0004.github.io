# Hoshimura Blender Assets

Blender source files for the Hoshimura village 3D buildings, driven through
**MCP for Blender** (`mcp-for-blender`, OpenCode server `blender-mcp`) so the
assistant can model, save and export directly from a live Blender session.

## Layout

```
assets/blender/
├── hoshimura_master.blend       # reusable scene: collections, palette, lighting, camera
├── buildings/
│   ├── scene_setup.py           # idempotent collections + palette + lighting + camera
│   ├── build_my_home.py         # My Home geometry (155 editable parts)
│   ├── build_my_home_headless.py# headless driver: build → save → render → export
│   └── verify_glb.mjs           # Node GLTFLoader structural check of an export
├── materials/palette.json       # shared palette, mirrors src/village/buildings/materials.ts
├── exports/                     # optimized GLB files consumed by the website
│   └── my_home.glb
└── renders/                     # reference renders + contact sheet
```

`exports/` and `renders/` are generated output; the build scripts are the
reproducible source of truth — re-running a script inside a fresh
`hoshimura_master.blend` regenerates the model.

## Conventions

- **Scale**: 1 Blender unit = 1 Hoshimura scene unit. My Home is 7.2 × 4.4
  units (the exact footprint of the procedural model it replaces).
- **Orientation**: models are built with the building **front facing −Y**
  (Blender front view). The glTF exporter maps −Y → +Z, so the GLB arrives in
  three.js with the front facing +Z — the same convention the procedural
  buildings use. No rotation is applied on import.
- **Origin**: ground level (z = 0) at the centre of the building footprint, so
  a GLB can be placed with a single position vector.
- **Collections**: `Buildings`, `Roofs`, `ArchitecturalDetails`,
  `WindowsDoors`, `Vegetation`, `Props`, `Lighting`, `Cameras`.
- **Naming**: every object is prefixed `MyHome_` (or `<Building>_`) with a
  descriptive suffix — no `Cube.001`.
- **Materials**: shared `MAT_*` materials matching the website palette
  (linear base colours converted from the same sRGB hex values the site uses).
- **Lighting**: warm afternoon key sun (soft ~6° penumbra) + cool sky fill +
  warm world background — set up in the master scene, not per building.
- **Camera**: orthographic preview camera at the site's ISO view
  (azimuth 45°, elevation 30°).

## Workflow

Live MCP session (interactive modelling):

1. Start Blender with the MCP addon (socket `localhost:9876`).
2. Open `hoshimura_master.blend`.
3. Model via MCP `execute_blender_code`, or re-run a build script:

   ```python
   exec(compile(open('/home/limboofren/hoshimura/assets/blender/buildings/build_my_home.py').read(),
                'build_my_home.py', 'exec'))
   ```

4. Verify visually with MCP `look` / rendered stills into `renders/`.

Headless build (what the committed renders/exports were produced with — no
GUI, fully reproducible):

```bash
cd /home/limboofren/hoshimura
~/apps/blender/blender --background assets/blender/hoshimura_master.blend \
  --python assets/blender/buildings/build_my_home_headless.py
```

The driver rebuilds My Home from `build_my_home.py`, saves the editable
one-object-per-part scene, renders the five reference angles, restores the ISO
camera, then exports the GLB from a **per-material join**.

Export optimisation: at export time every part's transform is baked into the
mesh and the 155 parts are joined per material — 183 objects / 315 kB became
**18 meshes / 207 kB** (3,334 triangles, 18 materials) with identical geometry
and shading, so the site draws it in 18 calls. The `.blend` keeps the editable
parts; mesh datablocks are renamed to match their objects so no `Cube.199`
names leak into the GLB.

Verification (structure, not pixels):

```bash
node assets/blender/buildings/verify_glb.mjs   # parses via three's GLTFLoader
```

It asserts the parse succeeds, the mesh/material/triangle counts, that no
cameras or lights are exported, the world bounding box, the root node and the
material list.

## Website integration

`src/village/buildings/MyHome.tsx` loads `../assets/my_home.glb` through Vite's
`?url` import and `useGLTF`, clones the scene, opts every mesh into the shadow
pass, and places it at `[-19, 0, 0.6]` — the exact transform the procedural
house used (the GLB's own origin is the ground centre of the footprint).

- The **cherry tree stays procedural** (`CherryBlossomTree`): it is the only
  animated element (sway + falling petals) and a static GLB cannot carry it.
- An **error boundary** swaps in the Phase 3.2 `HousePrototype` if the asset
  ever fails to fetch or parse, so the plot is never empty.
- Reference stills for the website are in `assets/screenshots/phase-3.4a/`.

## Security

The MCP addon socket listens on `127.0.0.1:9876` only (no auth — never expose
it beyond localhost). Telemetry is disabled (`DISABLE_TELEMETRY=true`).

## Phase 3.4B — the five detailed buildings

The five remaining buildings (Library, Technology Center, Inventor's
Workshop, Village Hall, Post Office) are modelled in Blender with the
shared kit (`buildings/kit.py`) and the headless driver
(`buildings/build_headless.py`). Each building has its own script
(`build_village_library.py`, `build_technology_center.py`,
`build_inventors_workshop.py`, `build_village_hall.py`,
`build_post_office.py`), its own collection
(`Building_Library`, `Building_Technology_Center`,
`Building_Inventors_Workshop`, `Building_Village_Hall`,
`Building_Post_Office`) and its own root empty
(`VillageLibrary_ROOT`, …).

Pipeline (same as My Home, with one fix): build at local origin, save the
editable master, render the five reference angles (front, front-left,
front-right, side, iso), then export a GLB with the root transform zeroed
and the parts joined per material. Because the parts are parented to the
root with an identity parent inverse, the baked vertices are in
building-local coordinates (origin at the footprint centre, front at +Z),
so the site places each model at its anchor (for example the library at
`[-23, 0, -12.3]`).

Exports land in `assets/blender/exports/` and are copied to
`src/village/assets/` for the site:

| GLB | meshes | triangles | bytes |
| --- | --- | --- | --- |
| village_library.glb | 22 | 3,158 | 248,980 |
| technology_center.glb | 20 | 1,872 | 161,144 |
| inventors_workshop.glb | 16 | 2,860 | 212,268 |
| village_hall.glb | 15 | 1,634 | 136,096 |
| post_office.glb | 18 | 1,128 | 95,692 |

Total new payload: 944,180 bytes (≈ 923 kB) on top of My Home (206,652).

The React side (`src/village/buildings/GLBBuilding.tsx`) loads each GLB
with `useGLTF`, clones the scene, opts every mesh into the shadow pass,
and wraps the load in a Suspense + error boundary that swaps in the
procedural building (e.g. `VillageLibraryProcedural`). `RailwayStation.tsx`
was removed; the Village Hall is `VillageHall.tsx` (GLB +
procedural fallback).

Reference stills for the five buildings are in
`assets/blender/renders/` (five angles each) and the website screenshots
are in `assets/screenshots/phase-3.4b/`.
