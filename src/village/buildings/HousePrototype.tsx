import {
  BuildingBase,
  BuildingDetails,
  Roof,
  Engawa,
  GardenFence,
  GardenDetails,
  CherryBlossomTree,
} from './BuildingDetails'
import { MAT } from './materials'

/**
 * My Home prototype — the single detailed building of Phase 3.2.
 *
 * Assembles foundation → walls → roof → facade details → garden
 * (fence, lantern, stepping stones, flower bed) → cherry tree → the
 * dirt path that connects to the village path network (laid over the
 * map-derived path tiles from Terrain).
 *
 * World placement uses the SAME map coordinates as the 2D renderer:
 * home footprint = tiles (12,23)–(21,27).
 */

const HOME_W = 7.2 // scene units (plot is 10 wide)
const HOME_D = 4.4
const WALL_H = 3.6

/** Plot bounds in scene units (from map tile footprint). */
const PLOT = { minX: -24, maxX: -14, minZ: -1, maxZ: 4 }

export function HousePrototype() {
  const houseX = -19
  const houseZ = 0.6 // front wall ≈ z 2.8, door step onto the path below

  return (
    <group>
      {/* ---- The house ---- */}
      <group position={[houseX, 0, houseZ]}>
        <BuildingBase w={HOME_W} d={HOME_D} />
        {/* Walls — plaster block sitting on the foundation */}
        <mesh position={[0, 0.5 + WALL_H / 2, 0]} material={MAT.plaster} castShadow receiveShadow>
          <boxGeometry args={[HOME_W, WALL_H, HOME_D]} />
        </mesh>
        {/* Timber skirt board where wall meets foundation */}
        <mesh position={[0, 0.62, 0]} material={MAT.timberDark} castShadow>
          <boxGeometry args={[HOME_W + 0.1, 0.26, HOME_D + 0.1]} />
        </mesh>
        <Roof w={HOME_W} d={HOME_D} baseY={0.5 + WALL_H} overhang={0.75} detail snowName="MyHome" />
        <BuildingDetails w={HOME_W} d={HOME_D} />
        {/* Engawa — the low veranda flanking the entrance */}
        <Engawa w={HOME_W} d={HOME_D} />
      </group>

      {/* ---- Garden ---- */}
      {/* Fence: west, north and east sides; the south runs flank the gate */}
      <GardenFence
        points={[
          [PLOT.minX + 0.3, PLOT.maxZ - 0.3],
          [PLOT.minX + 0.3, PLOT.minZ + 0.3],
          [PLOT.maxX - 0.3, PLOT.minZ + 0.3],
          [PLOT.maxX - 0.3, PLOT.maxZ - 0.3],
        ]}
      />
      {/* South fence runs either side of the gate */}
      <GardenFence
        points={[
          [PLOT.minX + 0.3, PLOT.maxZ - 0.3],
          [-20.4, PLOT.maxZ - 0.3],
        ]}
      />
      <GardenFence
        points={[
          [-17.6, PLOT.maxZ - 0.3],
          [PLOT.maxX - 0.3, PLOT.maxZ - 0.3],
        ]}
      />
      {/* Lantern, stepping stones and flower bed — plot-relative */}
      <group position={[houseX, 0, 0]}>
        <GardenDetails />
      </group>

      {/* ---- Path from the door to the village path network ---- */}
      {/* The village path tile runs at scene z ≈ 4.5 (map row 28). */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[houseX, 0.05, 4.0]} receiveShadow material={MAT.path}>
        <planeGeometry args={[2.2, 1.6]} />
      </mesh>

      {/* ---- Cherry tree ---- */}
      <CherryBlossomTree position={[-15.6, 0, 2.6]} />
      {[
        [-22.6, 2.9],
        [-15.9, -0.6],
        [-22.9, -0.4],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.3, z]} scale={[1, 0.75, 1]} castShadow>
          <sphereGeometry args={[0.55, 7, 5]} />
          <meshStandardMaterial color={i % 2 ? '#7ab86a' : '#8fc47a'} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  )
}
