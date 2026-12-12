import { Download } from 'lucide-react'
import { portfolio } from '../../content'

/**
 * Shared résumé download button — always visible, always pointing at
 * the one canonical location: `/files/resume.pdf` (i.e.
 * `public/files/resume.pdf` in the repo).
 *
 * The PDF itself is NOT shipped with the code. Drop the file at
 * `public/files/resume.pdf` and the download works with zero code
 * changes (see `public/files/README.md`). The button never hides,
 * never fakes a success message, and never renders a placeholder file.
 *
 * The download filename is derived from `profile.fullName` in
 * `src/content/profile.ts` — renaming yourself updates the filename
 * without touching this component.
 */
export const RESUME_PDF_URL = '/files/resume.pdf'
export const RESUME_PDF_FILENAME = `${portfolio.profile.fullName.replace(/[^\w]+/g, '_')}_Resume.pdf`

export function ResumeDownload() {
  return (
    <a
      href={RESUME_PDF_URL}
      download={RESUME_PDF_FILENAME}
      className="btn-pixel btn-pixel--primary"
      aria-label="Download Resume (PDF)"
      data-testid="resume-download"
    >
      <Download size={14} aria-hidden="true" />
      Resume
    </a>
  )
}
