import { describe, expect, it } from 'vitest'
import {
  BIRD_CIRCLES,
  BIRD_PERCHES,
  SEASONAL_BIRDS,
  birdCountForSeason,
} from './villagerRoutes'

describe('seasonal bird configuration', () => {
  it('winter keeps exactly the original two circle birds', () => {
    expect(SEASONAL_BIRDS.winter).toEqual(BIRD_CIRCLES)
    expect(birdCountForSeason('winter')).toBe(2)
  })

  it('spring, summer and autumn have more birds than before', () => {
    expect(birdCountForSeason('spring')).toBeGreaterThan(2)
    expect(birdCountForSeason('summer')).toBeGreaterThan(birdCountForSeason('spring'))
    expect(birdCountForSeason('autumn')).toBeGreaterThan(2)
  })

  it('spring has the perches; winter and autumn do not', () => {
    expect(birdCountForSeason('spring')).toBe(6) // 4 flight + 2 perches
    expect(birdCountForSeason('summer')).toBe(8) // 6 flight + 2 perches
    expect(birdCountForSeason('autumn')).toBe(4) // 4 flight, no perches
    expect(birdCountForSeason('winter')).toBe(2)
  })

  it('season lists contain no duplicate bird spots', () => {
    for (const season of ['spring', 'summer', 'autumn'] as const) {
      const spots = new Set(SEASONAL_BIRDS[season].map((b) => `${b.cx},${b.cz}`))
      expect(spots.size).toBe(SEASONAL_BIRDS[season].length)
    }
    expect(new Set(BIRD_PERCHES.map((b) => `${b.cx},${b.cz}`)).size).toBe(BIRD_PERCHES.length)
  })
})
