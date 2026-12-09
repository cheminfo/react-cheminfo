/** One borrowed work a site credits. */
export interface CreditEntry {
  /** How a site names the work in its own list. */
  id: string;
  /** What the work is called, spelled the way its authors spell it. */
  name: string;
  /** Where the work lives. */
  href: string;
  /** What it does for the site, in one line. */
  description: string;
  /**
   * Licence it is distributed under.
   * @default undefined — the work carries no licence of its own here
   */
  license?: string;
  /**
   * Whether the family maintains it, which puts it first under Built on.
   * @default false
   */
  own?: boolean;
  /**
   * Its name on npm, when that is not its id: the package a build lists under
   * this name is then not written a second time.
   * @default the id
   */
  packageName?: string;
}

/** An id the registry answers to. */
export type CreditId = (typeof CREDITS)[number]['id'];

/**
 * The borrowed works a site names, in the order it names them.
 *
 * An About dialog lists what the page stands on. The registry is the one place
 * a work is named, so every site credits it to the same organisation.
 * @param ids - Which works to list, in display order.
 * @returns The entries, in that order.
 * @throws {Error} When an id is not in the registry: a credits list that
 *   silently drops a work credits nobody.
 */
export function credits(ids: readonly CreditId[]): CreditEntry[] {
  const listed: CreditEntry[] = [];
  for (const id of ids) {
    const entry = creditOf(id);
    if (entry === undefined) {
      throw new Error(`unknown credit: ${id}`);
    }
    listed.push(entry);
  }
  return listed;
}

/**
 * One borrowed work of the registry, for a site checking whether it holds one.
 * @param id - Which work.
 * @returns Its entry, or `undefined` when the registry does not hold it.
 */
export function creditOf(id: string): CreditEntry | undefined {
  return CREDITS.find((candidate) => candidate.id === id);
}

/**
 * Every work our sites borrow, with the organisation that actually publishes
 * it — checked against the package each site installs, not against habit.
 */
