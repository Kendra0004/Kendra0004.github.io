import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SectionPanel } from './SectionPanel'
import { SeasonProvider } from './season/SeasonProvider'
import { portfolio } from '../content'

function renderPanel(locationId: string, onClose = vi.fn()) {
  const view = render(
    <MemoryRouter>
      <SeasonProvider>
        <SectionPanel locationId={locationId} onClose={onClose} />
      </SeasonProvider>
    </MemoryRouter>,
  )
  return { ...view, onClose }
}

describe('SectionPanel', () => {
  it('opens the canonical section content for a location', () => {
    renderPanel('library')
    const dialog = screen.getByRole('dialog', { name: /Village Library — Education/i })
    expect(dialog).toBeInTheDocument()
    // The page component's own heading is the focus target.
    expect(screen.getByRole('heading', { level: 1, name: 'Education' })).toBeInTheDocument()
    // Placeholder records stay flagged, confirmed records show no
    // badge — expected count is derived from content, so the test
    // stays honest as the owner fills in (or leaves) real data.
    const expectedBadges =
      portfolio.education.filter((e) => e.contentStatus === 'placeholder').length +
      portfolio.certifications.filter((c) => c.contentStatus === 'placeholder').length
    expect(screen.queryAllByText('Placeholder')).toHaveLength(expectedBadges)
  })

  it('links to the canonical full page', () => {
    renderPanel('workshop')
    expect(screen.getByRole('link', { name: /Open full page/i })).toHaveAttribute(
      'href',
      '/projects',
    )
  })

  it('closes via the close button and via Escape', async () => {
    const user = userEvent.setup()
    const { onClose } = renderPanel('home')

    await user.click(screen.getByRole('button', { name: 'Close section' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('shows the About content for My Home', () => {
    renderPanel('home')
    expect(screen.getByRole('heading', { level: 1, name: 'About' })).toBeInTheDocument()
  })

  it('shows the career timeline for the Village Hall', () => {
    renderPanel('station')
    expect(screen.getByRole('heading', { level: 1, name: 'Résumé' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Career timeline/i })).toBeInTheDocument()
  })

  it('offers the resume download in the Village Hall header, beside the season control', () => {
    renderPanel('station')
    const dialog = screen.getByRole('dialog', { name: /Village Hall — Career Timeline/i })
    const header = dialog.querySelector('header')
    expect(header).not.toBeNull()
    const links = screen.getAllByTestId('resume-download')
    expect(links).toHaveLength(1)
    const link = links[0]
    expect(header?.contains(link)).toBe(true)
    expect(link).toHaveAttribute('href', '/files/resume.pdf')
    expect(link).toHaveTextContent('Resume')
    expect(link).toBeVisible()
    // Directly beside the season (weather) control.
    const season = within(header as HTMLElement).getByRole('button', { name: /spring|summer|autumn|winter/i })
    expect(link.nextElementSibling?.contains(season)).toBe(true)
  })
})
