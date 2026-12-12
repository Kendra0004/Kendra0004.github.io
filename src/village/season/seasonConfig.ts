import type { Season } from './seasonTypes'

/**
 * Centralized seasonal configuration.
 *
 * Each season defines the sky gradient, lighting, terrain colours,
 * vegetation colours, particle behaviour and snow flag. Environment
 * components read the blended config (see useSeasonConfig) so all
 * parts of the village change together.
 */

export type ParticleKind = 'none' | 'petals' | 'leaves' | 'snow'

export interface SeasonConfig {
  /** Sky dome gradient (three.js Color strings). */
  skyTop: string
  skyMid: string
  skyHorizon: string
  /** Key sun. */
  sunColor: string
  sunIntensity: number
  /** Hemisphere + ambient. */
  hemiColor: string
  hemiIntensity: number
  ambientIntensity: number
  /** Terrain colours. */
  grass: string
  path: string
  water: string
  bridge: string
  /** Round-tree canopy tones (alternate). */
  treeCanopy: [string, string]
  /** Pine canopy tone. */
  pineCanopy: string
  /** Flower dot tones. */
  flowerA: string
  flowerB: string
  /** Distant tree-line (Horizon forest) tone. */
  forest: string
  /** Mountain silhouette layers beyond the meadow (near → far). */
  ridgeNear: string
  ridgeMid: string
  ridgeFar: string
  /** Winter snow flag. */
  snow: boolean
  /** Round-tree canopy scale — shrinks toward bare branches in winter. */
  canopyScale: number
  /** Particle system kind. */
  particles: ParticleKind
  /** Transition duration in ms (1–2 s target). */
  transitionMs: number
}

export const SPRING_CONFIG: SeasonConfig = {
  skyTop: '#f0b7c7',
  skyMid: '#f8d5cd',
  skyHorizon: '#ffeeda',
  sunColor: '#ffd9b0',
  sunIntensity: 1.9,
  hemiColor: '#ffe3ec',
  hemiIntensity: 0.75,
  ambientIntensity: 0.3,
  grass: '#8fc47a',
  path: '#d8b98b',
  water: '#7db4c7',
  bridge: '#b98d5f',
  treeCanopy: ['#6fae5f', '#7dbd6a'],
  pineCanopy: '#5f9e56',
  flowerA: '#f2a9c1',
  flowerB: '#f6e27a',
  forest: '#7aa86f',
  ridgeNear: '#a9a4cd',
  ridgeMid: '#d9b6c9',
  ridgeFar: '#ecd3de',
  canopyScale: 1,
  snow: false,
  particles: 'petals',
  transitionMs: 1200,
}

export const SUMMER_CONFIG: SeasonConfig = {
  skyTop: '#cfe8f2',
  skyMid: '#e8f4f8',
  skyHorizon: '#f4fafc',
  sunColor: '#fff1d6',
  sunIntensity: 2.2,
  hemiColor: '#e6f4ff',
  hemiIntensity: 0.8,
  ambientIntensity: 0.35,
  grass: '#7cc96a',
  path: '#d8b98b',
  water: '#6fb3d4',
  bridge: '#b98d5f',
  treeCanopy: ['#4e9e4e', '#63b368'],
  pineCanopy: '#4a9a4a',
  flowerA: '#f2a9c1',
  flowerB: '#f6e27a',
  forest: '#5f9e56',
  ridgeNear: '#8fa9c9',
  ridgeMid: '#aec6da',
  ridgeFar: '#cfe0ec',
  canopyScale: 1,
  snow: false,
  particles: 'none',
  transitionMs: 1200,
}

