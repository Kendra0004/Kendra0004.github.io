/**
 * Season types and metadata for the seasonal environment system.
 */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter']

export interface SeasonMeta {
  id: Season
  label: string
  blurb: string
}

export const SEASON_META: Record<Season, SeasonMeta> = {
  spring: { id: 'spring', label: 'Spring', blurb: 'Pink afternoon, cherry blossoms.' },
  summer: { id: 'summer', label: 'Summer', blurb: 'Lush green, bright sun.' },
  autumn: { id: 'autumn', label: 'Autumn', blurb: 'Warm foliage, falling leaves.' },
  winter: { id: 'winter', label: 'Winter', blurb: 'Snow, bare trees, cool light.' },
}

export const DEFAULT_SEASON: Season = 'spring'
export const SEASON_STORAGE_KEY = 'hoshimura-season'
