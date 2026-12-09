// tokens-ok: file — every site's two colours are declared here.
import { withLanguageParam } from '../../language/core/languageParam.ts';

import type { EcosystemSite, SiteRecord } from './types.ts';

export type {
  EcosystemSite,
  SiteId,
  SiteMarkColors,
  SiteName,
  SiteReceiver,
  SiteRecord,
} from './types.ts';

/**
 * Every site of the family, each with the two colours it owns. The marks that
 * go with them live in `marks.tsx`.
 */
export const ECOSYSTEM_SITES: readonly EcosystemSite[] = [
  {
    id: 'learn',
    name: { lead: 'learn', alt: 'cheminfo', dot: true },
    host: 'learn.cheminfo.org',
    tagline: 'Arrange the tools into a course and hand out its link.',
    group: 'computing',
    brand: '#0d9488',
    brandAlt: '#b45309',
    mark: { plate: '#0d9488', accent: '#f59e0b' },
  },
  {
    id: 'inchi',
    name: { lead: 'inchi', alt: 'cheminfo', dot: true },
    host: 'inchi.cheminfo.org',
    tagline: 'InChI and InChIKey from a structure, in the browser.',
    group: 'structures',
    brand: '#5b21b6',
    brandAlt: '#a16207',
    mark: { plate: '#5b21b6', accent: '#fcd34d' },
  },
  {
    id: 'vcl',
    name: { lead: 'vcl', alt: 'cheminfo', dot: true },
    host: 'vcl.cheminfo.org',
    tagline: 'Combine a core and fragments into a screened library.',
    group: 'research',
    brand: '#2d72d2',
    brandAlt: '#9a3412',
    mark: { plate: '#2d72d2', accent: '#eb6847' },
  },
  {
    id: 'smiles',
    name: { lead: 'smiles', alt: 'cheminfo', dot: true },
    host: 'smiles.cheminfo.org',
    tagline: 'Draw a structure, read its SMILES, learn the notation.',
    group: 'structures',
    brand: '#1c6e42',
    brandAlt: '#9a3412',
    mark: { plate: '#1c6e42', accent: '#ea580c' },
  },
  {
    id: 'iupac-name',
    // The name splits on its own hyphen, so it carries no domain and no dot,
    // and the hyphen stays with the first half so the address reads as typed.
    name: { lead: 'iupac-', alt: 'name' },
    host: 'iupac-name.cheminfo.org',
    tagline: 'The IUPAC name of a structure, and the structure a name denotes.',
    group: 'structures',
    // The blue of the IUPAC Blue Book, whose 2013 recommendations are what the
    // site names by. A violet would repeat the lead inchi already owns.
    brand: '#1e40af',
    // The amber the mark's locant 1 is drawn in sits at 3.2:1 on white, short
    // of the 4.5:1 of body text, so the second half of the wordmark takes this
    // darkened form instead, at 7.1:1.
    brandAlt: '#92400e',
    mark: { plate: '#1e40af', accent: '#d97706' },
  },
  {
    id: 'openbabel',
    name: { lead: 'openbabel', alt: 'cheminfo', dot: true },
    host: 'openbabel.cheminfo.org',
    tagline: 'Convert a structure between any pair of chemical file formats.',
    group: 'structures',
    brand: '#0f766e',
    brandAlt: '#c2410c',
    mark: { plate: '#0f766e', accent: '#fb923c' },
  },
  {
    id: 'chemcalc',
    name: { lead: 'Chem', alt: 'Calc' },
    host: 'www.chemcalc.org',
    tagline: 'Molecular formula, exact mass and isotopic distribution.',
    group: 'basics',
    brand: '#5b52e0',
    brandAlt: '#d63384',
    mark: { plate: '#5b52e0', accent: '#ff8ac2' },
  },
  {
    id: 'dbe',
    name: { lead: 'dbe', alt: 'cheminfo', dot: true },
    host: 'dbe.cheminfo.org',
    tagline: 'Count rings and double bonds from a formula or a structure.',
    group: 'basics',
    brand: '#63123f',
    // The emerald the mark's double bond is drawn in sits at 2.5:1 on white,
    // so the second half of the wordmark takes this darkened form instead.
    brandAlt: '#047857',
    mark: { plate: '#63123f', accent: '#10b981' },
  },
  {
    id: 'metabo',
    // Not `.cheminfo`: the second half of a one-word name is the domain the
    // site actually lives at, and this one is a sibling of NMRium rather than
    // of the cheminfo tools.
    name: { lead: 'metabo', alt: 'nmrium', dot: true },
    host: 'metabo.nmrium.com',
    tagline: 'Turn a batch of NMR spectra into a map of your samples.',
    group: 'spectra',
    brand: '#4d7c0f',
    // A yellow, because it is what stays apart from both this green and the
    // white for a red–green colour-blind visitor; any red merges with the plate.
    brandAlt: '#a16207',
    mark: { plate: '#4d7c0f', accent: '#fde047' },
  },
  {
    id: 'derepflow',
    name: { lead: 'Derep', alt: 'Flow', ink: 'lead' },
    host: 'derepflow.cheminfo.org',
    tagline: 'Identify the constituents of a mixture from its ¹³C spectrum.',
    group: 'identification',
    brand: '#127ba3',
    brandAlt: '#1e293b',
    mark: { plate: '#1e293b', accent: '#127ba3' },
  },
  {
    id: 'functions',
    name: { lead: 'functions', alt: 'cheminfo', dot: true },
    host: 'functions.cheminfo.org',
    tagline:
      'Find the functional groups of a molecule, and learn to spot them.',
    group: 'organic',
    // A raspberry red, the oxygen of a carbonyl: 6.5:1 on white, and 6.4
    // Oklab units from xps, the nearest lead.
    brand: '#9f3960',
    // The blue of nitrogen answers it, at 6.7:1.
    brandAlt: '#1d4ed8',
    // The mark lights the carbonyl oxygen in the paler blue, 3.6:1 on the
    // plate.
    mark: { plate: '#9f3960', accent: '#93c5fd' },
  },
  {
    id: 'isomers',
    name: { lead: 'isomers', alt: 'cheminfo', dot: true },
    host: 'isomers.cheminfo.org',
    tagline: 'Every constitutional isomer of a molecular formula.',
    group: 'organic',
    brand: '#4338ca',
    brandAlt: '#be123c',
    mark: { plate: '#4338ca', accent: '#e11d48' },
  },
  {
    id: 'stereochemistry',
    name: { lead: 'stereochemistry', alt: 'cheminfo', dot: true },
    host: 'stereochemistry.cheminfo.org',
    tagline:
      'Find stereocentres, list every stereoisomer, and read Fischer and Haworth projections.',
    group: 'organic',
    // A deep indigo: 11:1 on white, and 6.4 Oklab units from mz, the nearest
    // lead.
    brand: '#381ea7',
    // An amber answers it at 5.0:1, for the name.
    brandAlt: '#b45309',
    // The solid wedge of the mark takes the light amber, 6.6:1 on the plate.
    mark: { plate: '#381ea7', accent: '#fbbf24' },
  },
  {
    id: 'tex',
    name: { lead: 'tex', alt: 'cheminfo', dot: true },
    host: 'tex.cheminfo.org',
    tagline: 'Write LaTeX and mhchem formulas, and save them as SVG.',
    group: 'computing',
    brand: '#a21caf',
    brandAlt: '#a16207',
    mark: { plate: '#a21caf', accent: '#facc15' },
  },
  {
    id: 'lcao',
    name: { lead: 'lcao', alt: 'cheminfo', dot: true },
    host: 'lcao.cheminfo.org',
    tagline: 'Combine atomic orbitals into molecular ones.',
    group: 'basics',
    brand: '#1565c0',
    brandAlt: '#c62828',
    mark: { plate: '#ffffff', accent: '#c62828', edge: '#dfe3e8' },
  },
  {
    id: 'regexp',
    name: { lead: 'regexp', alt: 'cheminfo', dot: true },
    host: 'regexp.cheminfo.org',
    tagline: 'Learn regular expressions in a live playground.',
    group: 'computing',
    brand: '#1e3a8a',
    brandAlt: '#a16207',
    mark: { plate: '#1e3a8a', accent: '#fde047' },
  },
  {
    id: 'pdb',
    name: { lead: 'pdb', alt: 'cheminfo', dot: true },
    host: 'pdb.cheminfo.org',
    tagline: 'A fast look at any Protein Data Bank entry.',
    group: 'research',
    brand: '#2563eb',
    brandAlt: '#b45309',
    mark: { plate: '#2563eb', accent: '#fbbf24' },
  },
  {
    id: 'elucidation',
    name: { lead: 'elucidation', alt: 'cheminfo', dot: true },
    host: 'elucidation.cheminfo.org',
    tagline: 'A structure from a 1H NMR spectrum and a formula.',
    group: 'identification',
    brand: '#7e22ce',
    brandAlt: '#b45309',
    mark: { plate: '#7e22ce', accent: '#f59e0b' },
  },
  {
    id: 'spectroscopy',
    name: { lead: 'spectroscopy', alt: 'cheminfo', dot: true },
    host: 'spectroscopy.cheminfo.org',
    tagline: 'Find a structure from its IR, mass and NMR spectra.',
    group: 'identification',
    // The violet end of the spectrum: the greens a spectrum would suggest are
    // already smiles', equilibrium's and openbabel's.
    brand: '#744d9f',
    // The lime the mark's ring is drawn in sits at 1.5:1 on white, so the
    // second half of the wordmark takes this darkened form, at 5.0:1.
    brandAlt: '#4d7c0f',
    mark: { plate: '#744d9f', accent: '#a3e635' },
  },
  {
    id: 'equilibrium',
    name: { lead: 'Equi', alt: 'Librium' },
    host: 'equilibrium.cheminfo.org',
    tagline: 'Chemical equilibria: pH, speciation and titration curves.',
    group: 'basics',
    brand: '#0b5754',
    brandAlt: '#a56600',
    mark: { plate: '#0b5754', accent: '#f2a71b' },
  },
  {
    id: 'polycarp',
    name: { lead: 'Poly', alt: 'Carp' },
    host: 'polycarp.cheminfo.org',
    tagline: 'Predict the microstructure of a radical copolymerisation.',
    group: 'research',
    brand: '#701a75',
    brandAlt: '#4d7c0f',
    mark: { plate: '#701a75', accent: '#a3e635' },
  },
  {
    id: '3d',
    name: { lead: '3d', alt: 'cheminfo', dot: true },
    host: '3d.cheminfo.org',
    tagline: 'Conformers in 3D from a structure you draw.',
    group: 'structures',
    brand: '#155e75',
    brandAlt: '#b45309',
    mark: { plate: '#155e75', accent: '#f97316' },
  },
  {
    id: 'periodic-table',
    name: { lead: 'Periodic', alt: 'Table' },
    host: 'periodic-table.cheminfo.org',
    tagline: 'The periodic table, coloured, plotted and taken apart.',
    group: 'basics',
    brand: '#15803d',
    brandAlt: '#a16207',
    mark: { plate: '#15803d', accent: '#fbbf24' },
  },
  {
    id: 'database',
    name: { lead: 'database', alt: 'cheminfo', dot: true },
    host: 'database.cheminfo.org',
    tagline: 'Query a real chemical dataset in SQL and in Mango.',
    group: 'computing',
    brand: '#7c2d12',
    brandAlt: '#0b6e85',
    mark: { plate: '#7c2d12', accent: '#06b6d4' },
  },
  {
    id: 'chembio',
    // The name splits on itself, chemistry and biology, so it carries no
    // domain.
    name: { lead: 'chem', alt: 'bio', dot: false },
    host: 'chembio.cheminfo.org',
    tagline: 'Natural products, and the organisms they were found in.',
    group: 'research',
    // Moss, the green of the plants most natural products come from, 8.5
    // Oklab units from the nearest lead of the family.
    brand: '#365314',
    // A carotenoid orange answers it, 5.2:1 on white, and is also the plate of
    // the mark.
    brandAlt: '#c2410c',
    // The leaf is a fresh lime, so it reads as a leaf on the orange plate and
    // apart from the white ring at 16 px.
    mark: { plate: '#c2410c', accent: '#a3e635' },
  },
  {
    id: 'wikidata',
    name: { lead: 'wikidata', alt: 'cheminfo', dot: true },
    host: 'wikidata.cheminfo.org',
    tagline: 'The chemistry of Wikipedia’s infoboxes, searchable by structure.',
    group: 'research',
    // A leather-binding brown, the bound encyclopedia, 7.3 Oklab units from the
    // nearest lead of the family (database) and 9.4:1 on white.
    brand: '#5c4033',
    // Wikipedia's own link blue answers it, 5.4:1 on white, so it is also the
    // text half of the wordmark.
    brandAlt: '#3366cc',
    // On the brown plate that blue sits 24.5 apart, under the family's floor,
    // so the link row of the mark takes a lighter blue of the same hue.
    mark: { plate: '#5c4033', accent: '#6b9bf2' },
  },
  {
    id: 'symmetry',
    name: { lead: 'Symme', alt: 'Try' },
    host: 'symmetry.cheminfo.org',
    tagline: 'Find the symmetry of a molecule, a crystal or a pattern.',
    group: 'basics',
    brand: '#9f1239',
    // The gold that carries the apex of the mark sits at 2.2:1 on white, so
    // the second half of the wordmark takes this darkened amber instead.
    brandAlt: '#b45309',
    mark: { plate: '#9f1239', accent: '#f59e0b' },
  },
  {
    id: 'osiris',
    name: { lead: 'osiris', alt: 'cheminfo', dot: true },
    host: 'osiris.cheminfo.org',
    tagline: 'Predicted toxicity risks and properties, one molecule or many.',
    group: 'research',
    brand: '#854d0e',
    // The lapis and the gold are equiluminant — 1.02:1 against each other — so
    // the mark draws the same blue lightened, and this darkened form is what
    // the second half of the wordmark is set in.
    brandAlt: '#1d4ed8',
    mark: { plate: '#854d0e', accent: '#60a5fa' },
  },
  {
    id: 'atoms',
    name: { lead: 'atoms', alt: 'cheminfo', dot: true },
    host: 'atoms.cheminfo.org',
    tagline: 'Electrons, neutrons, Lewis structures and oxidation states.',
    group: 'practice',
    brand: '#b91c1c',
    // The sky the mark's electron is drawn in sits at 2.1:1 on white, so the
    // second half of the wordmark takes this darkened form instead.
    brandAlt: '#0369a1',
    mark: { plate: '#b91c1c', accent: '#38bdf8' },
  },
  {
    id: 'moles',
    name: { lead: 'moles', alt: 'cheminfo', dot: true },
    host: 'moles.cheminfo.org',
    tagline: 'Balance a reaction, and work out its mass composition.',
    group: 'practice',
    brand: '#334155',
    // The amber the mark's loaded pan is drawn in sits at 2.2:1 on white, so
    // the second half of the wordmark takes this darkened form instead.
    brandAlt: '#b45309',
    mark: { plate: '#334155', accent: '#f59e0b' },
  },
  {
    id: 'inorganic',
    name: { lead: 'inorganic', alt: 'cheminfo', dot: true },
    host: 'inorganic.cheminfo.org',
    tagline: 'Name an inorganic compound, and write its formula.',
    group: 'practice',
    brand: '#a3620a',
    // The cyan the mark's named ion is drawn in sits at 1.8:1 on white, so the
    // second half of the wordmark takes this darkened form instead.
    brandAlt: '#0e7490',
    mark: { plate: '#a3620a', accent: '#22d3ee' },
  },
  {
    id: 'slides',
    name: { lead: 'slides', alt: 'cheminfo', dot: true },
    host: 'slides.cheminfo.org',
    tagline:
      'Put a live tool on a slide, from the link its Share button gives.',
    group: 'computing',
    brand: '#c8460d',
    // The blue sits on the white slide of the mark, where it reads at 6.7:1,
    // and is dark enough to set the second half of the wordmark in as well.
    brandAlt: '#1d4ed8',
    mark: { plate: '#c8460d', accent: '#1d4ed8' },
  },
  {
    id: 'vibrations',
    name: { lead: 'vibrations', alt: 'cheminfo', dot: true },
    host: 'vibrations.cheminfo.org',
    tagline: 'IR and Raman spectra computed in the browser.',
    group: 'spectra',
    brand: '#0072b2',
    // The amber of the mark sits at 2.3:1 on white, so the wordmark sets its
    // second half in the darker amber, at 4.9:1.
    brandAlt: '#a16207',
    mark: { plate: '#0072b2', accent: '#e69f00' },
  },
  {
    id: 'draw',
    name: { lead: 'draw', alt: 'cheminfo', dot: true },
    host: 'draw.cheminfo.org',
    tagline: 'Journal-grade structures, in an SVG that keeps the chemistry.',
    group: 'drawing',
    // The ink a structure is printed in.
    brand: '#1f2a44',
    // The red curly arrows are taught in, at 5.9:1 on white.
    brandAlt: '#c0261d',
    // Ink and red on paper: a red nib on the navy stays under 4:1, where on
    // white it reads at 5.9:1.
    mark: { plate: '#ffffff', accent: '#c0261d', edge: '#dfe3e8' },
    // The kinds of its tool's `structure` input, STRUCTURE_KINDS of /host.
    receives: [
      {
        kinds: ['chem.molfile', 'chem.ocl.id', 'chem.smiles'],
        does: 'Draw the structure to journal standards',
      },
      {
        kinds: ['chem.molfile', 'chem.ocl.id', 'chem.smiles'],
        does: 'Cut its bonds into mass fragments, each with its m/z',
        page: '/?workspace=fragmentation',
      },
    ],
  },
  {
    id: 'plate',
    name: { lead: 'plate', alt: 'cheminfo', dot: true },
    host: 'plate.cheminfo.org',
    formerIds: ['tlc'],
    formerHosts: ['tlc.cheminfo.org'],
    tagline: 'Read a TLC plate, a gel or a blot from a photograph.',
    group: 'practice',
    // Permanganate, the violet a TLC plate is so often stained with, and the
    // violet of a Coomassie-stained gel: 15:1 on white.
    brand: '#3b0764',
    // The glow of a fluorescent plate under a 254 nm lamp, and of a DNA gel
    // stained with SYBR Green, sits at 1.6:1 on white, so the wordmark sets its
    // second half in this darker green, at 5:1.
    brandAlt: '#15803d',
    mark: { plate: '#3b0764', accent: '#4ade80' },
  },
  {
    id: 'glassware',
    name: { lead: 'glassware', alt: 'cheminfo', dot: true },
    host: 'glassware.cheminfo.org',
    tagline: 'Assemble lab glassware into a working apparatus, and draw it.',
    group: 'practice',
    // Cobalt glass, 11.4:1 on white and 5.6 Oklab units from the nearest lead
    // of the family (moles).
    brand: '#0d3b66',
    // Phenolphthalein turning pink in the flask, the end point a first lab
    // titrates to. The mark's pink sits at 3.5:1 on white, so the wordmark sets
    // its second half in this darker one, at 6.0:1.
    brandAlt: '#be185d',
    mark: { plate: '#0d3b66', accent: '#ec4899' },
  },
  {
    id: 'write',
    name: { lead: 'write', alt: 'cheminfo', dot: true },
    host: 'write.cheminfo.org',
    tagline:
      'Write documents holding structures, 3D models and plates that open again where they were made.',
    group: 'drawing',
    // Bottle-green ink, 12.2:1 on white and 8.5 Oklab units from the nearest
    // lead of the family.
    brand: '#0b3d2e',
    // A highlighter's yellow marks the mark; the wordmark sets its second half
    // in this darker amber, at 4.9:1 on white.
    brandAlt: '#a16207',
    mark: { plate: '#0b3d2e', accent: '#fde047' },
  },
  {
    id: 'plot',
    name: { lead: 'plot', alt: 'cheminfo', dot: true },
    host: 'plot.cheminfo.org',
    tagline:
      'Plot tables and spectra as charts sized and styled for a journal.',
    group: 'drawing',
    // The blue of the pen a curve is drawn with: 7.9:1 on white, and 10.1
    // Oklab units from isomers and mz, the nearest leads.
    brand: '#0024fc',
    // The orange of millimetre paper's grid answers it, at 5:1 for the name.
    brandAlt: '#b45309',
    // The mark's line takes a brighter amber, so it stands apart from the
    // blue plate at 16 px.
    mark: { plate: '#0024fc', accent: '#fbbf24' },
  },
  {
    id: 'uv-vis',
    name: { lead: 'uv-', alt: 'vis' },
    host: 'uv-vis.cheminfo.org',
    tagline: 'Overlay UV-vis spectra and read off every λmax.',
    group: 'spectra',
    // Permanganate's magenta and copper's cyan: the two coloured solutions a
    // first UV-vis lab measures, and a pair of subtractive primaries. The
    // violets a spectrum would suggest are inchi's, elucidation's and ChemCalc's.
    brand: '#c026d3',
    // The cyan of the mark sits at 1.8:1 on white, so the second half of the
    // wordmark takes the darker cyan, at 5.4:1.
    brandAlt: '#0e7490',
    mark: { plate: '#c026d3', accent: '#22d3ee' },
  },
  {
    id: 'nmr',
    name: { lead: 'nmr', alt: 'cheminfo', dot: true },
    host: 'nmr.cheminfo.org',
    // What nmrium.cheminfo.org saved is read as this site's, and opens on its
    // NMRium page, /nmrium.
    formerIds: ['nmrium'],
    formerHosts: ['nmrium.cheminfo.org'],
    tagline:
      'Process NMR spectra in NMRium, draw pulse sequences, and learn how a spectrum arises.',
    group: 'spectra',
    // A deep wine, 9.7:1 on white and 6.2 Oklab units from the nearest lead of
    // the family (symmetry).
    brand: '#831843',
    // The radio-frequency pulse of the mark, in a blue the wordmark sets its
    // second half in at 6.7:1.
    brandAlt: '#1d4ed8',
    mark: { plate: '#831843', accent: '#60a5fa' },
  },
  {
    id: 'xps',
    name: { lead: 'xps', alt: 'cheminfo', dot: true },
    host: 'xps.cheminfo.org',
    tagline: 'Read, fit and predict X-ray photoelectron spectra.',
    group: 'spectra',
    // Plum, 7.2:1 on white and 8.7 Oklab units from the nearest lead (tex);
    // symmetry has since taken the rose and amber once kept for this site.
    brand: '#97297b',
    // The green an X-ray screen glows. It sits at 1.5:1 on white, so the
    // wordmark sets its second half in this darker green, at 5:1.
    brandAlt: '#4d7c0f',
    mark: { plate: '#97297b', accent: '#a3e635' },
  },
  {
    id: 'cell',
    name: { lead: 'cell', alt: 'cheminfo', dot: true },
    host: 'cell.cheminfo.org',
    // What biodraw.cheminfo.org saved is read as this site's.
    formerIds: ['biodraw'],
    formerHosts: ['biodraw.cheminfo.org'],
    tagline: 'Draw cells and membranes, and snap proteins into them.',
    group: 'drawing',
    // Eosin, the pink a cell's cytoplasm takes in the H&E stain every
    // histology slide is read in: 4.6:1 on white, 7.1 Oklab units from
    // molecules, the nearest pink.
    brand: '#db2777',
    // Haematoxylin, the blue-violet the same stain gives a nucleus, at 9.9:1.
    brandAlt: '#3730a3',
    mark: { plate: '#db2777', accent: '#3730a3' },
  },
  {
    id: 'diagram',
    name: { lead: 'diagram', alt: 'cheminfo', dot: true },
    host: 'diagram.cheminfo.org',
    tagline:
      'Draw flowcharts and block diagrams, with arrows that follow the blocks.',
    group: 'drawing',
    // Coral, the sticky note a block diagram is first laid out on: 5:1 on
    // white, and 7.4 Oklab units from slides, the nearest lead.
    brand: '#b84c59',
    // The cyan of the arrow joining two notes answers it; the name takes the
    // darker cyan, at 5.4:1.
    brandAlt: '#0e7490',
    mark: { plate: '#b84c59', accent: '#67e8f9' },
  },
  {
    id: 'peptide',
    name: { lead: 'peptide', alt: 'cheminfo', dot: true },
    host: 'peptide.cheminfo.org',
    tagline:
      'Learn peptide synthesis, from protecting groups to the solid phase.',
    group: 'practice',
    // Ruhemann's purple, the colour ninhydrin turns a free amine on a resin
    // bead: 8.5:1 on white, and 7.3 Oklab units from spectroscopy, the
    // nearest lead.
    brand: '#563d8f',
    // The resin bead the chain grows on is teal in the mark; the name takes
    // the darker teal, at 5.5:1.
    brandAlt: '#0f766e',
    mark: { plate: '#563d8f', accent: '#2dd4bf' },
  },
  {
    id: 'optics',
    name: { lead: 'optics', alt: 'cheminfo', dot: true },
    host: 'optics.cheminfo.org',
    tagline:
      'Set lenses and mirrors on a bench, and follow the light to its image.',
    group: 'physics',
    // The blue of a lens seen edge on: 7.9:1 on white, and 6.6 Oklab units
    // from 3d, the nearest lead.
    brand: '#2c518e',
    // The red of a laser beam answers it, at 6.5:1; the mark draws its rays
    // in the paler red.
    brandAlt: '#b91c1c',
    mark: { plate: '#2c518e', accent: '#fca5a5' },
  },
  {
    id: 'circuits',
    name: { lead: 'circuits', alt: 'cheminfo', dot: true },
    host: 'circuits.cheminfo.org',
    tagline:
      'Wire batteries, bulbs and resistors, and read what the meters show.',
    group: 'physics',
    // Copper, what every wire is drawn in: 5.8:1 on white, and 6.2 Oklab
    // units from inorganic and from slides, the nearest leads.
    brand: '#a84811',
    // The blue of a current answers it, at 5.9:1; the mark draws the current
    // in the paler blue.
    brandAlt: '#0369a1',
    mark: { plate: '#a84811', accent: '#7dd3fc' },
  },
  {
    id: 'electrochemistry',
    name: { lead: 'electrochemistry', alt: 'cheminfo', dot: true },
    host: 'electrochemistry.cheminfo.org',
    tagline:
      'Build cells and electrolysers, and watch one electrode grow as the other dissolves.',
    group: 'physics',
    // Permanganate violet leads at 4.97:1 on white, 8.6 Oklab units from its
    // nearest leads (elucidation, spectroscopy and chemcalc, all three at 8.6).
    brand: '#8c52cf',
    // Copper answers it at 5.41:1 on white, for the name.
    brandAlt: '#9a5b13',
    // The mark takes a light copper, the hue of the second half (62° against
    // 63°): 37.1 from the violet plate and 21.1 from white, 2.82:1 on the plate.
    mark: { plate: '#8c52cf', accent: '#fcb473' },
  },
  {
    id: 'mechanics',
    name: { lead: 'mechanics', alt: 'cheminfo', dot: true },
    host: 'mechanics.cheminfo.org',
    tagline:
      'Put a block on a slope or over a pulley, and see the forces add up.',
    group: 'physics',
    // Brass, the weights of a mechanics lab: 5.5:1 on white, and 6.7 Oklab
    // units from osiris, the nearest lead.
    brand: '#7b672e',
    // Violet answers it, 31 Oklab units away so the two halves of the name
    // never read as one, at 7:1; the mark draws the block in the paler
    // violet.
    brandAlt: '#7e22ce',
    mark: { plate: '#7b672e', accent: '#d8b4fe' },
  },
];

/** How a link to a site is written, beyond the site itself. */
export interface SiteUrlOptions {
  /**
   * The language the visitor is reading in, carried so the site opens in it
   * rather than in the one it defaults to.
   * @default undefined — the link names no language
   */
  language?: string;
}

/**
 * The address of a site, which is its host over https.
 * @param site - The site being linked to.
 * @param options - See {@link SiteUrlOptions}.
 * @returns The URL to open.
 */
export function siteUrl(
  site: SiteRecord,
  options: SiteUrlOptions = {},
): string {
  return withLanguageParam(`https://${site.host}/`, options.language);
}