export const AUTUMN_CONFIG: SeasonConfig = {
  skyTop: '#f2c9a0',
  skyMid: '#f7d9b8',
  skyHorizon: '#fdf0da',
  sunColor: '#ffe0b0',
  sunIntensity: 1.9,
  hemiColor: '#ffe8d2',
  hemiIntensity: 0.7,
  ambientIntensity: 0.3,
  grass: '#d9a45b',
  path: '#c98f4e',
  water: '#7d9db8',
  bridge: '#b98d5f',
  treeCanopy: ['#c96f4a', '#d9a13b'],
  pineCanopy: '#a85f34',
  flowerA: '#d96a4a',
  flowerB: '#e8b93c',
  forest: '#a88a4e',
  ridgeNear: '#ab8fa6',
  ridgeMid: '#cba693',
  ridgeFar: '#e6cbb8',
  canopyScale: 1,
  snow: false,
  particles: 'leaves',
  transitionMs: 1200,
}

export const WINTER_CONFIG: SeasonConfig = {
  skyTop: '#b8cfe0',
  skyMid: '#d3e2ee',
  skyHorizon: '#eaf2f8',
  sunColor: '#ffffff',
  sunIntensity: 1.4,
  hemiColor: '#d7e6f2',
  hemiIntensity: 0.7,
  ambientIntensity: 0.25,
  grass: '#d7dee8',
  path: '#cfd6de',
  water: '#9fb8cc',
  bridge: '#b98d5f',
  treeCanopy: ['#b8c2cc', '#c9d4de'],
  pineCanopy: '#b9c6d4',
  flowerA: '#f2a9c1',
  flowerB: '#f6e27a',
  forest: '#b7c6bd',
  ridgeNear: '#9fb2cc',
  ridgeMid: '#c2cee0',
  ridgeFar: '#e3ebf4',
  canopyScale: 0.35,
  snow: true,
  particles: 'snow',
  transitionMs: 1200,
}

function hexLerp(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16))
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16))
  return `#${pa
    .map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0'))
    .join('')}`
}

/** Linearly blend two season configs (t in [0, 1]) for transitions. */
export function blendConfig(from: SeasonConfig, to: SeasonConfig, t: number): SeasonConfig {
  return {
    ...to,
    skyTop: hexLerp(from.skyTop, to.skyTop, t),
    skyMid: hexLerp(from.skyMid, to.skyMid, t),
    skyHorizon: hexLerp(from.skyHorizon, to.skyHorizon, t),
    sunColor: hexLerp(from.sunColor, to.sunColor, t),
    sunIntensity: from.sunIntensity + (to.sunIntensity - from.sunIntensity) * t,
    hemiColor: hexLerp(from.hemiColor, to.hemiColor, t),
    hemiIntensity: from.hemiIntensity + (to.hemiIntensity - from.hemiIntensity) * t,
    ambientIntensity: from.ambientIntensity + (to.ambientIntensity - from.ambientIntensity) * t,
    grass: hexLerp(from.grass, to.grass, t),
    path: hexLerp(from.path, to.path, t),
    water: hexLerp(from.water, to.water, t),
    bridge: hexLerp(from.bridge, to.bridge, t),
    treeCanopy: [
      hexLerp(from.treeCanopy[0], to.treeCanopy[0], t),
      hexLerp(from.treeCanopy[1], to.treeCanopy[1], t),
    ],
    pineCanopy: hexLerp(from.pineCanopy, to.pineCanopy, t),
    flowerA: hexLerp(from.flowerA, to.flowerA, t),
    flowerB: hexLerp(from.flowerB, to.flowerB, t),
    forest: hexLerp(from.forest, to.forest, t),
    ridgeNear: hexLerp(from.ridgeNear, to.ridgeNear, t),
    ridgeMid: hexLerp(from.ridgeMid, to.ridgeMid, t),
    ridgeFar: hexLerp(from.ridgeFar, to.ridgeFar, t),
    canopyScale: from.canopyScale + (to.canopyScale - from.canopyScale) * t,
  }
}

export const SEASON_CONFIG: Record<Season, SeasonConfig> = {
  spring: SPRING_CONFIG,
  summer: SUMMER_CONFIG,
  autumn: AUTUMN_CONFIG,
  winter: WINTER_CONFIG,
}
