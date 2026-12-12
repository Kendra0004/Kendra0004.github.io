import { createContext, useContext } from 'react'
import { DEFAULT_SEASON, type Season } from './seasonTypes'
import { SEASON_CONFIG, blendConfig, resolveConfig, type SeasonConfig } from './seasonConfig'

/**
 * Shared season state (context + hooks). Kept free of components so
 * fast refresh stays happy; the provider lives in SeasonProvider.tsx.
 */

export interface SeasonTransition {
  from: Season
  to: Season
  t: number
}

export interface SeasonContextValue {
  target: Season
  transition: SeasonTransition | null
  setSeason: (season: Season) => void
}

export const SeasonContext = createContext<SeasonContextValue | null>(null)

/**
 * The config every environment component reads. Outside a provider it
 * falls back to the default season instead of throwing, so isolated
 * component renders keep working.
 */
export function useSeasonConfig(night = false): SeasonConfig {
  const ctx = useContext(SeasonContext)
  if (!ctx) return resolveConfig(SEASON_CONFIG[DEFAULT_SEASON], DEFAULT_SEASON, night)
  const { target, transition } = ctx
  const config = !transition
    ? SEASON_CONFIG[target]
    : blendConfig(SEASON_CONFIG[transition.from], SEASON_CONFIG[transition.to], transition.t)
  return resolveConfig(config, target, night)
}

export function useSeason(): SeasonContextValue {
  const ctx = useContext(SeasonContext)
  if (!ctx) throw new Error('useSeason must be used within SeasonProvider')
  return ctx
}
