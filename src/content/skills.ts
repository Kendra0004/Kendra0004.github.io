import type { SkillGroup } from './types'

/**
 * NEEDS_OWNER_INPUT: categories are structural, skill names are placeholders
 * except where evidenced by shipped projects (EITOP stack).
 */
export const skills: SkillGroup[] = [
  {
    contentStatus: 'confirmed',
    category: 'Frontend',
    skills: [
      'React',
      'TypeScript',
      'JavaScript',
      'Vite',
      'Tailwind CSS',
      'TanStack Query',
    ],
  },
  {
    contentStatus: 'confirmed',
    category: 'Backend & Programming',
    skills: [
      'Python',
      'FastAPI',
      'PostgreSQL',
      'PowerShell',
      'Bash',
    ],
  },
  {
    contentStatus: 'confirmed',
    category: 'Systems & Endpoint Management',
    skills: [
      'Windows',
      'Windows Server',
      'Linux',
      'macOS',
      'Microsoft Intune',
      'Microsoft Configuration Manager (SCCM)',
      'Active Directory',
      'Group Policy (GPO)',
      'JAMF',
      'Microsoft 365 Admin',
      'VMware vSphere',
      'VMware Horizon',
      'Endpoint Deployment',
      'Endpoint Management',
      'Patch Management',
    ],
  },
  {
    contentStatus: 'confirmed',
    category: 'Networking & Infrastructure',
    skills: [
      'TCP/IP',
      'DNS',
      'DHCP',
      'IP Addressing',
      'Infoblox',
      'VLANs',
      'Network Troubleshooting',
      'LAN/WAN/WLAN',
      'Firewalls',
      'IP Whitelisting',
      'Network Monitoring',
      'Print Server Management',
      'Microsoft Universal Print',
    ],
  },
  {
    contentStatus: 'confirmed',
    category: 'Identity & Cybersecurity',
    skills: [
      'Microsoft Entra ID',
      'LDAP',
      'Conditional Access',
      'Endpoint Security',
      'Security Baselines',
      'Vulnerability Management',
      'Security Remediation',
      'LAPS',
      'Access Control',
    ],
  },
  {
    contentStatus: 'confirmed',
    category: 'Platform & Tooling',
    skills: [
      'Docker',
      'Git',
      'PostgreSQL',
      'ServiceNow',
      'VMware',
      'PowerShell Automation',
      'Configuration Management',
      'Technical Documentation',
      'SOPs & Runbooks',
    ],
  },
]
