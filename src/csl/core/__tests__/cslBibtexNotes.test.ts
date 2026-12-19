import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('after a comma a note is a list, its date in lower case', () => {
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
    version: '2',
    genre: 'Data set',
    issued: { 'date-parts': [[2022]] },
  };
  const listed = `@misc{glucose,
  title = {Glucose},
  howpublished = {PubChem},
  url = {https://pubchem.ncbi.nlm.nih.gov/compound/5793},
  note = {accessed 2024-05-12},
}
`;

  expect(formatCslBibtex([page], { bibliographyStyle: 'achemso' })).toBe(
    listed,
  );
  expect(formatCslBibtex([page], { bibliographyStyle: 'angew' })).toBe(listed);
  expect(formatCslBibtex([page], { bibliographyStyle: 'rsc' })).toBe(listed);
  expect(formatCslBibtex([page], { bibliographyStyle: 'amsplain' })).toBe(
    String.raw`@misc{glucose,
  title = {Glucose},
  howpublished = {PubChem},
  url = {https://pubchem.ncbi.nlm.nih.gov/compound/5793},
  note = {\url{https://pubchem.ncbi.nlm.nih.gov/compound/5793}, accessed 2024-05-12},
}
`,
  );
  expect(formatCslBibtex([dataset], { bibliographyStyle: 'achemso' })).toBe(
    `@misc{smith2022spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2022},
  note = {{Version 2}, Data set},
}
`,
  );
});

test('a page read on a date written as text says so after its kind', () => {
  const post: CslItem = {
    id: 'post',
    type: 'webpage',
    title: 'Reading a mass spectrum',
    author: [{ family: 'Smith', given: 'John' }],
    genre: 'Blog',
    'container-title': 'Mass matters',
    issued: { 'date-parts': [[2024]] },
    accessed: { raw: 'May 2024' },
  };
  const note: CslItem = {
    id: 'note',
    type: 'post-weblog',
    title: 'Isotopes at a glance',
    author: [{ family: 'Smith', given: 'John' }],
    issued: { 'date-parts': [[2024]] },
    accessed: { literal: 'Spring 2025' },
  };

  expect(formatCslBibtex([post, note])).toBe(
    `@misc{smith2024reading,
  author = {Smith, John},
  title = {Reading a mass spectrum},
  howpublished = {Mass matters},
  year = {2024},
  type = {Blog},
  note = {Accessed May 2024},
}

@misc{smith2024isotopes,
  author = {Smith, John},
  title = {Isotopes at a glance},
  year = {2024},
  note = {Accessed Spring 2025},
}
`,
  );
  expect(formatCslBibtex([post, note], { bibliographyStyle: 'unsrtnat' })).toBe(
    `@misc{smith2024reading,
  author = {Smith, John},
  title = {Reading a mass spectrum},
  howpublished = {Mass matters},
  year = {2024},
  note = {Blog. Accessed May 2024},
}

@misc{smith2024isotopes,
  author = {Smith, John},
  title = {Isotopes at a glance},
  year = {2024},
  note = {Accessed Spring 2025},
}
`,
  );
  expect(formatCslBibtex([post, note], { bibliographyStyle: 'achemso' })).toBe(
    `@misc{smith2024reading,
  author = {Smith, John},
  title = {Reading a mass spectrum},
  howpublished = {Mass matters},
  year = {2024},
  note = {Blog, accessed May 2024},
}

@misc{smith2024isotopes,
  author = {Smith, John},
  title = {Isotopes at a glance},
  year = {2024},
  note = {accessed Spring 2025},
}
`,
  );
});

test('achemso is given the kind of a report it prints a number for', () => {
  const report: CslItem = {
    id: 'report',
    type: 'report',
    number: 'TN-42',
    title: 'Calibration of the 600 MHz spectrometer',
    author: [{ family: 'Weber', given: 'Jonas' }],
    publisher: 'EPFL',
    'publisher-place': 'Lausanne',
    issued: { 'date-parts': [[2022]] },
  };
  const untyped = `@techreport{weber2022calibration,
  author = {Weber, Jonas},
  title = {Calibration of the 600 {MHz} spectrometer},
  year = {2022},
  number = {TN-42},
  institution = {EPFL},
  organization = {EPFL},
  address = {Lausanne},
}
`;

  expect(formatCslBibtex([report], { bibliographyStyle: 'achemso' })).toBe(
    `@techreport{weber2022calibration,
  author = {Weber, Jonas},
  title = {Calibration of the 600 {MHz} spectrometer},
  year = {2022},
  number = {TN-42},
  institution = {EPFL},
  organization = {EPFL},
  address = {Lausanne},
  type = {Technical report},
}
`,
  );
  expect(formatCslBibtex([report], { bibliographyStyle: 'unsrt' })).toBe(
    untyped,
  );
  expect(formatCslBibtex([report])).toBe(untyped);
});
