# Village Art — Asset Inventory & Licensing

All pixel art in the village is **original work authored in this repository**.
No third-party sprites, tilesets, stock images, fonts, or AI-generated assets are
used. There are no external asset files at all — every sprite is code, so the
bundle ships zero image dependencies for the world.

**License:** original content of this project (same terms as the repository).
Third-party code dependencies (React, Vite, Tailwind, lucide-react, etc.) keep
their own licenses; none contribute pixels.

## How art is authored

Three code-driven techniques, all drawing into `OffscreenCanvas`/`<canvas>`
pixel buffers at logical 16×16 (or larger for buildings):

1. **String-grid tiles** — hand-authored rows of palette characters (`.` = grass
   green, `#` = outline, …), one character per pixel. Used for terrain tiles.
2. **`Pix` builder** (`art/pix.ts`) — a tiny imperative pixel buffer with
   `px/rect/row/sprite` helpers plus vertical/horizontal mirroring. Used for
   props and structured shapes.
3. **Procedural buildings** (`render/buildings.ts`) — parametric drawing per
   `BuildingKind` (walls, shoji windows, noren curtains, kawara roof tiles,
   plaques). Consistent top-left light source across every asset.

All assets share one palette (`art/palette.ts`) and the same lighting
convention: light from the top-left, 1px dark outline on the shadow side.

## Inventory

### Terrain tiles — `art/tiles.ts`

| Asset | Size | Notes |
| --- | --- | --- |
| `GRASS_A`, `GRASS_B` | 16×16 | two variants, dithered for anti-tiling |
| `FLOWERS` | 16×16 | grass + scattered blossoms |
| `PATH_A`, `PATH_B` | 16×16 | packed-earth path variants |
| `WATER` | 16×16 | river base tile (animated shimmer overlay) |
| `BRIDGE` | 16×16 | plank bridge deck |
| `BANK_*` | 16×N strips | river-bank edges, composed by 4-bit autotiling (`render/atlas.ts`) |

### Props — `art/props.ts`

| Asset | Notes |
| --- | --- |
| `PINE`, `ROUND_TREE` | border forest + field trees |
| `SAKURA` | cherry tree, pink canopy |
| `BUSH`, `ROCK`, `FLOWER_PATCH` | ground dressing |
| `LANTERN` | stone lantern |
| `FENCE` | wooden fence segment (tiling) |
| `SIGN` | wayfinding plaque (icon varies by location) |
| `MAILBOX`, `WELL`, `CRATE`, `BARREL`, `BENCH` | village dressing |

Border forest trees are placed procedurally (`forestBorder()` in
`world/mapData.ts`), not hand-placed, and skip the station vista gap and river
rows by rule.

### Selection highlight — `render/highlight.ts`

Screen-space glow, edge outline, and corner ticks drawn over a building's
hotspot rect — warm on hover, pulsing when the camera holds on it.

### Buildings — `render/buildings.ts`

Six kinds + two cottages: `cottage-a`, `cottage-b` (My Home), `library`,
`technology-center`, `workshop`, `station`, `post-office`. Each is drawn
procedurally with kind-specific roof color, entrance (noren/door), windows, and
a plaque icon identifying the location.

### Background — `render/background.ts`

Pink pastel sky gradient, warm sun disc, two mountain ranges
(procedural ridge noise, rose far / violet-blue near, zoom-aware parallax),
forest horizon, and a warm paper margin band below the world. Drawn per-frame
behind the baked world with the camera's zoom; not part of the static atlas.

### Environment animation — `render/animation.ts`

Falling sakura petals, water shimmer dashes. Both freeze when
`prefers-reduced-motion: reduce` is active (verified byte-identical frames).

## Camera & rendering

Navigation is camera-based (no player, no collision). `render/camera.ts`
defines two fixed vantages: the fit-everything `overviewCamera` (zoom ≈ 0.3,
world centred on a warm paper margin) and `buildingCamera` (zoom 1 centred on
a selected building). Flights between them ease x/y/zoom with cubic
in-out (~1.1 s); `prefers-reduced-motion` snaps instantly.

`render/atlas.ts` bakes terrain → buildings → objects (painter-sorted) into one
static `1152×768` world canvas once at startup. Per frame the renderer only
composites: background → world (camera transform) → animated water → warm
light → selection highlights → sakura sway → petals. No per-frame drawing of
static art. DOM hotspot buttons follow the camera imperatively each frame.

## Extending the art

- New terrain: add a string-grid tile in `art/tiles.ts`, register the id in
  `world/types.ts`, use its char in `MAP_ROWS`.
- New prop: build it with `Pix` in `art/props.ts`, add to `PLACED_OBJECTS`.
- New building kind: add a style branch in `render/buildings.ts` and a
  `BUILDINGS` entry; hotspot, camera anchor, and location anchor follow from
  the footprint.
