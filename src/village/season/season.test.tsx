import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SeasonProvider } from './SeasonProvider'
import { useSeason, useSeasonConfig } from './seasonHooks'
import {
  SEASON_CONFIG,
  SPRING_CONFIG,
  SUMMER_CONFIG,
  AUTUMN_CONFIG,
  WINTER_CONFIG,
} from './seasonConfig'
import { DEFAULT_SEASON, SEASONS, SEASON_STORAGE_KEY } from './seasonTypes'
import { ROOF_NAME_RE } from './roofSnow'
import { settingsStore } from '../../state/settings'

/** Probe that exposes the shared season state to the tests. */
function Probe() {
  const { target, transition, setSeason } = useSeason()
  const config = useSeasonConfig()
  return (
    <div>
      <span data-testid="target">{target}</span>
      <span data-testid="transition">{transition ? `${transition.from}->${transition.to}` : 'none'}</span>
      <span data-testid="grass">{config.grass}</span>
      <span data-testid="skyTop">{config.skyTop}</span>
      <span data-testid="snow">{String(config.snow)}</span>
      <span data-testid="particles">{config.particles}</span>
      {SEASONS.map((id) => (
        <button key={id} type="button" onClick={() => setSeason(id)}>
          set-{id}
        </button>
      ))}
    </div>
  )
}

function renderSeason() {
  return render(
    <SeasonProvider>
      <Probe />
    </SeasonProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  settingsStore.set({ reducedMotionOverride: 'auto' })
})

afterEach(() => {
  settingsStore.set({ reducedMotionOverride: 'auto' })
})

describe('season configurations', () => {
  it('defines four distinct season configurations', () => {
    expect(SEASONS).toEqual(['spring', 'summer', 'autumn', 'winter'])
    const skies = SEASONS.map((s) => SEASON_CONFIG[s].skyTop)
    expect(new Set(skies).size).toBe(4)
    const grasses = SEASONS.map((s) => SEASON_CONFIG[s].grass)
    expect(new Set(grasses).size).toBe(4)
  })

  it('wires the expected atmosphere per season', () => {
    expect(SPRING_CONFIG.particles).toBe('petals')
    expect(SUMMER_CONFIG.particles).toBe('none')
    expect(AUTUMN_CONFIG.particles).toBe('leaves')
    expect(WINTER_CONFIG.particles).toBe('snow')
    expect(WINTER_CONFIG.snow).toBe(true)
    expect(SPRING_CONFIG.snow).toBe(false)
    expect(SUMMER_CONFIG.snow).toBe(false)
    expect(AUTUMN_CONFIG.snow).toBe(false)
  })

  it('keeps every transition inside the 1–2 s target', () => {
    for (const id of SEASONS) {
      expect(SEASON_CONFIG[id].transitionMs).toBeGreaterThanOrEqual(1000)
      expect(SEASON_CONFIG[id].transitionMs).toBeLessThanOrEqual(2000)
    }
  })
})

describe('season state', () => {
  it('defaults to Spring', () => {
    renderSeason()
    expect(screen.getByTestId('target')).toHaveTextContent(DEFAULT_SEASON)
    expect(screen.getByTestId('target')).toHaveTextContent('spring')
    expect(localStorage.getItem(SEASON_STORAGE_KEY)).toBe('spring')
  })

  it('switches between all four seasons', async () => {
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    renderSeason()
    for (const id of SEASONS) {
      await user.click(screen.getByRole('button', { name: `set-${id}` }))
      expect(screen.getByTestId('target')).toHaveTextContent(id)
    }
  })

  it('propagates the selected season to the environment config', async () => {
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    renderSeason()
    expect(screen.getByTestId('grass')).toHaveTextContent(SPRING_CONFIG.grass)
    await user.click(screen.getByRole('button', { name: 'set-winter' }))
    expect(screen.getByTestId('grass')).toHaveTextContent(WINTER_CONFIG.grass)
    expect(screen.getByTestId('skyTop')).toHaveTextContent(WINTER_CONFIG.skyTop)
    expect(screen.getByTestId('snow')).toHaveTextContent('true')
    expect(screen.getByTestId('particles')).toHaveTextContent('snow')
    await user.click(screen.getByRole('button', { name: 'set-autumn' }))
    expect(screen.getByTestId('snow')).toHaveTextContent('false')
    expect(screen.getByTestId('particles')).toHaveTextContent('leaves')
  })

  it('runs a gradual transition when motion is allowed', async () => {
    const user = userEvent.setup()
    renderSeason()
    await user.click(screen.getByRole('button', { name: 'set-summer' }))
    expect(screen.getByTestId('transition')).toHaveTextContent('spring->summer')
    await waitFor(() => expect(screen.getByTestId('target')).toHaveTextContent('summer'), {
      timeout: 2500,
    })
    expect(screen.getByTestId('transition')).toHaveTextContent('none')
  }, 4000)

  it('switches instantly under reduced motion', async () => {
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    renderSeason()
    await user.click(screen.getByRole('button', { name: 'set-winter' }))
    expect(screen.getByTestId('target')).toHaveTextContent('winter')
    expect(screen.getByTestId('transition')).toHaveTextContent('none')
  })

  it('persists the selected season across remounts', async () => {
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    const { unmount } = renderSeason()
    await user.click(screen.getByRole('button', { name: 'set-autumn' }))
    expect(localStorage.getItem(SEASON_STORAGE_KEY)).toBe('autumn')
    unmount()
    renderSeason()
    expect(screen.getByTestId('target')).toHaveTextContent('autumn')
  })

  it('survives repeated season switching without errors', async () => {
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    renderSeason()
    const order: Array<typeof SEASONS[number]> = [
      'summer', 'winter', 'spring', 'autumn', 'winter', 'summer', 'spring', 'winter',
    ]
    for (const id of order) {
      await user.click(screen.getByRole('button', { name: `set-${id}` }))
    }
    expect(screen.getByTestId('target')).toHaveTextContent('winter')
    expect(screen.getByTestId('snow')).toHaveTextContent('true')
  })
})

describe('winter snow coverage', () => {
  it('matches the roof meshes of all six Blender buildings', () => {
    const roofMeshes = [
      'MyHome_roof',
      'MyHome_roofEdge',
      'VillageLibrary_roof',
      'VillageLibrary_roofEdge',
      'TechnologyCenter_roof',
      'TechnologyCenter_roofEdge',
      'InventorsWorkshop_shingle',
      'InventorsWorkshop_roofEdge',
      'VillageHall_roof',
      'VillageHall_roofEdge',
      'PostOffice_postRoof',
      'PostOffice_roofEdge',
    ]
    for (const name of roofMeshes) {
      expect(ROOF_NAME_RE.test(name), `${name} should receive snow`).toBe(true)
    }
  })

  it('ignores non-roof meshes so snow only lands on roofs', () => {
    expect(ROOF_NAME_RE.test('VillageLibrary_door')).toBe(false)
    expect(ROOF_NAME_RE.test('MyHome_glass')).toBe(false)
    expect(ROOF_NAME_RE.test('PostOffice_postRed')).toBe(false)
    expect(ROOF_NAME_RE.test('TechnologyCenter_screen')).toBe(false)
  })

  it('enables snow only for winter', () => {
    expect(WINTER_CONFIG.snow).toBe(true)
    for (const id of ['spring', 'summer', 'autumn'] as const) {
      expect(SEASON_CONFIG[id].snow).toBe(false)
    }
  })
})
