import type { RefObject } from 'react'
import { useMemo } from 'react'
import { SeasonalParticles } from '../season/SeasonalParticles'
import { WinterSnow } from '../season/WinterSnow'
import { WinterVegetation } from '../season/WinterVegetation'
import { SkyDome } from './VillageEnvironment'
import { VillageLighting } from './VillageLighting'
import { VillageCamera } from './VillageCamera'
import { Horizon } from './Horizon'
import { Terrain, Grass } from '../terrain/Terrain'
import { Scenery } from './Scenery'
import { MyHome } from '../buildings/MyHome'
import { MassingBuildings } from '../buildings/MassingBuildings'
import { VillageLibrary } from '../buildings/VillageLibrary'
import { TechnologyCenter } from '../buildings/TechnologyCenter'
import { InventorsWorkshop } from '../buildings/InventorsWorkshop'
import { VillageHall } from '../buildings/VillageHall'
import { PostOffice } from '../buildings/PostOffice'
import { HotspotProjector } from '../interaction/HotspotProjector'
import { Villagers } from './Villagers'
import { Animals } from './Animals'
import { RiverBoat } from './RiverBoat'
import { isSmallScreen, selectWalkerRoutes } from './villagerRoutes'
import { VillageGames } from '../games/VillageGames'
import { useReducedMotion } from '../../state/useReducedMotion'

/**
 * Scene assembly for the Phase 3.2 prototype: environment → terrain →
 * buildings → interaction → camera rig. Everything is original,
 * procedurally-built geometry — no external assets.
 */

export interface VillageSceneProps {
  phase: string
  selectedId: string | null
  onSelect: (id: string) => void
  onArrive: () => void
  onReturnEnd: () => void
  canvasRef: RefObject<HTMLCanvasElement | null>
  btnRefs: RefObject<Map<string, HTMLButtonElement>>
  /** Mini games: festival toggle. */
  festivalOn: boolean
}

export function VillageScene(props: VillageSceneProps) {
  /* Five strolling villagers on desktop, three on small screens —
     chosen once per mount (route changes remount the scene). */
  const walkerRoutes = useMemo(() => selectWalkerRoutes(isSmallScreen()), [])
  /* Festival night (festival on, not reduced motion). */
  const reduced = useReducedMotion()
  const night = props.festivalOn && !reduced

  return (
    <>
      <VillageCamera
        phase={props.phase}
        selectedId={props.selectedId}
        onArrive={props.onArrive}
        onReturnEnd={props.onReturnEnd}
        canvasRef={props.canvasRef}
      />
      <VillageLighting night={night} />
      <SkyDome night={night} />
      <Horizon night={night} />
      {/* Seasonal particles (petals / leaves / snow) — skipped under
          reduced motion. */}
      <SeasonalParticles />
      <WinterSnow />
      <WinterVegetation />
      <Terrain />
      <Grass />
      <Scenery />
      {/* Six destinations: My Home (Blender GLB, procedural fallback) +
          the five Phase 3.4 prototypes; MassingBuildings now only fills
          in the decorative cottages. */}
      <MassingBuildings />
      <MyHome />
      <VillageLibrary />
      <TechnologyCenter />
      <InventorsWorkshop />
      <VillageHall />
      <PostOffice />
      {/* Phase 4 life: walking villagers on the paths, small animals
          on the grass, and the boat drifting the river.
          During the festival night the boat and the people stand
          still (like the birds). */}
      {!night && (
        <>
          <Villagers routes={walkerRoutes} />
          <RiverBoat />
        </>
      )}
      <Animals night={night} />
      {/* Mini games: the tap router for the lantern festival. */}
      <VillageGames festivalOn={props.festivalOn} />
      <HotspotProjector btnRefs={props.btnRefs} />
    </>
  )
}
