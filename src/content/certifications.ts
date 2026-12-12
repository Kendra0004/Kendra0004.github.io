import type { Certification } from './types'

/**
 * NEEDS_OWNER_INPUT: no certifications supplied yet.
 * Do not invent certifications, issuers or dates.
 */
export const certifications: Certification[] = [
  {
    contentStatus: 'confirmed',
    id: 'cert-001',
    name: 'Security+',
    issuer: 'CompTIA',
    date: '2025',
    credentialUrl: null,
  },
  {
    contentStatus: 'confirmed',
    id: 'cert-002',
    name: 'Certified in Cybersecurity',
    issuer: 'ISC2',
    date: '2023',
    credentialUrl: null,
  },
  {
    contentStatus: 'confirmed',
    id: 'cert-003',
    name: 'Undergraduate Certificate in Network Technologies',
    issuer: 'Manakto State University Mankato',
    date: '2019',
    credentialUrl: null,
  },
  {
    contentStatus: 'confirmed',
    id: 'cert-004',
    name: 'Undergraduate Certificate in Information Security',
    issuer: 'Manakto State University Mankato',
    date: '2019',
    credentialUrl: null,
  },
]