export const CREDITS = [
  {
    id: 'openbabel',
    name: 'Open Babel',
    href: 'https://openbabel.org/',
    description:
      'reads and writes the chemical file formats, and does the conversion itself.',
    license: 'GPL-2.0',
  },
  {
    id: 'openchemlib',
    name: 'OpenChemLib',
    href: 'https://www.npmjs.com/package/openchemlib',
    own: true,
    description:
      'reads and writes structures, and computes their properties in the browser.',
    license: 'BSD-3-Clause',
  },
  {
    id: 'openchemlib-utils',
    name: 'openchemlib-utils',
    href: 'https://www.npmjs.com/package/openchemlib-utils',
    own: true,
    description: 'the structure helpers built on top of OpenChemLib.',
    license: 'MIT',
  },
  {
    id: 'openchemlib-sqlite',
    name: 'openchemlib-sqlite',
    href: 'https://www.npmjs.com/package/openchemlib-sqlite',
    own: true,
    description: 'the substructure and similarity search, inside SQLite.',
    license: 'MIT',
  },
  {
    id: 'openchemlib-search-wasm',
    name: 'openchemlib-search-wasm',
    href: 'https://www.npmjs.com/package/openchemlib-search-wasm',
    own: true,
    description:
      'the functional-group keys of every structure, and the dictionary that names them.',
    license: 'BSD-3-Clause',
  },
  {
    id: 'chemcaption',
    name: 'ChemCaption',
    href: 'https://github.com/lamalab-org/chem-caption',
    description:
      'definitions of functional groups, adapted in the function-key dictionary.',
    license: 'MIT',
  },
  {
    id: 'accfg',
    name: 'AccFG',
    href: 'https://github.com/xuanliugit/AccFG',
    description:
      'definitions of functional groups, adapted in the function-key dictionary.',
    license: 'MIT',
  },
  {
    id: 'medchem',
    name: 'medchem',
    href: 'https://github.com/datamol-io/medchem',
    description:
      'definitions of functional groups, adapted in the function-key dictionary.',
    license: 'Apache-2.0',
  },
  {
    id: 'rdkit',
    name: 'RDKit',
    href: 'https://github.com/rdkit/rdkit',
    description:
      'definitions of functional groups, and the reference every key was checked against.',
    license: 'BSD-3-Clause',
  },
  {
    id: 'osiris-property-explorer',
    name: 'OSIRIS Property Explorer',
    href: 'https://www.organic-chemistry.org/prog/peo/',
    description:
      'the original toxicity and property predictions, by Thomas Sander at Actelion, now Idorsia.',
  },
  {
    id: 'react-ocl',
    name: 'react-ocl',
    href: 'https://www.npmjs.com/package/react-ocl',
    own: true,
    description: 'the structure editor you draw in, and the 2D renderer.',
    license: 'MIT',
  },
  {
    id: 'react-mf',
    name: 'react-mf',
    href: 'https://www.npmjs.com/package/react-mf',
    own: true,
    description:
      'typesets a molecular formula, subscripts, isotopes and charges included.',
    license: 'MIT',
  },
  {
    id: 'mass-tools',
    name: 'mass-tools',
    href: 'https://www.npmjs.com/package/mass-tools',
    own: true,
    description:
      'parses molecular formulas and computes masses and isotopic distributions.',
    license: 'MIT',
  },
  {
    id: 'chem-equilibrium',
    name: 'chem-equilibrium',
    href: 'https://www.npmjs.com/package/chem-equilibrium',
    own: true,
    description:
      'builds the mass-balance system of a solution and finds its root.',
    license: 'MIT',
  },
  {
    id: 'ml-matrix',
    name: 'ml-matrix',
    href: 'https://www.npmjs.com/package/ml-matrix',
    own: true,
    description: 'the linear algebra behind the numbers on the page.',
    license: 'MIT',
  },
  {
    id: 'ml-xsadd',
    name: 'ml-xsadd',
    href: 'https://www.npmjs.com/package/ml-xsadd',
    own: true,
    description: 'the seeded generator a reproducible series is drawn from.',
    license: 'MIT',
  },
  {
    id: 'cif-to-json',
    name: 'cif-to-json',
    href: 'https://www.npmjs.com/package/cif-to-json',
    own: true,
    description: 'the reader that turns a crystallographic file into data.',
    license: 'MIT',
  },
  {
    id: 'ml-spectra-processing',
    name: 'ml-spectra-processing',
    href: 'https://www.npmjs.com/package/ml-spectra-processing',
    own: true,
    description: 'the array and spectrum operations the data goes through.',
    license: 'MIT',
  },
  {
    id: 'ml-distance',
    name: 'ml-distance',
    href: 'https://www.npmjs.com/package/ml-distance',
    own: true,
    description:
      'the distance and similarity measures spectra are compared by.',
    license: 'MIT',
  },
  {
    id: 'spectrum-generator',
    name: 'spectrum-generator',
    href: 'https://www.npmjs.com/package/spectrum-generator',
    own: true,
    description: 'turns a list of bands into a broadened spectrum.',
    license: 'MIT',
  },
  {
    id: 'ir-spectrum',
    name: 'ir-spectrum',
    href: 'https://www.npmjs.com/package/ir-spectrum',
    own: true,
    description: 'reads infrared spectra from JCAMP-DX, SPC and text files.',
    license: 'MIT',
  },
  {
    id: 'raman-spectrum',
    name: 'raman-spectrum',
    href: 'https://www.npmjs.com/package/raman-spectrum',
    own: true,
    description: 'reads Raman spectra, Renishaw WDF files included.',
    license: 'MIT',
  },
  {
    id: 'uv-spectrum',
    name: 'uv-spectrum',
    href: 'https://www.npmjs.com/package/uv-spectrum',
    own: true,
    description:
      'reads UV-vis spectra from JCAMP-DX, SPC, PerkinElmer SP, Cary and text files.',
    license: 'MIT',
  },
  {
    id: 'xps-analysis',
    name: 'xps-analysis',
    href: 'https://www.npmjs.com/package/xps-analysis',
    own: true,
    description:
      'reads VAMAS files, and the regions and components CasaXPS writes into them.',
    license: 'MIT',
  },
  {
    id: 'spc-parser',
    name: 'spc-parser',
    href: 'https://www.npmjs.com/package/spc-parser',
    own: true,
    description:
      'reads the SPC files of Thermo Galactic GRAMS, Shimadzu and PerkinElmer.',
    license: 'MIT',
  },
  {
    id: 'common-spectrum',
    name: 'common-spectrum',
    href: 'https://www.npmjs.com/package/common-spectrum',
    own: true,
    description: 'holds a spectrum with its variables, and picks its peaks.',
    license: 'MIT',
  },
  {
    id: 'ms-spectrum',
    name: 'ms-spectrum',
    href: 'https://www.npmjs.com/package/ms-spectrum',
    own: true,
    description:
      'tells a profile from a peak table, picks the peaks and establishes their charges.',
    license: 'MIT',
  },
  {
    id: 'ml-gsd',
    name: 'ml-gsd',
    href: 'https://www.npmjs.com/package/ml-gsd',
    own: true,
    description: 'finds the peaks of a continuous spectrum, and their widths.',
    license: 'MIT',
  },
  {
    id: 'jcampconverter',
    name: 'jcampconverter',
    href: 'https://www.npmjs.com/package/jcampconverter',
    own: true,
    description: 'reads JCAMP-DX files.',
    license: 'CC-BY-NC-SA-4.0',
  },
  {
    id: 'xy-parser',
    name: 'xy-parser',
    href: 'https://www.npmjs.com/package/xy-parser',
    own: true,
    description: 'reads two columns of numbers out of any text file.',
    license: 'MIT',
  },
  {
    id: 'convert-to-jcamp',
    name: 'convert-to-jcamp',
    href: 'https://www.npmjs.com/package/convert-to-jcamp',
    own: true,
    description: 'writes spectra back out as JCAMP-DX.',
    license: 'MIT',
  },
  {
    id: 'occ',
    name: 'OCC',
    href: 'https://github.com/peterspackman/occ',
    packageName: '@peterspackman/occjs',
    description:
      'the GFN2-xTB implementation the refined geometries and energies come from.',
    license: 'GPL-3.0',
  },
  {
    id: 'xtb',
    name: 'xtb',
    href: 'https://github.com/grimme-lab/xtb',
    description:
      'the reference GFN2-xTB program of the Grimme group, which the results are checked against.',
    license: 'LGPL-3.0-or-later',
  },
  {
    id: 'xtb-wasm',
    name: 'xtb-wasm',
    href: 'https://www.npmjs.com/package/xtb-wasm',
    own: true,
    description:
      'GFN2-xTB compiled to WebAssembly, driven from a pool of web workers.',
    license: 'GPL-3.0-or-later',
  },
  {
    id: 'ase',
    name: 'ASE',
    href: 'https://gitlab.com/ase/ase',
    description:
      'the bond-polarizability Raman model and its parameter tables, from the Atomic Simulation Environment.',
    license: 'LGPL-2.1-or-later',
  },
  {
    id: 'xtbservice',
    name: 'xtbservice',
    href: 'https://github.com/cheminfo-py/xtbservice',
    own: true,
    description:
      'the curated teaching collections of molecules, and the guided tour through them.',
    license: 'MIT',
  },
  {
    id: 'molstar',
    name: 'Mol*',
    href: 'https://molstar.org/',
    description: 'the 3D viewer, its representations and its surfaces.',
    license: 'MIT',
  },
  {
    // The viewer is MIT; the core and plugins that read and process the
    // spectra (@zakodium/nmrium-core, -core-plugins) are CC-BY-NC-SA-4.0.
    id: 'nmrium',
    name: 'NMRium',
    href: 'https://www.nmrium.com/',
    own: true,
    description:
      'displays and processes the NMR spectra, read from their original files.',
    license: 'MIT AND CC-BY-NC-SA-4.0',
  },
  {
    // 22.x publishes no repository URL, so its npm page stands for it.
    id: 'nmr-processing',
    name: 'nmr-processing',
    href: 'https://www.npmjs.com/package/nmr-processing',
    own: true,
    description:
      'simulates NMR spectra from chemical shifts and coupling constants.',
    license: 'CC-BY-NC-SA-4.0',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    href: 'https://blueprintjs.com/',
    packageName: '@blueprintjs/core',
    description:
      'the interface components — cards, dialogs, inputs, tables and tags.',
    license: 'Apache-2.0',
  },
  {
    id: 'react-science',
    name: 'react-science',
    href: 'https://www.npmjs.com/package/react-science',
    own: true,
    description:
      'the scientific application shell this family of sites shares.',
    license: 'MIT',
  },
  {
    id: 'react-cheminfo',
    name: 'react-cheminfo',
    href: 'https://www.npmjs.com/package/react-cheminfo',
    own: true,
    description: 'the shared chrome and conventions of the cheminfo sites.',
    license: 'MIT',
  },
  {
    id: 'cheminfo-font',
    name: 'cheminfo-font',
    href: 'https://www.npmjs.com/package/cheminfo-font',
    own: true,
    description: 'the chemistry glyphs the toolbars are drawn with.',
    license: 'CC-BY-4.0',
  },
  {
    id: 'react-visualizer',
    name: 'react-visualizer',
    href: 'https://www.npmjs.com/package/react-visualizer',
    own: true,
    description: 'writes the page a visualizer view runs in.',
    license: 'MIT',
  },
  {
    id: 'nivo',
    name: 'nivo',
    href: 'https://nivo.rocks/',
    packageName: '@nivo/core',
    description: 'draws the charts — the curves, the diagrams and the axes.',
    license: 'MIT',
  },
  {
    id: 'react-plot',
    name: 'react-plot',
    href: 'https://www.npmjs.com/package/react-plot',
    own: true,
    description: 'the SVG plots a spectrum is drawn and zoomed in.',
    license: 'MIT',
  },
  {
    id: 'mathjax',
    name: 'MathJax',
    href: 'https://www.mathjax.org/',
    description: 'typesets the mathematics, from LaTeX to what you read.',
    license: 'Apache-2.0',
  },
  {
    id: 'lexical',
    name: 'Lexical',
    href: 'https://lexical.dev/',
    description: 'the editor a written page is composed and stored in.',
    license: 'MIT',
  },
  {
    id: 'katex',
    name: 'KaTeX',
    href: 'https://katex.org/',
    description: 'typesets the mathematics inside a written page.',
    license: 'MIT',
  },
  {
    id: 'dnd-kit',
    name: 'dnd kit',
    href: 'https://dndkit.com/',
    packageName: '@dnd-kit/core',
    description: 'the dragging that arranges things into an order.',
    license: 'MIT',
  },
  {
    id: 'react-roi',
    name: 'react-roi',
    href: 'https://www.npmjs.com/package/react-roi',
    own: true,
    description: 'the box a region of an image is drawn with.',
    license: 'MIT',
  },
  {
    id: 'image-js',
    name: 'image-js',
    href: 'https://www.npmjs.com/package/image-js',
    own: true,
    description:
      'processes the images, and finds and measures the objects in them.',
    license: 'MIT',
  },
  {
    id: 'tiff',
    name: 'tiff',
    href: 'https://www.npmjs.com/package/tiff',
    own: true,
    description: 'reads TIFF files, stacks and metadata included.',
    license: 'MIT',
  },
  {
    id: 'fast-png',
    name: 'fast-png',
    href: 'https://www.npmjs.com/package/fast-png',
    own: true,
    description: 'reads and writes PNG files, animated ones included.',
    license: 'MIT',
  },
  {
    id: 'dagre',
    name: 'dagre',
    href: 'https://github.com/dagrejs/dagre',
    packageName: '@dagrejs/dagre',
    description: 'lays out a graph in ranks, so its arrows all point one way.',
    license: 'MIT',
  },
  {
    id: 'culori',
    name: 'culori',
    href: 'https://github.com/Evercoder/culori',
    packageName: 'culori',
    description:
      'converts the colours picked in OKLCH into the sRGB a screen paints.',
    license: 'MIT',
  },
  {
    id: 'zod',
    name: 'Zod',
    href: 'https://zod.dev/',
    description: 'the schemas settings and saved files are checked against.',
    license: 'MIT',
  },
  {
    // Reached through @zakodium/pdnd-esm, which re-exports it as ES modules.
    id: 'pragmatic-drag-and-drop',
    name: 'Pragmatic drag and drop',
    href: 'https://atlassian.design/components/pragmatic-drag-and-drop/',
    packageName: '@atlaskit/pragmatic-drag-and-drop',
    description: 'the dragging that puts the rows of a list in order.',
    license: 'Apache-2.0',
  },
  {
    id: 'mediabunny',
    name: 'Mediabunny',
    href: 'https://mediabunny.dev/',
    description: 'reads movies frame by frame, decoded by the browser.',
    license: 'MPL-2.0',
  },
  {
    id: 'onnxruntime-web',
    name: 'ONNX Runtime Web',
    href: 'https://onnxruntime.ai/',
    description:
      'runs the neural networks in the page, on WebGPU or WebAssembly.',
    license: 'MIT',
  },
  {
    // The code is MIT; the weights a site downloads, ViT-T LM among them, are
    // CC-BY-4.0.
    id: 'micro-sam',
    name: 'Segment Anything for Microscopy',
    href: 'https://github.com/computational-cell-analytics/micro-sam',
    description:
      'the light-microscopy model that outlines a cell from a click.',
    license: 'MIT AND CC-BY-4.0',
  },
  {
    id: 'slimsam',
    name: 'SlimSAM',
    href: 'https://github.com/czg1225/SlimSAM',
    description:
      'the small general model that outlines any object from a click.',
    license: 'Apache-2.0',
  },
  {
    id: 'particle-outlines',
    name: 'particle-outlines',
    href: 'https://git.fat.bb8.dev/cheminfo/particle-outlines',
    own: true,
    packageName: '@cheminfo/particle-outlines',
    description:
      'reads an electron micrograph with a network, tile by tile, and measures the outlines it draws.',
    license: 'MIT',
  },
  {
    id: 'particle-outlines-network',
    name: 'particle-outlines-network',
    href: 'https://git.fat.bb8.dev/cheminfo/particle-outlines',
    own: true,
    packageName: '@cheminfo/particle-outlines-network',
    description:
      'the network that draws the whole outline of every particle in an electron micrograph, also where they lie over each other.',
    license: 'CC-BY-4.0',
  },
  {
    id: 'rbush',
    name: 'RBush',
    href: 'https://github.com/mourner/rbush',
    packageName: 'rbush',
    description:
      'the spatial index that finds which outlines lie near each other.',
    license: 'MIT',
  },
  {
    id: 'arraybuffer-xml-parser',
    name: 'arraybuffer-xml-parser',
    href: 'https://www.npmjs.com/package/arraybuffer-xml-parser',
    own: true,
    description:
      'reads the XML a file carries, such as the metadata of an OME-TIFF.',
    license: 'MIT',
  },
  {
    id: 'file-collection',
    name: 'file-collection',
    href: 'https://www.npmjs.com/package/file-collection',
    own: true,
    description: 'the reader that takes dropped files, folders and archives.',
    license: 'MIT',
  },
  {
    id: 'zip-js',
    name: 'zip.js',
    href: 'https://github.com/gildas-lormeau/zip.js',
    packageName: '@zip.js/zip.js',
    description: 'the ZIP archives that are read and written in the browser.',
    license: 'BSD-3-Clause',
  },
  {
    // By Volodymyr Baydalka, published from his docxjs repository.
    id: 'docx-preview',
    name: 'docx-preview',
    href: 'https://github.com/VolodymyrBaydalka/docxjs',
    description: 'shows a Word document in the page, laid out as it prints.',
    license: 'Apache-2.0',
  },
  {
    // By Frank Bennett; the processor Zotero runs.
    id: 'citeproc',
    name: 'citeproc-js',
    href: 'https://citeproc-js.readthedocs.io/',
    packageName: 'citeproc',
    description: 'formats citations and reference lists in a journal’s style.',
    license: 'CPAL-1.0 OR AGPL-1.0',
  },
  {
    // The styles are written by their contributors, each named in its file.
    id: 'csl-styles',
    name: 'Citation Style Language styles',
    href: 'https://citationstyles.org/',
    description: 'how each journal writes its references, as Zotero uses it.',
    license: 'CC-BY-SA-3.0',
  },
  {
    // By catamphetamine.
    id: 'read-excel-file',
    name: 'read-excel-file',
    href: 'https://gitlab.com/catamphetamine/read-excel-file',
    description: 'reads the sheets of an Excel workbook into rows.',
    license: 'MIT',
  },
  {
    id: 'preact-signals',
    name: 'Preact Signals',
    href: 'https://preactjs.com/guide/v10/signals/',
    packageName: '@preact/signals-react',
    description: 'the state the pages read, without a store around it.',
    license: 'MIT',
  },
  {
    id: 'fastify',
    name: 'Fastify',
    href: 'https://fastify.dev/',
    description: 'the server that answers the API and serves the page.',
    license: 'MIT',
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    href: 'https://sqlite.org/',
    description: 'the database, one file, read through the Node built-in.',
    license: 'Public domain',
  },
  {
    id: 'sqlite-wasm',
    name: 'SQLite Wasm',
    href: 'https://sqlite.org/wasm/',
    description: 'runs the same engine in the page, compiled to WebAssembly.',
    license: 'Public domain',
  },
  {
    id: 'pouchdb',
    name: 'PouchDB',
    href: 'https://pouchdb.com/',
    description: 'answers Mango selectors the way CouchDB answers them.',
    license: 'Apache-2.0',
  },
  {
    id: 'chemexper',
    name: 'ChemExper',
    href: 'https://www.chemexper.com/',
    description: 'the catalogue the compounds and their spectra come from.',
  },
  {
    id: 'qm9',
    name: 'QM9',
    href: 'https://doi.org/10.1038/sdata.2014.22',
    description:
      'the small organic molecules whose core-level binding energies were computed.',
  },
  {
    id: 'xps-of-polymers',
    name: 'The XPS of Polymers Database',
    href: 'https://www.surfacespectra.com/',
    description:
      'the measured polymer spectra, by G. Beamson and D. Briggs, SurfaceSpectra.',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    href: 'https://en.wikipedia.org/',
    description:
      'the articles, and the Chembox and Drugbox infoboxes every value is read from.',
    license: 'CC-BY-SA-4.0',
  },
  {
    id: 'wikidata',
    name: 'Wikidata',
    href: 'https://www.wikidata.org/',
    description:
      'the name of every compound in every language, and its article in each Wikipedia.',
    license: 'CC0-1.0',
  },
  {
    id: 'pubchem',
    name: 'PubChem',
    href: 'https://pubchem.ncbi.nlm.nih.gov/',
    description:
      'the identifier, the names and the synonyms each compound is linked to.',
  },
  {
    id: 'rxno',
    name: 'Name Reaction Ontology (RXNO)',
    href: 'https://github.com/rsc-ontologies/rxno',
    description:
      'the name, the other names and the definition of each named reaction.',
    license: 'CC-BY-4.0',
  },
  {
    id: 'country-flag-icons',
    name: 'country-flag-icons',
    href: 'https://gitlab.com/catamphetamine/country-flag-icons',
    description: 'the flag each language is picked by.',
    license: 'MIT',
  },
  {
    id: 'wtf-wikipedia',
    name: 'wtf_wikipedia',
    href: 'https://github.com/spencermountain/wtf_wikipedia',
    description:
      'reads the wikitext of an article and its templates into plain values.',
    license: 'MIT',
  },
  {
    id: 'react',
    name: 'React',
    href: 'https://react.dev/',
    description: 'the component model the pages are written in.',
    license: 'MIT',
  },
  {
    id: 'vite',
    name: 'Vite',
    href: 'https://vite.dev/',
    description: 'builds and serves the static site.',
    license: 'MIT',
  },
  {
    id: 'eslint-config-zakodium',
    name: 'eslint-config-zakodium',
    href: 'https://www.npmjs.com/package/eslint-config-zakodium',
    own: true,
    description: 'the lint rules the code is checked against.',
    license: 'MIT',
  },
  {
    id: 'zakodium-tsconfig',
    name: '@zakodium/tsconfig',
    href: 'https://www.npmjs.com/package/@zakodium/tsconfig',
    packageName: '@zakodium/tsconfig',
    own: true,
    description: 'the strict TypeScript settings the code is compiled with.',
    license: 'MIT',
  },
] as const satisfies readonly CreditEntry[];
