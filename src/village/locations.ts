import type { TimelineKind } from '../content/types'

/**
 * Catalogue of the six interactive village locations.
 * Coordinates are world pixels at each building's front door (the
 * interaction anchor used by Phase 3 hit-testing and the camera).
 * The HUD, canvas prompts and journal all read from here — a building's
 * portfolio purpose is defined exactly once.
 */
export interface VillageLocation {
  id: string
  name: string
  /** Portfolio route this building opens. */
  route: string
  /** Portfolio section title (panel heading + accessible names). */
  section: string
  /** One-line flavor text shown in prompts/dialogue. */
  hint: string
  /** World-pixel anchor in front of the door. */
  x: number
  y: number
  /** Related timeline kind, for filtering the career journey. */
  timelineKind?: TimelineKind
}

export const villageLocations: VillageLocation[] = [
  {
    id: 'home',
    name: 'My Home',
    route: '/about',
    section: 'About',
    hint: 'About me — the front door is always open.',
    x: 272,
    y: 448,
  },
  {
    id: 'library',
    name: 'Village Library',
    route: '/education',
    section: 'Education',
    hint: 'Education — degrees, coursework and certifications.',
    x: 208,
    y: 240,
  },
  {
    id: 'tech-center',
    name: 'Technology Center',
    route: '/experience',
    section: 'Experience',
    hint: 'Professional experience — employment history and skills.',
    x: 896,
    y: 256,
  },
  {
    id: 'workshop',
    name: "Inventor's Workshop",
    route: '/projects',
    section: 'Projects',
    hint: 'Projects — builds, stacks and source links.',
    x: 928,
    y: 464,
  },
  {
    id: 'station',
    name: 'Village Hall',
    route: '/resume',
    section: 'Career Timeline',
    hint: 'Career journey — the timeline of roles and milestones.',
    x: 576,
    y: 144,
    timelineKind: 'milestone',
  },
  {
    id: 'post-office',
    name: 'Post Office',
    route: '/contact',
    section: 'Contact',
    hint: 'Contact — email, social links and the message form.',
    x: 776,
    y: 448,
  },
]
