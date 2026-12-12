import { Component, Suspense, useMemo, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'
import { HousePrototype } from './HousePrototype'
import { CherryBlossomTree } from './BuildingDetails'
import { CHERRY_POSITION } from './homeSpec'
import myHomeUrl from '../assets/my_home.glb?url'

/**
 * My Home — the Blender-authored house (Phase 3.4A).
 *
 * The GLB contains the house, garden fence, lantern, stepping stones,
 * flower bed, shrubs and the dirt path, modelled in
 * `assets/blender/buildings/build_my_home.py`. It is authored in
 * house-local coordinates, so it drops in at the same transform the
 * procedural house used: (-19, 0, 0.6).
 *
 * The cherry tree stays procedural: it is the only animated element of
 * the building (sway + falling petals), which a static GLB cannot carry.
 *
 * Safety net: if the asset fails to fetch or parse, the error boundary
 * renders the Phase 3.2 procedural house instead, so the village is never
 * left with an empty plot.
 */

class MyHomeBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[MyHome] GLB unavailable — falling back to procedural house', error)
  }

  render() {
    return this.state.failed ? <HousePrototype /> : this.props.children
  }
}

function MyHomeModel() {
  const { scene } = useGLTF(myHomeUrl)

  // Clone so the cached scene is never mutated, and opt every mesh into the
  // village's shadow pass (Blender does not export shadow flags).
  const model = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((obj) => {
      if ((obj as { isMesh?: boolean }).isMesh) {
        obj.castShadow = true
        obj.receiveShadow = true
      }
    })
    return clone
  }, [scene])

  return <primitive object={model} position={[-19, 0, 0.6]} />
}

export function MyHome() {
  return (
    <MyHomeBoundary>
      <Suspense fallback={null}>
        <MyHomeModel />
      </Suspense>
      {/* Cherry tree stands clear of the house (Phase 4): trunk ~5.4
          units east of the wall, canopy edge ~1.9 units away — a
          visible gap from every orbit angle, no roof intersection. */}
      <CherryBlossomTree
        position={[CHERRY_POSITION[0], CHERRY_POSITION[1], CHERRY_POSITION[2]]}
      />
    </MyHomeBoundary>
  )
}
