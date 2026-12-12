import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { VillagePage } from './VillagePage'
import { villageLocations } from './locations'
import { routes } from '../lib/routes'
import { settingsStore } from '../state/settings'

function Probe() {
  const { search } = useLocation()
  return <div data-testid="probe">{search}</div>
}

function renderVillage() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <VillagePage />
      <Probe />
    </MemoryRouter>,
  )
}

describe('VillagePage', () => {
  it('renders the canvas without the removed Portfolio button', () => {
    renderVillage()
    expect(screen.getByRole('img')).toBeInTheDocument()
    // Phase 3.3: the top-bar Portfolio button is gone — routes stay
    // reachable through the Places menu and SectionPanel.
    expect(screen.queryByTestId('mode-switch-portfolio')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Portfolio' })).toBeNull()
    // The route stays reachable through the sr-only location menu.
    expect(
      document.querySelector('nav[aria-label="Village locations (text alternative)"] a[href="/about"]'),
    ).not.toBeNull()
  })

  it('opens the places menu and links every building to its route', async () => {
    const user = userEvent.setup()
    renderVillage()

    await user.click(screen.getByRole('button', { name: /places/i }))
    const dialog = screen.getByRole('dialog', { name: /village locations/i })

    for (const location of villageLocations) {
      const link = screen.getByRole('link', { name: new RegExp(location.name, 'i') })
      expect(link).toHaveAttribute('href', location.route)
      expect(dialog).toContainElement(link)
    }
  })

  it('provides a text alternative for every portfolio route', () => {
    renderVillage()
    const nav = screen.getByRole('navigation', { name: /text alternative/i })
    for (const route of routes.filter((r) => r.path !== '/')) {
      expect(nav).toContainElement(screen.getByRole('link', { name: route.title }))
    }
  })

  it('renders a keyboard-accessible hotspot for every building', () => {
    renderVillage()
    for (const location of villageLocations) {
      const button = screen.getByRole('button', {
        name: new RegExp(`Visit ${location.name}`, 'i'),
      })
      expect(button).toHaveAttribute('data-building', location.id)
      expect(button).toHaveAttribute('type', 'button')
    }
  })

  it('mirrors a building selection into the URL', async () => {
    const user = userEvent.setup()
    renderVillage()
    expect(screen.getByTestId('probe')).toHaveTextContent('')

    await user.click(screen.getByRole('button', { name: /Visit Village Library/i }))
    expect(screen.getByTestId('probe')).toHaveTextContent('?section=library')
  })

  it('ignores repeated selections while a camera flight is running', async () => {
    const user = userEvent.setup()
    renderVillage()

    await user.click(screen.getByRole('button', { name: /Visit Village Library/i }))
    await user.click(screen.getByRole('button', { name: /Inventor's Workshop/i }))
    // First selection wins: no conflicting flight, URL unchanged.
    expect(screen.getByTestId('probe')).toHaveTextContent('?section=library')
  })

  it('keeps the selected season while a building panel opens and closes', async () => {
    localStorage.clear()
    settingsStore.set({ reducedMotionOverride: 'on' })
    const user = userEvent.setup()
    renderVillage()

    // Pick Winter in the seasons menu.
    await user.click(screen.getByRole('button', { name: /^spring$/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /winter/i }))
    expect(screen.getByRole('button', { name: /winter/i })).toBeInTheDocument()

    // Open a building panel (WebGL-less fallback arrives after ~350 ms).
    await user.click(screen.getByRole('button', { name: /Visit Village Library/i }))
    const panel = await screen.findByRole('dialog', { name: /Village Library/i }, { timeout: 3000 })
    expect(panel).toBeInTheDocument()

    // Close it — the season must survive.
    await user.click(screen.getByRole('button', { name: /close section/i }))
    expect(screen.queryByRole('dialog', { name: /Village Library/i })).toBeNull()
    expect(screen.getByRole('button', { name: /winter/i })).toBeInTheDocument()
    expect(localStorage.getItem('hoshimura-season')).toBe('winter')
    settingsStore.set({ reducedMotionOverride: 'auto' })
  })

  it('game controls are hidden without WebGL (no festival button)', () => {
    renderVillage()

    // jsdom has no canvas, so the festival toggle stays home…
    expect(screen.queryByTestId('festival-toggle')).toBeNull()
  })
})
