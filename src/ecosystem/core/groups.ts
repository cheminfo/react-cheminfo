/**
 * The topics the family's tools are gathered under.
 *
 * A single grid of tiles tells a visitor nothing about which of them is for
 * a first-year student and which is for a research project. The groups are the
 * answer, and they read as a progression: the chemistry a course opens with,
 * the exercises that practise it, then the molecule itself, then what was
 * measured of it, then the work only a project needs, then the figures and the
 * document that report it — and last the tools that are not chemistry at all.
 */

/** The topics, in the order they are written. */
export type SiteGroupId =
  | 'basics'
  | 'practice'
  | 'physics'
  | 'structures'
  | 'organic'
  | 'spectra'
  | 'identification'
  | 'research'
  | 'drawing'
  | 'computing';

/** One topic the family's tools are gathered under. */
export interface SiteGroup {
  /** The identifier a site names in its `group`. */
  id: SiteGroupId;
  /** The heading the group is written under. */
  label: string;
  /**
   * The line under the heading. It says who the group is for rather than what
   * it contains — the tiles already say that, one tagline each.
   */
  blurb: string;
}

/**
 * Every topic, in the order a menu and a footer write them. A site names one of
 * these in its `group`, and that is the only place the order of the menu is
 * decided; within a topic, sites keep the order they are declared in.
 */
export const SITE_GROUPS: readonly SiteGroup[] = [
  {
    id: 'basics',
    label: 'Chemistry basics',
    blurb: 'Where a course starts, and what you go back to.',
  },
  {
    id: 'practice',
    label: 'Practice',
    blurb:
      'Where a first course is worked through, one graded series at a time.',
  },
  {
    id: 'physics',
    label: 'Physics',
    blurb: 'The physics a chemistry course leans on, set up on a bench.',
  },
  {
    id: 'structures',
    label: 'Structures & notation',
    blurb: 'Draw a molecule, convert it between notations, see it in space.',
  },
  {
    id: 'organic',
    label: 'Organic chemistry',
    blurb: 'Where an organic course learns to read a molecule.',
  },
  {
    id: 'spectra',
    label: 'Spectra',
    blurb: 'Open a measurement, process it, and set it beside others.',
  },
  {
    id: 'identification',
    label: 'Structure from spectra',
    blurb: 'Work back from a spectrum to the structure behind it.',
  },
  {
    id: 'research',
    label: 'Research & data',
    blurb: 'Specialised work: real datasets, and molecules nobody has made.',
  },
  {
    id: 'drawing',
    label: 'Drawing & writing',
    blurb: 'Draw a structure or a scheme, and write the document it goes in.',
  },
  {
    id: 'computing',
    label: 'Computing & teaching',
    blurb: 'Around the chemistry: build a course, typeset it, parse it.',
  },
];
