import { describe, expect, it } from 'vitest'
import { SEASON_CONFIG, resolveConfig } from './seasonConfig'
import type { Season } from './seasonTypes'

describe('resolveConfig (festival night)', () => {
  it('returns the config unchanged when night is false', () => {
    const config = SEASON_CONFIG.winter
    expect(resolveConfig(config, 'winter', false)).toBe(config)
  })

  it('darkens sky, sun and the unlit horizon layers when night is on', () => {
    const config = SEASON_CONFIG.winter
    const night = resolveConfig(config, 'winter', true)
    expect(night.skyTop).not.toBe(config.skyTop)
    expect(night.skyMid).not.toBe(config.skyMid)
    expect(night.sunColor).not.toBe(config.sunColor)
    expect(night.sunIntensity).toBeLessThan(config.sunIntensity)
    expect(night.forest).not.toBe(config.forest)
    expect(night.ridgeNear).not.toBe(config.ridgeNear)
    expect(night.ridgeFar).not.toBe(config.ridgeFar)
    // Lit scene colours pass through untouched.
    expect(night.grass).toBe(config.grass)
    expect(night.path).toBe(config.path)
    expect(night.snow).toBe(config.snow)
  })

  it('works for every season', () => {
    const seasons = Object.keys(SEASON_CONFIG) as Season[]
    for (const season of seasons) {
      const config = SEASON_CONFIG[season]
      const night = resolveConfig(config, season, true)
      expect(night.skyTop).not.toBe(config.skyTop)
      expect(night.forest).not.toBe(config.forest)
      expect(night.sunIntensity).toBeLessThan(config.sunIntensity)
    }
  })
})
