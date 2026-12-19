import { expect, test } from 'vitest';

import { bibtexEntryType, bibtexStyle, itemKind } from '../bibtexStyles.ts';
import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('a dissertation from doi.org is a master’s by its degree, dated when approved', () => {
  const master: CslItem = {
    id: 'master',
    type: 'dissertation',
    title: 'Evaluating a distance program in agronomy',
    author: [{ family: 'Moreau', given: 'Claire' }],
    publisher: 'Iowa State University',
    degree: ['Master of Science'],
    DOI: '10.1234/etd.4463',
    URL: 'https://dx.doi.org/10.1234/etd.4463',
    'container-title': [],
    issued: { 'date-parts': [[null]] },
    approved: { 'date-parts': [[2015]] },
  };
  const doctoral: CslItem = {
    id: 'doctoral',
    type: 'dissertation',
    title: 'A contact formulation for multibody railway models',
    author: [{ family: 'Campos', given: 'Paulo' }],
    publisher: 'Universidade de São Paulo',
    DOI: '10.1234/tde.150928',
    issued: { 'date-parts': [[null]] },
    approved: { 'date-parts': [[2018, 11, 8]] },
  };
  const head = `@mastersthesis{moreau2015evaluating,
  author = {Moreau, Claire},
  title = {Evaluating a distance program in agronomy},
  year = {2015},
  school = {Iowa State University},
  doi = {10.1234/etd.4463},`;

  expect(formatCslBibtex([master], { bibliographyStyle: 'unsrtnat' })).toBe(
    `${head}
  url = {https://doi.org/10.1234/etd.4463},
}
`,
  );
  expect(formatCslBibtex([master, doctoral])).toBe(
    `${head}
}

@phdthesis{campos2018contact,
  author = {Campos, Paulo},
  title = {A contact formulation for multibody railway models},
  year = {2018},
  month = nov,
  school = {Universidade de São Paulo},
  doi = {10.1234/tde.150928},
}
`,
  );
});

test('a thesis is a master’s by its genre or its degree, else a PhD thesis', () => {
  const plain = bibtexStyle('plain');

  expect(
    bibtexEntryType(
      { id: 'a', type: 'dissertation', degree: ['Master of Science'] },
      plain,
    ),
  ).toBe('mastersthesis');
  expect(
    bibtexEntryType({ id: 'b', type: 'dissertation', degree: 'MSc' }, plain),
  ).toBe('mastersthesis');
  expect(
    bibtexEntryType({ id: 'c', type: 'thesis', genre: 'M.Sc. thesis' }, plain),
  ).toBe('mastersthesis');
  expect(
    bibtexEntryType(
      { id: 'd', type: 'dissertation', degree: 'Doctor of Philosophy' },
      plain,
    ),
  ).toBe('phdthesis');
  expect(bibtexEntryType({ id: 'e', type: 'thesis' }, plain)).toBe('phdthesis');
  expect(
    bibtexEntryType(
      { id: 'f', type: 'dissertation', degree: 'MSc' },
      bibtexStyle('bjnano'),
    ),
  ).toBe('phdthesis');
});

test('a work posted ahead of review is named by its genre, else by its subtype', () => {
  expect(
    itemKind({ id: 'a', type: 'posted-content', subtype: 'preprint' }),
  ).toBe('Preprint');
  expect(
    itemKind({ id: 'b', type: 'posted-content', subtype: 'working_paper' }),
  ).toBe('Working paper');
  expect(itemKind({ id: 'c', type: 'posted-content', subtype: 'other' })).toBe(
    '',
  );
  expect(
    itemKind({
      id: 'd',
      type: 'posted-content',
      genre: 'Preprint v2',
      subtype: 'preprint',
    }),
  ).toBe('Preprint v2');
  expect(itemKind({ id: 'e', type: 'report', subtype: 'preprint' })).toBe('');
  expect(
    itemKind({ id: 'f', type: 'dissertation', degree: 'Master of Science' }),
  ).toBe('');
});

