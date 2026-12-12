import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SeasonSelector } from './SeasonSelector'
import { SeasonProvider } from '../season/SeasonProvider'
import { SEASON_META, SEASONS, SEASON_STORAGE_KEY } from '../season/seasonTypes'
import { settingsStore } from '../../state/settings'

function renderSelector() {
  return render(
    <SeasonProvider>
      <SeasonSelector />
    </SeasonProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  // Instant switches keep these UI tests deterministic.
  settingsStore.set({ reducedMotionOverride: 'on' })
})

afterEach(() => {
  settingsStore.set({ reducedMotionOverride: 'auto' })
})

describe('SeasonSelector', () => {
  it('shows the current season on the button', () => {
    renderSelector()
    const button = screen.getByRole('button', { name: /spring/i })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens a menu with four selectable seasons and highlights the active one', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))

    const menu = screen.getByRole('menu', { name: /season/i })
    expect(menu).toBeInTheDocument()
    const options = screen.getAllByRole('menuitemradio')
    expect(options).toHaveLength(4)
    for (const [i, id] of SEASONS.entries()) {
      expect(options[i]).toHaveTextContent(SEASON_META[id].label)
      expect(options[i]).toHaveAttribute('aria-checked', String(id === 'spring'))
    }
  })

  it('selects a season, closes the menu and persists the choice', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /winter/i }))

    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: /winter/i })).toBeInTheDocument()
    expect(localStorage.getItem(SEASON_STORAGE_KEY)).toBe('winter')
  })

  it('highlights the active season when reopened', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /autumn/i }))
    await user.click(screen.getByRole('button', { name: /autumn/i }))
    const checked = screen.getByRole('menuitemradio', { checked: true })
    expect(checked).toHaveTextContent('Autumn')
  })

  it('closes on Escape without changing the season', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: /spring/i })).toBeInTheDocument()
  })

  it('moves the keyboard highlight with arrow keys (roving tabindex)', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    const options = screen.getAllByRole('menuitemradio')
    expect(options[0]).toHaveAttribute('tabindex', '0')

    await user.keyboard('{ArrowDown}')
    expect(options[1]).toHaveAttribute('tabindex', '0')
    expect(options[0]).toHaveAttribute('tabindex', '-1')

    await user.keyboard('{ArrowUp}{ArrowUp}') // wrap: 1 -> 0 -> 3
    expect(options[3]).toHaveAttribute('tabindex', '0')
  })

  it('commits the highlighted option with Enter', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    await user.keyboard('{ArrowDown}')
    await user.keyboard('{Enter}')
    expect(screen.queryByRole('menu')).toBeNull()
    expect(screen.getByRole('button', { name: /summer/i })).toBeInTheDocument()
  })

  it('closes when clicking outside', async () => {
    const user = userEvent.setup()
    renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    await user.click(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('keeps the selected season across selector remounts (panel open/close)', async () => {
    const user = userEvent.setup()
    const { unmount } = renderSelector()
    await user.click(screen.getByRole('button', { name: /spring/i }))
    await user.click(screen.getByRole('menuitemradio', { name: /winter/i }))
    unmount()
    renderSelector()
    expect(screen.getByRole('button', { name: /winter/i })).toBeInTheDocument()
  })
})
