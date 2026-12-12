import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ResumePage } from './ResumePage'
import { RESUME_PDF_URL, RESUME_PDF_FILENAME } from '../components/ResumeDownload'

/**
 * Phase 3.6 résumé contracts:
 *  - the résumé button is always present (even though the PDF is not
 *    shipped yet) — in the direct route body and in the Village Hall
 *    panel header beside the season control,
 *  - it points at exactly `/files/resume.pdf` and downloads it under
 *    a filename derived from profile.fullName (dropping the PDF in
 *    public/files/ is enough),
 *  - the existing timeline content is untouched and the button sits
 *    above it.
 */

function renderPage() {
  return render(
    <MemoryRouter>
      <ResumePage />
    </MemoryRouter>,
  )
}

describe('ResumePage', () => {
  it('always renders the blue Resume button', () => {
    renderPage()
    const link = screen.getByTestId('resume-download')
    expect(link).toBeVisible()
    expect(link).toHaveTextContent('Resume')
    expect(link).toHaveClass('btn-pixel', 'btn-pixel--primary')
    expect(link).toHaveAccessibleName(/Download Resume/)
  })

  it('points at the canonical PDF location with a stable download name', () => {
    renderPage()
    const link = screen.getByTestId('resume-download')
    expect(link).toHaveAttribute('href', RESUME_PDF_URL)
    expect(link).toHaveAttribute('download', RESUME_PDF_FILENAME)
    expect(RESUME_PDF_URL).toBe('/files/resume.pdf')
  })

  it('shows the button even while the PDF is absent — no fake state', () => {
    renderPage()
    expect(screen.getByTestId('resume-download')).toBeInTheDocument()
    // No "not supplied yet" placeholder anymore, no fabricated success.
    expect(screen.queryByText(/has not been supplied/i)).toBeNull()
  })

  it('sits above the untouched career timeline', () => {
    renderPage()
    const link = screen.getByTestId('resume-download')
    const timeline = screen.getByRole('heading', { name: /Career timeline/i })
    expect(
      link.compareDocumentPosition(timeline) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    // Summary section still present as well.
    expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument()
  })
})
