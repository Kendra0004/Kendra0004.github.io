import { useSeasonConfig } from '../season/seasonHooks'

/**
 * Warm afternoon lighting for the isometric village:
 * a low warm key sun with soft shadows, a cool sky/ground fill and a
 * gentle ambient base — tuned so the palette stays stylised, not
 * photoreal. Shadow bounds cover the whole map (±55 × ±40 units).
 */
export function VillageLighting({ night }: { night: boolean }) {
  const config = useSeasonConfig(night)
  return (
    <group>
      {/* Sky/ground colour bounce */}
      <hemisphereLight args={[config.hemiColor, '#7fae6f', config.hemiIntensity]} />
      {/* Ambient base — keeps shadowed faces readable */}
      <ambientLight intensity={config.ambientIntensity} color="#e8d9f5" />
      {/* Warm key sun from the south-west, matching the sky's sun glow */}
      <directionalLight
        castShadow
        position={[-42, 50, 34]}
        intensity={config.sunIntensity}
        color={config.sunColor}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-58}
        shadow-camera-right={58}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-camera-near={1}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      {/* Faint cool rim from the north-east so silhouettes separate */}
      <directionalLight position={[36, 24, -40]} intensity={0.35} color="#b9c6ff" />
    </group>
  )
}
