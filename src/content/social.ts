import type { SocialLink } from './types'

/**
 * NEEDS_OWNER_INPUT: GitHub handle is evidenced by the EITOP repository
 * remote. Email/LinkedIn require owner confirmation before release.
 */
export const social: SocialLink[] = [
  {
    contentStatus: 'confirmed',
    id: 'github',
    label: 'GitHub',
    url: 'https://github.com/Kendra0004',
    kind: 'github',
  },
  {
    contentStatus: 'confirmed',
    id: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/kendra-ninglekhu/',
    kind: 'linkedin',
  },
  {
    contentStatus: 'confirmed',
    id: 'email',
    label: 'Email',
    url: 'mailto:kendra.ninglekhu@gmail.com',
    kind: 'email',
  },
]
