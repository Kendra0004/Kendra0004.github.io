import type { Profile } from './types'

/**
 * NEEDS_OWNER_INPUT: every value in this file is placeholder text.
 * Replace with the owner's real profile before release (Phase 8 audit
 * greps for contentStatus: 'placeholder' — none may remain without a
 * documented exception).
 */
export const profile: Profile = {
  contentStatus: 'confirmed',
  fullName: 'Kendra Bikram Ninglekhu',
  headline: 'IT Systems & Network Analyst',
  tagline: 'Building reliable systems. Simplifying technology. Solving problems.',
  summary: 'IT professional with hands-on experience in systems administration, endpoint management, network support, and enterprise IT operations. Experienced in managing Windows and macOS environments, deploying and maintaining endpoints, implementing security configurations, troubleshooting infrastructure, and automating IT workflows. Passionate about building dependable technology solutions and improving the way people interact with technology.',

  aboutParagraphs: [
    'I am an IT professional with a background in Information Technology and experience supporting enterprise and higher-education IT environments. My work involves systems administration, endpoint management, network troubleshooting, device lifecycle management, and maintaining secure and reliable computing environments.',

    'At the University of New Mexico, I worked with enterprise technologies including Microsoft Intune, Configuration Manager (SCCM), Active Directory, Entra ID, Group Policy, PowerShell, VMware Horizon, JAMF, Print Services, Infoblox, and ServiceNow. My responsibilities include endpoint configuration, security compliance, system administration, troubleshooting, automation, and supporting university-wide IT services. I directly handled the management of UNM Print server and created an offboarding script that changed a rigorous manual process into an automated one.',

    'My earlier experience at Minnesota State University, Mankato helped establish my foundation in desktop support, hardware and software deployment, operating system configuration, user assistance, and enterprise endpoint management. I enjoy exploring emerging technologies, developing practical solutions, and continuously expanding my technical knowledge.'
  ],

  interests: [
    'Systems Administration & Infrastructure',
    'Network Engineering & Management',
    'Cybersecurity & IT Compliance',
    'Cloud & Endpoint Management',
    'IT Automation & PowerShell Scripting',
    'Artificial Intelligence & Emerging Technologies',
    'Enterprise Software Development'
  ],

  objectives: [
    'Build reliable, secure, and scalable IT infrastructure.',
    'Develop expertise in systems engineering and network administration.',
    'Explore automation and AI to improve enterprise IT operations.',
    'Continuously develop technical skills and contribute to meaningful technology projects.'
  ],
  resumeUrl: null,
  location: null
};
