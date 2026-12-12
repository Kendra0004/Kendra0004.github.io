import { Component, Suspense, useMemo, type ComponentType, type ReactNode } from 'react'
import { useGLTF } from '@react-three/drei'

/**
 * Shared loader for the Blender-authored village buildings.
 *
 * Each building GLB is authored in building-local coordinates (origin at
 * the footprint centre, front at +Z), so it drops in at the same anchor
 * the procedural prototype used. The model is cloned so the cached GLTF
 * scene is never mutated, and every mesh is opted into the village's
 * shadow pass (Blender does not export shadow flags).
 *
 * Safety net: if the GLB fails to fetch or parse, the error boundary
 * renders the procedural building instead.
 */

interface GLBBuildingProps {
  url: string
  position: [number, number, number]
  fallback: ComponentType
}

interface BoundaryProps {
  children: ReactNode
  fallback: ComponentType
}

class GLBBuildingBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.warn('[GLBBuilding] GLB unavailable — falling back to procedural building', error)
  }

  render() {
    if (this.state.failed) {
      const Fallback = this.props.fallback
      return <Fallback />
    }
    return this.props.children
  }
}

function GLBBuildModel({
  url,
  position,
}: {
  url: string
  position: [number, number, number]
}) {
  const { scene } = useGLTF(url)

  // Clone so the cached scene is never mutated, and opt every mesh into
  // the village's shadow pass (Blender does not export shadow flags).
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

  return <primitive object={model} position={position} />
}

export function GLBBuilding({ url, position, fallback }: GLBBuildingProps) {
  return (
    <GLBBuildingBoundary fallback={fallback}>
      <Suspense fallback={null}>
        <GLBBuildModel url={url} position={position} />
      </Suspense>
    </GLBBuildingBoundary>
  )
}
