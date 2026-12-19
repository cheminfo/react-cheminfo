import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

const page: CslItem = {
  id: 'glucose',
  type: 'webpage',
  title: 'Glucose',
  'container-title': 'PubChem',
  URL: 'https://pubchem.ncbi.nlm.nih.gov/compound/5793',
  accessed: { 'date-parts': [[2024, 5, 12]] },
};

const dataset: CslItem = {
  id: 'data',
  type: 'dataset',
  title: 'Spectra of amino acids',
  author: [{ family: 'Smith', given: 'John' }],
  publisher: 'Zenodo',
  DOI: '10.5281/zenodo.123456',
  issued: { 'date-parts': [[2022]] },
};

const linked = `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.123456},
  url = {https://doi.org/10.5281/zenodo.123456},
}
`;

test('a style printing no address on a misc entry finds it in the note', () => {
  const noted = String.raw`@misc{glucose,
  title = {Glucose},
  howpublished = {PubChem},
  url = {https://pubchem.ncbi.nlm.nih.gov/compound/5793},
  note = {\url{https://pubchem.ncbi.nlm.nih.gov/compound/5793}. Accessed 2024-05-12},
}

@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.123456},
  note = {\url{https://doi.org/10.5281/zenodo.123456}},
}
`;

  expect(formatCslBibtex([page, dataset], { bibliographyStyle: 'unsrt' })).toBe(
    noted,
  );
  expect(formatCslBibtex([page, dataset], { bibliographyStyle: 'plain' })).toBe(
    noted,
  );
});

test('a style printing a URL and no DOI is given the DOI’s address', () => {
  expect(formatCslBibtex([dataset], { bibliographyStyle: 'unsrtnat' })).toBe(
    linked,
  );
  expect(formatCslBibtex([dataset], { bibliographyStyle: 'plainnat' })).toBe(
    linked,
  );
  expect(formatCslBibtex([dataset], { bibliographyStyle: 'achemso' })).toBe(
    linked,
  );
  expect(formatCslBibtex([dataset])).toBe(
    `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.123456},
}
`,
  );
});

test('where one address is printed it is the DOI’s, never the landing page', () => {
  const landing: CslItem = {
    ...dataset,
    URL: 'https://zenodo.org/records/123456',
  };

  expect(formatCslBibtex([landing], { bibliographyStyle: 'unsrtnat' })).toBe(
    linked,
  );
  expect(formatCslBibtex([landing], { bibliographyStyle: 'achemso' })).toBe(
    linked,
  );
  expect(formatCslBibtex([landing], { bibliographyStyle: 'unsrt' })).toBe(
    String.raw`@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.123456},
  url = {https://zenodo.org/records/123456},
  note = {\url{https://doi.org/10.5281/zenodo.123456}},
}
`,
  );
  expect(formatCslBibtex([landing])).toBe(
    `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.123456},
  url = {https://zenodo.org/records/123456},
}
`,
  );
});

test('a BibTeX style, known or not, is given an edition as an ordinal', () => {
  const book: CslItem = {
    id: 'book',
    type: 'book',
    title: 'Organic chemistry',
    author: [{ family: 'Clayden', given: 'Jonathan' }],
    edition: '2',
    publisher: 'Oxford University Press',
    issued: { 'date-parts': [[2012]] },
  };
  const ordinal = `@book{clayden2012organic,
  author = {Clayden, Jonathan},
  title = {Organic chemistry},
  edition = {2nd},
  year = {2012},
  publisher = {Oxford University Press},
}
`;

  expect(formatCslBibtex([book], { bibliographyStyle: 'unsrt' })).toBe(ordinal);
  expect(formatCslBibtex([book], { bibliographyStyle: 'mystyle' })).toBe(
    ordinal,
  );
  expect(
    formatCslBibtex([{ ...book, edition: 'Second edition' }], {
      bibliographyStyle: 'unsrtnat',
    }),
  ).toBe(ordinal);
  expect(formatCslBibtex([book])).toBe(
    `@book{clayden2012organic,
  author = {Clayden, Jonathan},
  title = {Organic chemistry},
  edition = {2},
  year = {2012},
  publisher = {Oxford University Press},
}
`,
  );
});
