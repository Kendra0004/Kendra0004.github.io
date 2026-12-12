import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { VillageCanvas3D } from './VillageCanvas3D'
import { villageLocations } from '../locations'

/**
 * In jsdom there is no WebGL, so these tests exercise the FALLBACK
 * path — which must preserve the full interaction contract: role="img",
 * every building selectable by keyboard, and the selection reaching the
 * navigation layer (URL sync lives in VillagePage).
 */

function renderCanvas(onSelect = vi.fn()) {
  const utils = render(
    <MemoryRouter initialEntries={['/']}>
      <VillageCanvas3D
        phase="overview"
        selectedId={null}
        hoverId={null}
        onSelect={onSelect}
        onHover={() => {}}
        onArrive={() => {}}
        onReturnEnd={() => {}}
      />
    </MemoryRouter>,
  )
  return { ...utils, onSelect }
}

describe('VillageCanvas3D (WebGL fallback in jsdom)', () => {
  it('exposes the accessible image role with the village description', () => {
    renderCanvas()
    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('aria-label', expect.stringContaining('Hoshimura village'))
  })

  it('renders a keyboard-accessible hotspot for every building', () => {
    renderCanvas()
    for (const location of villageLocations) {
      const button = screen.getByRole('button', {
        name: new RegExp(`Visit ${location.name}`, 'i'),
      })
      expect(button).toHaveAttribute('data-building', location.id)
      expect(button).toHaveAttribute('type', 'button')
    }
  })

  it('selects a building on click', async () => {
    const user = userEvent.setup()
    const { onSelect } = renderCanvas()
    await user.click(screen.getByRole('button', { name: /Visit Village Library/i }))
    expect(onSelect).toHaveBeenCalledWith('library')
  })

  it('selects a building with keyboard activation', async () => {
    const user = userEvent.setup()
    const { onSelect } = renderCanvas()
    const button = screen.getByRole('button', { name: /Visit My Home/i })
    button.focus()
    await user.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('home')
  })

  it('marks the fallback wrapper with the overview debug state', () => {
    renderCanvas()
    const img = screen.getByRole('img')
    expect(img).toHaveAttribute('data-state', 'overview')
  })
})
