import { Sparkles } from '@react-three/drei'
import { useSeasonConfig } from './seasonHooks'
import { getReducedMotion } from '../../state/useReducedMotion'

const PARTICLE_COLORS: Record<string, string> = {
  petals: '#f8c6d4',
  leaves: '#e8a04c',
  snow: '#ffffff',
}

/**
 * Seasonal particle system (falling petals / leaves / snow).
 * Replaces the hard-coded cherry-blossom Sparkles in VillageScene.
 */
export function SeasonalParticles() {
  const config = useSeasonConfig()
  const reduced = getReducedMotion()
  if (config.particles === 'none' || reduced) return null
  return (
    <Sparkles
      count={70}
      scale={[90, 26, 70]}
      position={[0, 15, 0]}
      size={3.2}
      speed={0.16}
      color={PARTICLE_COLORS[config.particles]}
      opacity={0.6}
    />
  )
}
