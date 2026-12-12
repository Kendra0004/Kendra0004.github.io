import { describe, expect, it } from 'vitest'
import {
  arrive,
  buildingHotspot,
  cancel,
  closeContent,
  createNavigation,
  hotspotForLocation,
  returnEnd,
  selectLocation,
} from './navigation'

describe('navigation state machine', () => {
  it('starts in the overview', () => {
    expect(createNavigation()).toEqual({ phase: 'overview', selected: null })
  })

  it('deep-links straight to content open', () => {
    expect(createNavigation('library')).toEqual({ phase: 'contentOpen', selected: 'library' })
  })

  it('selects a building only when idle — no conflicting flights', () => {
    const overview = createNavigation()
    const flying = selectLocation(overview, 'library')
    expect(flying).toEqual({ phase: 'transitioning', selected: 'library' })

    // Repeated clicks during the flight are ignored.
    const clicked = selectLocation(flying, 'workshop')
    expect(clicked).toBe(flying)
    expect(clicked.selected).toBe('library')
  })

  it('opens content only after the camera arrives', () => {
    const flying = selectLocation(createNavigation(), 'station')
    expect(arrive(flying)).toEqual({ phase: 'contentOpen', selected: 'station' })
    // Arrive without a flight: no-op.
    expect(arrive(createNavigation())).toEqual(createNavigation())
  })

  it('returns through returning → overview', () => {
    const open = { phase: 'contentOpen', selected: 'home' } as const
    expect(closeContent(open)).toEqual({ phase: 'returning', selected: 'home' })
    expect(returnEnd({ phase: 'returning', selected: 'home' })).toEqual({
      phase: 'overview',
      selected: null,
    })
    // Close without content: no-op.
    expect(closeContent(createNavigation())).toEqual(createNavigation())
  })

  it('cancels a flight back to the overview (browser back)', () => {
    const flying = selectLocation(createNavigation(), 'post-office')
    expect(cancel(flying)).toEqual({ phase: 'returning', selected: 'post-office' })
    expect(cancel(createNavigation())).toEqual(createNavigation())
  })
})

describe('building hotspots', () => {
  it('extends the footprint to the roof eaves', () => {
    const hotspot = buildingHotspot({ kind: 'station', tx: 30, ty: 4, tw: 12, th: 5 })
    expect(hotspot).toEqual({ x: 30 * 16 - 16, y: 4 * 16, w: 12 * 16 + 32, h: 5 * 16 })
  })

  it('finds a hotspot for every village location id', () => {
    const world = {
      widthTiles: 72,
      heightTiles: 48,
      widthPx: 1152,
      heightPx: 768,
      terrain: [],
      objects: [],
      buildings: [
        { kind: 'home' as const, tx: 12, ty: 23, tw: 10, th: 5 },
        { kind: 'library' as const, tx: 8, ty: 9, tw: 10, th: 6 },
      ],
    }
    expect(hotspotForLocation('home', world)).toBeDefined()
    expect(hotspotForLocation('library', world)).toBeDefined()
    expect(hotspotForLocation('nope', world)).toBeUndefined()
  })
})
