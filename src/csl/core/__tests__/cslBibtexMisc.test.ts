import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('a web page keeps its address usable and says when it was read', () => {
  const page: CslItem = {
    id: 'page',
    type: 'webpage',
    title: 'Mass spectrometry calculator',
    author: [{ literal: 'cheminfo' }],
    'container-title': 'ChemCalc',
    URL: 'https://www.chemcalc.org/data_set/~mf?mf=C6H12O6%20H2O#isotopes',
    issued: { 'date-parts': [[2023]] },
    accessed: { 'date-parts': [[2024, 5, 12]] },
  };
  const wiki: CslItem = {
    id: 'wiki',
    type: 'webpage',
    title: 'Hydrogénation',
    URL: 'https://fr.wikipedia.org/wiki/Hydrogénation?q={a b}#Notes',
  };

  expect(formatCslBibtex([page, wiki])).toBe(
    `@misc{cheminfo2023mass,
  author = {{cheminfo}},
  title = {Mass spectrometry calculator},
  howpublished = {ChemCalc},
  year = {2023},
  url = {https://www.chemcalc.org/data_set/~mf?mf=C6H12O6%20H2O#isotopes},
  note = {Accessed 2024-05-12},
}

@misc{hydrogenation,
  title = {Hydrogénation},
  url = {https://fr.wikipedia.org/wiki/Hydrogénation?q=%7Ba%20b%7D#Notes},
}
`,
  );
  expect(formatCslBibtex([page, wiki], { bibliographyStyle: 'unsrtnat' })).toBe(
    String.raw`@misc{cheminfo2023mass,
  author = {{cheminfo}},
  title = {Mass spectrometry calculator},
  howpublished = {ChemCalc},
  year = {2023},
  url = {https://www.chemcalc.org/data_set/~mf?mf=C6H12O6\%20H2O\#isotopes},
  note = {Accessed 2024-05-12},
}

@misc{hydrogenation,
  title = {Hydrogénation},
  url = {https://fr.wikipedia.org/wiki/Hydrog\%C3\%A9nation?q=\%7Ba\%20b\%7D\#Notes},
}
`,
  );
});

test('biber is given the version and the kind of a misc entry, a BibTeX style its note', () => {
  const software: CslItem = {
    id: 'code',
    type: 'software',
    title: 'nmr-processing',
    author: [{ family: 'Smith', given: 'John' }],
    publisher: 'Zenodo',
    version: '2.1.0',
    issued: { 'date-parts': [[2022]] },
  };
  const preprint: CslItem = {
    id: 'pre',
    type: 'article',
    title: 'Water',
    author: [{ family: 'Smith', given: 'John' }],
    'container-title': 'ChemRxiv',
    genre: 'Preprint',
    issued: { 'date-parts': [[2023]] },
  };
  const tagged: CslItem = { ...software, id: 'tagged', version: 'v2.1.0' };

  expect(formatCslBibtex([software, preprint])).toBe(
    `@misc{smith2022nmrprocessing,
  author = {Smith, John},
  title = {nmr-processing},
  howpublished = {Zenodo},
  year = {2022},
  version = {2.1.0},
}

@misc{smith2023water,
  author = {Smith, John},
  title = {Water},
  howpublished = {ChemRxiv},
  year = {2023},
  type = {Preprint},
}
`,
  );
  expect(formatCslBibtex([tagged])).toBe(
    `@misc{smith2022nmrprocessing,
  author = {Smith, John},
  title = {nmr-processing},
  howpublished = {Zenodo},
  year = {2022},
  note = {{v2.1.0}},
}
`,
  );
  expect(
    formatCslBibtex([software, preprint], { bibliographyStyle: 'unsrtnat' }),
  ).toBe(
    `@misc{smith2022nmrprocessing,
  author = {Smith, John},
  title = {nmr-processing},
  howpublished = {Zenodo},
  year = {2022},
  note = {{Version 2.1.0}},
}

@misc{smith2023water,
  author = {Smith, John},
  title = {Water},
  howpublished = {ChemRxiv},
  year = {2023},
  note = {Preprint},
}
`,
  );
});

test('a dataset names its repository once, with its version and its kind', () => {
  const dataset: CslItem = {
    id: 'data',
    type: 'dataset',
    title: 'Spectra of amino acids',
    author: [{ family: 'Smith', given: 'John' }],
    publisher: 'Zenodo',
    version: '2',
    genre: 'Data set',
    issued: { 'date-parts': [[2022]] },
  };

  expect(formatCslBibtex([dataset])).toBe(
    `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  version = {2},
  type = {Data set},
}
`,
  );
  expect(formatCslBibtex([dataset], { bibliographyStyle: 'unsrtnat' })).toBe(
    `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  note = {{Version 2}. Data set},
}
`,
  );
});

test('a patent keeps its number in its note, braced against a change of case', () => {
  const patent: CslItem = {
    id: 'patent',
    type: 'patent',
    title: 'Process for making X',
    author: [{ family: 'Doe', given: 'Jane' }],
    number: 'US 7,123,456 B2',
    issued: { 'date-parts': [[2006, 10, 17]] },
  };

  expect(formatCslBibtex([patent])).toBe(
    `@misc{doe2006process,
  author = {Doe, Jane},
  title = {Process for making {X}},
  year = {2006},
  month = oct,
  note = {{US 7,123,456 B2}},
}
`,
  );
});