test('a preprint from doi.org says it is one, never only who published it', () => {
  const preprint: CslItem = {
    id: 'preprint',
    type: 'posted-content',
    subtype: 'preprint',
    title: 'Emission of aggregated dyes',
    author: [{ family: 'Chen', given: 'Li' }],
    publisher: 'American Chemical Society (ACS)',
    'container-title': [],
    DOI: '10.1234/chemrxiv.5rglc',
    URL: 'https://dx.doi.org/10.1234/chemrxiv.5rglc',
    issued: { 'date-parts': [[2023, 9, 4]] },
  };
  const head = `@misc{chen2023emission,
  author = {Chen, Li},
  title = {Emission of aggregated dyes},
  howpublished = {American Chemical Society (ACS)},
  year = {2023},
  month = sep,`;

  expect(formatCslBibtex([preprint])).toBe(
    `${head}
  type = {Preprint},
  doi = {10.1234/chemrxiv.5rglc},
}
`,
  );
  expect(formatCslBibtex([preprint], { bibliographyStyle: 'unsrtnat' })).toBe(
    `${head}
  doi = {10.1234/chemrxiv.5rglc},
  url = {https://doi.org/10.1234/chemrxiv.5rglc},
  note = {Preprint},
}
`,
  );
});

test('an article not yet in an issue is found by its note where no address prints', () => {
  const online: CslItem = {
    id: 'online',
    type: 'article-journal',
    title: 'Catalysis in water',
    author: [{ family: 'Okafor', given: 'Ngozi' }],
    'container-title': 'Journal of the American Chemical Society',
    DOI: '10.1234/jacs.2026.1',
    issued: { 'date-parts': [[2026, 11, 3]] },
  };
  const head = `@article{okafor2026catalysis,
  author = {Okafor, Ngozi},
  title = {Catalysis in water},
  journal = {Journal of the American Chemical Society},
  year = {2026},
  month = nov,`;
  const noted = String.raw`${head}
  doi = {10.1234/jacs.2026.1},
  note = {\url{https://doi.org/10.1234/jacs.2026.1}},
}
`;

  expect(formatCslBibtex([online], { bibliographyStyle: 'plain' })).toBe(noted);
  expect(formatCslBibtex([online], { bibliographyStyle: 'amsplain' })).toBe(
    noted,
  );
  expect(formatCslBibtex([online], { bibliographyStyle: 'apsrev4-2' })).toBe(
    `${head}
  doi = {10.1234/jacs.2026.1},
}
`,
  );
  expect(
    formatCslBibtex([{ ...online, volume: '148', page: '1-9' }], {
      bibliographyStyle: 'plain',
    }),
  ).toBe(
    `${head}
  volume = {148},
  pages = {1--9},
  doi = {10.1234/jacs.2026.1},
}
`,
  );
});

test('where the style prints a comma before a note, the note is a list', () => {
  const page: CslItem = {
    id: 'aspirin',
    type: 'webpage',
    title: 'Aspirin',
    'container-title': 'PubChem',
    URL: 'https://pubchem.ncbi.nlm.nih.gov/compound/2244',
    accessed: { 'date-parts': [[2024, 5, 12]] },
  };
  const head = `@misc{aspirin,
  title = {Aspirin},
  howpublished = {PubChem},
  url = {https://pubchem.ncbi.nlm.nih.gov/compound/2244},`;
  const revtex = String.raw`${head}
  note = {\url{https://pubchem.ncbi.nlm.nih.gov/compound/2244}, accessed 2024-05-12},
}
`;
  const listed = `${head}
  note = {accessed 2024-05-12},
}
`;

  expect(formatCslBibtex([page], { bibliographyStyle: 'apsrev4-2' })).toBe(
    revtex,
  );
  expect(formatCslBibtex([page], { bibliographyStyle: 'aipnum4-2' })).toBe(
    revtex,
  );
  expect(formatCslBibtex([page], { bibliographyStyle: 'IEEEtran' })).toBe(
    listed,
  );
  expect(formatCslBibtex([page], { bibliographyStyle: 'iopart-num' })).toBe(
    listed,
  );
  expect(formatCslBibtex([page], { bibliographyStyle: 'elsarticle-num' })).toBe(
    listed,
  );
});
