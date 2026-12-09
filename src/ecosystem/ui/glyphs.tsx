/**
 * The drawing on each site's plate.
 *
 * One file of pure artwork, so `marks.tsx` stays the eight lines that put a
 * glyph on a plate and every new site is one entry here rather than a longer
 * component.
 *
 * Each keeps the geometry of that site's own logo where it has one, and carries
 * the site's answering colour on exactly one element — which is what stops it
 * collapsing into a flat shape at 16 px.
 */

import type { ReactNode } from 'react';

import type { SiteId } from '../core/sites.ts';

// The lipid heads of cell's mark, both leaflets, left to right.
const BILAYER_HEADS: ReadonlyArray<readonly [number, number]> = [
  [2, 15.1],
  [6, 13.6],
  [10, 12.6],
  [22, 12.6],
  [26, 13.6],
  [30, 15.1],
  [2, 23.6],
  [6, 22.1],
  [10, 21.1],
  [22, 21.1],
  [26, 22.1],
  [30, 23.6],
];

/** Every mark, keyed by site, drawn on top of its plate. */
export const GLYPHS: Record<SiteId, (alt: string) => ReactNode> = {
  // Six tiles standing where the six atoms of a benzene ring stand: the
  // arrangement of tiles is the product and the ring is the subject.
  learn: (alt) => (
    <g>
      <rect x="12.85" y="4.15" width="6.3" height="6.3" rx="1.9" fill={alt} />
      <rect
        x="20.39"
        y="8.5"
        width="6.3"
        height="6.3"
        rx="1.9"
        fill="#ffffff"
      />
      <rect
        x="20.39"
        y="17.2"
        width="6.3"
        height="6.3"
        rx="1.9"
        fill="#ffffff"
      />
      <rect
        x="12.85"
        y="21.55"
        width="6.3"
        height="6.3"
        rx="1.9"
        fill="#ffffff"
      />
      <rect
        x="5.31"
        y="17.2"
        width="6.3"
        height="6.3"
        rx="1.9"
        fill="#ffffff"
      />
      <rect x="5.31" y="8.5" width="6.3" height="6.3" rx="1.9" fill="#ffffff" />
    </g>
  ),
  // A hexagon with a tail: the structure, and the string it hashes into.
  inchi: (alt) => (
    <g
      fill="none"
      stroke={alt}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13,6.5 7.7,9.6 7.7,15.7 13,18.8 18.3,15.7 18.3,9.6" />
      <path d="M16.4 16.2 25.2 25" />
    </g>
  ),
  // The core carrying three R groups, which is what this tool combines.
  vcl: (alt) => (
    <>
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 9.5 10.8 12.5 10.8 18.5 16 21.5 21.2 18.5 21.2 12.5Z" />
        <path d="M16 9.5 16 5.5M21.2 18.5 24.8 20.6M10.8 18.5 7.2 20.6" />
      </g>
      <circle cx="16" cy="4.6" r="2.6" fill={alt} />
      <circle cx="25.6" cy="21.2" r="2.6" fill={alt} />
      <circle cx="6.4" cy="21.2" r="2.6" fill={alt} />
    </>
  ),
  // A ring over the line of characters that writes it down.
  smiles: (alt) => (
    <>
      <path
        d="M16 7.5 22.1 11.1 22.1 18.3 16 21.9 9.9 18.3 9.9 11.1Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 25.5h21"
        fill="none"
        stroke={alt}
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  ),
  // A parent chain numbered from the end nearest its group: the atom that
  // takes locant 1 carries the colour, because the numbering is what a name
  // is built on.
  'iupac-name': (alt) => (
    <>
      <path
        d="M8 20.5 14 10l6 10.5L26 10"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="20.5" r="3.4" fill={alt} />
    </>
  ),
  // Two arrows crossing in opposite directions: one notation turned into
  // another and back, which is the whole of what this one does.
  openbabel: (alt) => (
    <g
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6.5 12.5h19" stroke="#ffffff" />
      <path d="M21 8l4.5 4.5L21 17" stroke="#ffffff" />
      <path d="M25.5 21.5h-19" stroke={alt} />
      <path d="M11 17l-4.5 4.5L11 26" stroke={alt} />
    </g>
  ),
  // An isotopic pattern: the answer this one is asked for most.
  chemcalc: (alt) => (
    <g strokeLinecap="round" strokeWidth="3.4" fill="none">
      <path d="M9 24V15" stroke="#ffffff" />
      <path d="M16 24V7" stroke={alt} />
      <path d="M23 24V18" stroke="#ffffff" />
    </g>
  ),
  // A ring with a double bond drawn inside it: the two things a DBE adds up,
  // and the equals sign the E of the name already is.
  dbe: (alt) => (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M16 5 25.53 10.5 25.53 21.5 16 27 6.47 21.5 6.47 10.5Z"
        stroke="#ffffff"
        strokeWidth="2.4"
      />
      <path d="M10.8 12.9h10.4M10.8 19.1h10.4" stroke={alt} strokeWidth="2.9" />
    </g>
  ),
  // The ring and the substituent dots of the DerepFlow logo do not survive
  // 16 px, so the mark keeps the two elements that carry its meaning: the
  // compound, and the tick that says it has been identified.
  derepflow: (alt) => (
    <>
      <polygon
        points="12.5,3.9 20.0,8.2 20.0,16.8 12.5,21.1 5.0,16.8 5.0,8.2"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="23.5" cy="23.5" r="7.6" fill={alt} />
      <path
        d="M20.2 23.6 22.7 26.4 26.9 21"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </>
  ),
  // A score plot without its axes: four samples, and the three the analysis
  // sets apart carrying the answering colour — the map the tool exists to
  // draw. The spacing is irregular so the groups read as measured samples
  // rather than as a pattern, and the two groups sit six units apart, against
  // under one inside either.
  metabo: (accent) => (
    <>
      <g fill="#ffffff">
        <circle cx="6.6" cy="20.4" r="2.6" />
        <circle cx="12.4" cy="18.3" r="2.6" />
        <circle cx="9.3" cy="25.8" r="2.6" />
        <circle cx="14.9" cy="24.1" r="2.6" />
      </g>
      <g fill={accent}>
        <circle cx="20.1" cy="7.2" r="2.6" />
        <circle cx="25.8" cy="8.6" r="2.6" />
        <circle cx="22.2" cy="13.2" r="2.6" />
      </g>
    </>
  ),
  // One formula branching into every structure it can be.
  isomers: (alt) => (
    <>
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 16h6" />
        <path d="M13 16 25 8.5M13 16h12M13 16 25 23.5" />
      </g>
      <circle cx="25" cy="8.5" r="3" fill={alt} />
      <circle cx="25" cy="16" r="3" fill={alt} />
      <circle cx="25" cy="23.5" r="3" fill={alt} />
    </>
  ),
  // A radical over its radicand: a formula being set.
  tex: (alt) => (
    <>
      <rect x="18.5" y="12" width="8.5" height="8.5" rx="1.6" fill={alt} />
      <path
        d="M4.5 15.5h3l3.6 8.2L16.8 7.5h10.4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // The site's own favicon: two lobes of opposite phase overlapping end-on,
  // the simplest sigma bond, in the phase palette its viewer renders with.
  lcao: (alt) => (
    <>
      <path
        d="M16 16C16 10.2 13.3 5 9 5S2 10.2 2 16s2.7 11 7 11 7-5.2 7-11z"
        fill="#1565c0"
      />
      <path
        d="M16 16c0 5.8 2.7 11 7 11s7-5.2 7-11-2.7-11-7-11-7 5.2-7 11z"
        fill={alt}
      />
      <circle cx="16" cy="16" r="2.25" fill="#37474f" />
    </>
  ),
  // The pattern that matches anything, which is where everyone starts.
  regexp: (alt) => (
    <text
      x="50%"
      y="53%"
      dominantBaseline="central"
      textAnchor="middle"
      fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
      fontSize="18"
      fontWeight="700"
      fill={alt}
    >
      .*
    </text>
  ),
  // Three residues of a chain, one of them the ligand you came for.
  pdb: (alt) => (
    <>
      <g
        stroke="#ffffff"
        strokeWidth="1.9"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      >
        <path d="M9.2 12.4 22 15.4 15.6 23Z" />
      </g>
      <circle cx="9.2" cy="12.4" r="3.1" fill="#ffffff" />
      <circle cx="22" cy="15.4" r="3.1" fill="#ffffff" />
      <circle cx="15.6" cy="23" r="3.1" fill={alt} />
    </>
  ),
  // The site's own favicon: a spectrum, and the one signal being assigned.
  elucidation: (alt) => (
    <>
      <path
        d="M5 24h4l2-11 2 11h4l2-15 2 15h3l1.5-7 1.5 7"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="19" cy="9" r="3" fill={alt} />
    </>
  ),
  // Three peaks on a baseline and the ring they are read back to: the spectra
  // are what a student is given, the structure is the answer, so the ring
  // carries the answering colour.
  spectroscopy: (alt) => (
    <>
      <path
        d="M4 25h7l1.5-8 1.5 8h3l1.5-5 1.5 5h2l1.75-14 1.75 14H28"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 4 14.76 6.75V12.25L10 15 5.24 12.25V6.75Z"
        fill="none"
        stroke={alt}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </>
  ),
  // The site's own favicon: the double harpoon, one direction per colour.
  equilibrium: (alt) => (
    <g
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6.5 12.5h17l-4-4" stroke="#ffffff" />
      <path d="M25.5 19.5h-17l4 4" stroke={alt} />
    </g>
  ),
  // A chain of monomers, one of them the comonomer written into it.
  polycarp: (alt) => (
    <>
      <path
        d="M6.5 20 12.5 12 19.5 20 25.5 12"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.5" cy="20" r="3" fill="#ffffff" />
      <circle cx="12.5" cy="12" r="3" fill="#ffffff" />
      <circle cx="19.5" cy="20" r="3" fill={alt} />
      <circle cx="25.5" cy="12" r="3" fill="#ffffff" />
    </>
  ),
  // The stepped corner of the table, with the one cell a visitor has picked
  // carrying the accent — which is what every tool of that site is: the table,
  // and one element read off it.
  'periodic-table': (alt) => (
    <>
      <g fill="#ffffff" opacity="0.55">
        <rect x="5" y="6" width="5" height="5" rx="1" />
        <rect x="22" y="6" width="5" height="5" rx="1" />
        <rect x="5" y="12.5" width="5" height="5" rx="1" />
        <rect x="11.75" y="12.5" width="5" height="5" rx="1" />
        <rect x="18.5" y="12.5" width="5" height="5" rx="1" />
        <rect x="5" y="19" width="5" height="5" rx="1" />
        <rect x="11.75" y="19" width="5" height="5" rx="1" />
      </g>
      <rect x="18.5" y="19" width="8.5" height="5" rx="1" fill={alt} />
    </>
  ),
  // A stereocentre: two bonds in the plane of the drawing and one wedged out
  // of it, which is the whole of what this site does to a flat structure.
  '3d': (alt) => (
    <>
      <path
        d="M16 16 16 5.6M16 16 7.2 21.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M16 16 24.2 24 26.9 19.6Z" fill={alt} />
      <circle cx="16" cy="16" r="2.9" fill="#ffffff" />
    </>
  ),
  // A stack of platters, the top one carrying the answering colour: the disk
  // stack every database has been drawn as, and the two shapes this site asks
  // the same question in.
  database: (alt) => (
    <>
      <path
        d="M5.8 9.4v5.3a10.2 3.9 0 0 0 20.4 0V9.4a10.2 3.9 0 0 1-20.4 0Z"
        fill="#ffffff"
      />
      <path
        d="M5.8 17.4v5.3a10.2 3.9 0 0 0 20.4 0v-5.3a10.2 3.9 0 0 1-20.4 0Z"
        fill="#ffffff"
      />
      <ellipse cx="16" cy="9.4" rx="10.2" ry="3.9" fill={alt} />
    </>
  ),
  // A ring with one bond leading out to a dot: a molecule, and the link to the
  // source that holds it. The dot carries the answering colour.
  molecules: (alt) => (
    <>
      <path
        d="M13.4 11.6 19.12 14.9 19.12 21.5 13.4 24.8 7.68 21.5 7.68 14.9Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M19.12 14.9 22.4 13"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="24.6" cy="11.6" r="3.6" fill={alt} />
    </>
  ),
  // An archive box, with a spectrum peak rising out of it in the answering
  // colour: data kept, and data read back. The handle is cut out of the box,
  // so the plate shows through it whatever colour the plate is drawn in.
  fair: (alt) => (
    <>
      <path d="M7 16C11 16 13 5 16 5C19 5 21 16 25 16Z" fill={alt} />
      <rect x="5" y="15" width="22" height="4.5" rx="1.5" fill="#ffffff" />
      <path
        d="M8.5 20.5H23.5A1.5 1.5 0 0 1 25 22V26A1.5 1.5 0 0 1 23.5 27.5H8.5A1.5 1.5 0 0 1 7 26V22A1.5 1.5 0 0 1 8.5 20.5ZM13.95 22.6A0.95 0.95 0 0 0 13.95 24.5H18.05A0.95 0.95 0 0 0 18.05 22.6Z"
        fill="#ffffff"
        fillRule="evenodd"
      />
    </>
  ),
  // A tetrahedron seen from slightly above, four balls at its corners: the
  // first shape a chemist meets symmetry in. The apex carries the answering
  // colour, which is also the C3 axis every base triangle turns about.
  symmetry: (alt) => (
    <>
      <g stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <path d="M16 6.4 6.6 24.4M16 6.4 25.4 24.4M16 6.4 16 17.6" />
        <path d="M6.6 24.4 25.4 24.4" />
        <path d="M6.6 24.4 16 17.6M25.4 24.4 16 17.6" opacity="0.5" />
      </g>
      <circle cx="16" cy="17.6" r="2.5" fill="#ffffff" opacity="0.55" />
      <circle cx="6.6" cy="24.4" r="3.2" fill="#ffffff" />
      <circle cx="25.4" cy="24.4" r="3.2" fill="#ffffff" />
      <circle cx="16" cy="6.4" r="3.6" fill={alt} />
    </>
  ),
  // Three axes with one line crossing them: a parallel-coordinates plot, which
  // is how this site reads a set of molecules against one another. The line
  // carries the answering colour because the line is the molecule.
  osiris: (alt) => (
    <>
      <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" fill="none">
        <path d="M7.4 6.8V25.2M16 6.8V25.2M24.6 6.8V25.2" />
      </g>
      <path
        d="M7.4 21.6 16 10.4 24.6 17.2"
        fill="none"
        stroke={alt}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // A nucleus with one electron on its orbit. The electron carries the
  // answering colour because the electron is what every tool here counts.
  atoms: (alt) => (
    <>
      <circle
        cx="16"
        cy="16"
        r="10.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
      />
      <circle cx="16" cy="16" r="3.6" fill="#ffffff" />
      <circle cx="23.42" cy="8.58" r="3.2" fill={alt} />
    </>
  ),
  // A balance still tipped, its two pans holding the two sides of the
  // calculation. The pan that carries the answer carries the colour.
  moles: (alt) => (
    <>
      <path
        d="M6.5 11.5 25.5 15.5M16 13.5V24M10.5 24h11"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.5" cy="11.5" r="3.2" fill="#ffffff" />
      <circle cx="25.5" cy="15.5" r="3.2" fill={alt} />
    </>
  ),
  // One cell of an ionic lattice, cations and anions alternating: the shape of
  // the compounds this site names. The ion being named carries the colour.
  inorganic: (alt) => (
    <>
      <path
        d="M9.5 9.5h13v13h-13Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.6"
        opacity="0.55"
      />
      <g fill="#ffffff">
        <circle cx="9.5" cy="9.5" r="4.3" />
        <circle cx="22.5" cy="9.5" r="2.7" />
        <circle cx="9.5" cy="22.5" r="2.7" />
      </g>
      <circle cx="22.5" cy="22.5" r="4.3" fill={alt} />
    </>
  ),
  // A slide on its stand, with a ring standing on it: the slide is the
  // presentation and the ring is the live tool put on it, so the ring carries
  // the answering colour.
  slides: (alt) => (
    <>
      <rect x="4.5" y="6.5" width="23" height="14.5" rx="1.6" fill="#ffffff" />
      <path
        d="M16 21v5M11.5 26.5h9"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M16 8.45 20.59 11.1V16.4L16 19.05 11.41 16.4V11.1Z" fill={alt} />
    </>
  ),
  // A ring, the compound, with a stem leading out of it to a leaf: a natural
  // product, and the organism it came from. The leaf carries the answering
  // colour.
  chembio: (alt) => (
    <>
      <path
        d="M11.5 14 16.7 17 16.7 23 11.5 26 6.3 23 6.3 17Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M16.7 17 19.6 14.2"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M19 14.8C18.2 9.6 21.6 5.9 27.2 5.2 27.7 10.9 24.5 14.6 19 14.8Z"
        fill={alt}
      />
    </>
  ),
  // A mass spectrum: three peaks on a baseline, the tallest, the base peak, in
  // the answering colour. Every edge falls on a whole pixel at 16 px.
  mz: (alt) => (
    <>
      <rect x="4" y="26" width="24" height="2" fill="#ffffff" />
      <rect x="6" y="16" width="4" height="10" rx="1" fill="#ffffff" />
      <rect x="14" y="6" width="4" height="20" rx="1" fill={alt} />
      <rect x="22" y="12" width="4" height="14" rx="1" fill="#ffffff" />
    </>
  ),
  // A calibration line on the two axes of a plot: three measured points in
  // white, scattered about the straight line fitted through them, which
  // carries the answering colour.
  plot: (alt) => (
    <>
      <path
        d="M6 5v21h21"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 22.5 26 8"
        fill="none"
        stroke={alt}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="18.6" r="2.6" fill="#ffffff" />
      <circle cx="17.5" cy="16.4" r="2.6" fill="#ffffff" />
      <circle cx="23" cy="9.6" r="2.6" fill="#ffffff" />
    </>
  ),
  // A clustering tree, what the site draws, joining three samples, which
  // take the answering colour.
  ml: (alt) => (
    <>
      <path
        d="M8 22V14H16V22M12 14V7.5H24V22"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="24" r="2.7" fill={alt} />
      <circle cx="16" cy="24" r="2.7" fill={alt} />
      <circle cx="24" cy="24" r="2.7" fill={alt} />
    </>
  ),
  // An infobox: the structure at its top, a ring, and two rows of data under
  // it. The second row carries the answering colour, the blue of a link. Both
  // rows and the gap between them fall on whole pixels at 16 px.
  // The diamond of a hazard label holding a flask: what a substance is, and how
  // it must be handled.
  store: (alt) => (
    <>
      <path
        d="M16 3.6 28.4 16 16 28.4 3.6 16Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M14.3 9.6h3.4v4.6l3.5 6.2c.4.7-.1 1.6-.9 1.6h-8.6c-.8 0-1.3-.9-.9-1.6l3.5-6.2Z"
        fill={alt}
      />
    </>
  ),
  wikidata: (alt) => (
    <>
      <path
        d="M16 5.4 20.85 8.2 20.85 13.8 16 16.6 11.15 13.8 11.15 8.2Z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="6" y="20" width="20" height="2" rx="1" fill="#ffffff" />
      <rect x="6" y="24" width="14" height="4" rx="2" fill={alt} />
    </>
  ),
  // Two atoms on a bond, caught mid-stretch, over the baseline of a spectrum.
  // The lighter atom carries the answering colour.
  vibrations: (alt) => (
    <>
      <line
        x1="10"
        y1="11"
        x2="23"
        y2="11"
        stroke="#ffffff"
        strokeWidth="2.5"
      />
      <circle cx="10" cy="11" r="5" fill="#ffffff" />
      <circle cx="23" cy="11" r="3.5" fill={alt} />
      <path
        d="M4 26h4.5l2-5 2 5h4l2-8 2 8H28"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // One broad absorption band over its baseline, with its maximum dropped to
  // the wavelength axis in the answering colour: the λmax the tool reads off.
  // NMRium served on the family's domain draws NMRium's own symbol.
  'uv-vis': (alt) => (
    <>
      <path
        d="M4 25h24"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M5 24C9 24 10 7 16 7S23 24 27 24"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M16 11V25"
        fill="none"
        stroke={alt}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </>
  ),
  // Photoemission: an X-ray, the wave, strikes an atom and drives out one of
  // its core electrons through the broken orbit — the dot in the answering
  // colour, whose energy the spectrum reads.
  xps: (alt) => (
    <>
      <path
        d="M0 0q1.6-2.8 3.2 0t3.2 0t3.2 0"
        transform="translate(3 3.5) rotate(55)"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M19.11 17.78A6.5 6.5 0 1 1 15.22 13.89"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="13" cy="20" r="2.6" fill="#ffffff" />
      <path
        d="M19.5 13.5 21 12"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="24.5" cy="8.5" r="3.6" fill={alt} />
    </>
  ),
  // A patch of membrane: the two leaflets of a lipid bilayer, their heads in
  // white, bowed the way a cell's edge bows, with one protein crossing both in
  // the answering colour.
  cell: (alt) => (
    <>
      {BILAYER_HEADS.map(([cx, cy]) => (
        <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r="1.9" fill="#ffffff" />
      ))}
      <rect x="11.5" y="5.5" width="9" height="22" rx="4.5" fill={alt} />
    </>
  ),
  // Two blocks of a flowchart, joined by an elbow arrow in the answering
  // colour that leaves the first from below and enters the second from the
  // side.
  diagram: (alt) => (
    <>
      <rect x="3" y="4" width="15" height="9" rx="2.5" fill="#ffffff" />
      <rect x="14" y="19" width="15" height="9" rx="2.5" fill="#ffffff" />
      <path
        d="M8.5 13v10.5h1.5"
        fill="none"
        stroke={alt}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M9 19.6 14 23.5 9 27.4Z" fill={alt} />
    </>
  ),
  // A peptide chain grown from a resin bead: the backbone in white, its
  // carbonyls pointing up and down in turn, and the bead of the solid phase
  // in the answering colour.
  peptide: (alt) => (
    <>
      <path
        d="M11.6 19.4 15.8 12.6 20.2 19.4 24.4 12.6 28 18.2"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.4 11V5.4M17.2 11V5.4M18.8 21v5.6M21.6 21v5.6"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="7.2" cy="21.8" r="4.8" fill={alt} />
    </>
  ),
  // A carbon chain with a carbonyl at its middle: the skeleton in white, and
  // the oxygen — the functional group — lit in the answering colour.
  functions: (alt) => (
    <>
      <g
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.5 23.5 9.75 17.5 16 23.5 22.25 17.5 28.5 23.5" />
        <path d="M20.6 16.4V11.4M23.9 16.4V11.4" strokeWidth="2" />
      </g>
      <circle cx="22.25" cy="7.1" r="3.4" fill={alt} />
    </>
  ),
  // A stereocentre: two bonds in the plane in white, and the bond that comes
  // out towards the reader drawn as a solid wedge in the answering colour.
  stereochemistry: (alt) => (
    <>
      <path
        d="M16 15.5V4.5M16 15.5 6 21.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 15.5 24.9 25.1 27.6 20.4Z"
        fill={alt}
        strokeLinejoin="round"
      />
    </>
  ),
  // A ring in ink, with a pen nib drawing its last bond in the answering
  // colour: a structure being drawn by hand.
  draw: (alt) => (
    <>
      <path
        d="M19 15.25 19 22.75 12.5 26.5 6 22.75 6 15.25 12.5 11.5 15.3 13.1"
        fill="none"
        stroke="#1f2a44"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.6 13 22.32 11.94 26.35 6.78 21.82 2.25 16.66 6.28Z"
        fill={alt}
      />
      <path d="M16.59 12.01 20.13 8.47" stroke="#ffffff" strokeWidth="1.1" />
      <circle cx="20.55" cy="8.05" r="1.25" fill="#ffffff" />
    </>
  ),
  // A plate glowing in the answering colour, two lanes run up it: a spot in
  // one, as a TLC plate shows it, and a band in the other, as a gel does.
  plate: (alt) => (
    <>
      <rect x="9" y="4" width="14" height="24" rx="1.5" fill={alt} />
      <ellipse cx="13" cy="11" rx="2.8" ry="2.4" fill="#3b0764" />
      <rect
        x="15.8"
        y="17.4"
        width="6.4"
        height="3.4"
        rx="1.2"
        fill="#3b0764"
      />
    </>
  ),
  // A round-bottom flask in clear glass, its ground joint at the top, holding
  // a solution in the answering colour.
  glassware: (alt) => (
    <>
      <path d="M7.84 18H24.16A8.3 8.3 0 1 1 7.84 18Z" fill={alt} />
      <path
        d="M13.5 5.5V11.59A8.3 8.3 0 1 0 18.5 11.59V5.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <rect x="12" y="3.5" width="8" height="2.6" rx="1.1" fill="#ffffff" />
    </>
  ),
  // A page with its corner folded, three lines of text in the plate's ink, and
  // the middle one marked with a highlighter in the answering colour.
  write: (alt) => (
    <>
      <path d="M9 5.5H19.5L24 10V26.5H9Z" fill="#ffffff" />
      <path
        d="M19.5 5.5V10H24"
        fill="none"
        stroke="#0b3d2e"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="10.8" y="15" width="11.4" height="4" rx="1" fill={alt} />
      <rect x="12" y="11.4" width="5.5" height="1.6" rx="0.8" fill="#0b3d2e" />
      <rect x="12" y="16.2" width="9" height="1.6" rx="0.8" fill="#0b3d2e" />
      <rect x="12" y="21" width="9" height="1.6" rx="0.8" fill="#0b3d2e" />
    </>
  ),
  // A converging lens on its bench: the lens in white, and two rays of a
  // parallel beam it brings to its focus in the answering colour.
  optics: (alt) => (
    <>
      <path
        d="M13 4C17.2 8.5 17.2 23.5 13 28C8.8 23.5 8.8 8.5 13 4Z"
        fill="#ffffff"
      />
      <path
        d="M3 10.5H9.6M3 21.5H9.6M16.4 10.5 27 16 16.4 21.5"
        fill="none"
        stroke={alt}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // A circuit as its schematic is drawn: the loop and its resistor in white,
  // and the current running round it in the answering colour.
  circuits: (alt) => (
    <>
      <path
        d="M6 16V7H10.5L12.5 4.5 15.5 9.5 18.5 4.5 20.5 7H26V25H6V16"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 21 18 25 14 29"
        fill="none"
        stroke={alt}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // A block on an inclined plane, the first problem of mechanics: the slope
  // in white, and the block in the answering colour.
  mechanics: (alt) => (
    <>
      <path d="M3.5 26.5H28.5V9.8Z" fill="#ffffff" />
      <rect
        x="8.89"
        y="9.57"
        width="9"
        height="9"
        rx="1.4"
        fill={alt}
        transform="rotate(-33.74 13.39 18.57)"
      />
    </>
  ),
  // The simplest experiment there is: a 90° pulse in the answering colour, and
  // the free induction decay it sets ringing, dying away.
  nmr: (alt) => (
    <>
      <rect x="4" y="6" width="6" height="20" rx="1" fill={alt} />
      <path
        d="M13 16q1.875-18 3.75 0q1.875 10 3.75 0q1.875-5.6 3.75 0q1.875 3 3.75 0"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
  // A galvanic cell as a bench sets it up: two beakers of solution joined by a
  // salt bridge, in white, and the two metal plates dipping in them in the
  // answering colour.
  electrochemistry: (alt) => (
    <>
      <path
        d="M3.5 12.5V25Q3.5 27.5 6 27.5H11.5Q14 27.5 14 25V12.5M18 12.5V25Q18 27.5 20.5 27.5H26Q28.5 27.5 28.5 25V12.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 18H14V25Q14 27.5 11.5 27.5H6Q3.5 27.5 3.5 25ZM18 18H28.5V25Q28.5 27.5 26 27.5H20.5Q18 27.5 18 25Z"
        fill="#ffffff"
      />
      <path
        d="M11.2 20V9.6Q11.2 7 13.8 7H18.2Q20.8 7 20.8 9.6V20"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 4V24M25 4V24"
        fill="none"
        stroke={alt}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </>
  ),
  // A nucleus inside the outline segmentation drew around it, and a smaller
  // object beside it: an image read as the objects it holds. The outline
  // carries the answering colour, because the outline is what the tool finds.
  image: (alt) => (
    <>
      <circle cx="12.5" cy="13" r="5.5" fill="#ffffff" />
      <circle
        cx="12.5"
        cy="13"
        r="8.75"
        fill="none"
        stroke={alt}
        strokeWidth="2.5"
      />
      <circle cx="23" cy="22.5" r="3.5" fill="#ffffff" />
    </>
  ),
};
