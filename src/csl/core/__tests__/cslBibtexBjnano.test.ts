import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('for bjnano a misc entry is its whole reference, a report one of them', () => {
  const page: CslItem = {
    id: 'glucose',
    type: 'webpage',
    title: 'Glucose',
    'container-title': 'PubChem',
    URL: 'https://pubchem.ncbi.nlm.nih.gov/compound/5793',
    accessed: { 'date-parts': [[2024, 5, 12]] },
  };
  const report: CslItem = {
    id: 'report',
    type: 'report',
    genre: 'Technical note',
    number: 'TN-42',
    title: 'Calibration of the 600 MHz spectrometer',
    author: [{ family: 'Weber', given: 'Jonas' }],
    publisher: 'Institute of Chemical Sciences and Engineering',
    'publisher-place': 'Lausanne',
    issued: { 'date-parts': [[2022, 11, 3]] },
  };
  const thesis: CslItem = {
    id: 'thesis',
    type: 'thesis',
    genre: 'Master’s thesis',
    title: 'Quantification of metabolites by NMR',
    author: [{ family: 'Rossi', given: 'Giulia' }],
    publisher: 'EPFL',
    'publisher-place': 'Lausanne',
    issued: { 'date-parts': [[2021]] },
  };
  const software: CslItem = {
    id: 'code',
    type: 'software',
    title: 'nmr-processing',
    author: [
      { family: 'Smith', given: 'John Peter' },
      {
        family: 'Waals',
        given: 'Johannes Diderik',
        'non-dropping-particle': 'van der',
      },
    ],
    publisher: 'Zenodo',
    version: '2.1.0',
    DOI: '10.5281/zenodo.1234',
    URL: 'https://doi.org/10.5281/zenodo.1234',
    issued: { 'date-parts': [[2022]] },
  };

  expect(
    formatCslBibtex([page, report, thesis, software], {
      bibliographyStyle: 'bjnano',
    }),
  ).toBe(
    String.raw`@misc{glucose,
  title = {Glucose},
  howpublished = {PubChem},
  url = {https://pubchem.ncbi.nlm.nih.gov/compound/5793},
  note = {Glucose. PubChem. \url{https://pubchem.ncbi.nlm.nih.gov/compound/5793} (accessed 2024-05-12).},
}

@misc{weber2022calibration,
  author = {Weber, Jonas},
  title = {Calibration of the 600 {MHz} spectrometer},
  howpublished = {Institute of Chemical Sciences and Engineering},
  year = {2022},
  month = nov,
  address = {Lausanne},
  note = {Weber, J. Calibration of the 600 MHz spectrometer. Institute of Chemical Sciences and Engineering: Lausanne, 2022. {TN-42}. Technical note.},
}

@phdthesis{rossi2021quantification,
  author = {Rossi, Giulia},
  title = {Quantification of metabolites by {NMR}},
  year = {2021},
  school = {EPFL},
  address = {Lausanne},
  type = {Master's thesis},
}

@misc{smith2022nmrprocessing,
  author = {Smith, John Peter and {van der Waals}, Johannes Diderik},
  title = {nmr-processing},
  howpublished = {Zenodo},
  year = {2022},
  doi = {10.5281/zenodo.1234},
  note = {Smith, J.~P.; van der Waals, J.~D. nmr-processing. Zenodo, 2022. {Version 2.1.0}. \url{doi:10.5281/zenodo.1234}.},
}
`,
  );
});

test('for bjnano a place follows its publisher, never a container', () => {
  const survey: CslItem = {
    id: 'survey',
    type: 'report',
    title: 'Annual report',
    'publisher-place': 'London',
    issued: { 'date-parts': [[1999]] },
  };
  const structure: CslItem = {
    id: 'structure',
    type: 'dataset',
    title: 'Crystal structure of caffeine',
    'container-title': 'Cambridge Structural Database',
    publisher: 'CCDC',
    'publisher-place': 'Cambridge',
    issued: { 'date-parts': [[2020]] },
  };

  expect(
    formatCslBibtex([survey, structure], { bibliographyStyle: 'bjnano' }),
  ).toBe(
    `@misc{1999annual,
  title = {Annual report},
  year = {1999},
  address = {London},
  note = {Annual report. London, 1999.},
}

@misc{2020crystal,
  title = {Crystal structure of caffeine},
  howpublished = {Cambridge Structural Database},
  year = {2020},
  publisher = {CCDC},
  address = {Cambridge},
  note = {Crystal structure of caffeine. Cambridge Structural Database; CCDC: Cambridge, 2020.},
}
`,
  );
});

test('for bjnano every note ends with a period, as the entry before it does', () => {
  const review: CslItem = {
    id: 'review',
    type: 'article-journal',
    genre: 'Review',
    title: 'NMR of metabolites',
    author: [{ family: 'Rossi', given: 'Giulia' }],
    'container-title': 'Beilstein Journal of Nanotechnology',
    volume: '5',
    page: '1-10',
    DOI: '10.3762/bjnano.5.1',
    issued: { 'date-parts': [[2014]] },
  };

  expect(formatCslBibtex([review], { bibliographyStyle: 'bjnano' })).toBe(
    `@article{rossi2014nmr,
  author = {Rossi, Giulia},
  title = {{NMR} of metabolites},
  journal = {Beilstein Journal of Nanotechnology},
  year = {2014},
  volume = {5},
  pages = {1--10},
  doi = {10.3762/bjnano.5.1},
  note = {Review.},
}
`,
  );
  expect(formatCslBibtex([review], { bibliographyStyle: 'unsrtnat' })).toBe(
    `@article{rossi2014nmr,
  author = {Rossi, Giulia},
  title = {{NMR} of metabolites},
  journal = {Beilstein Journal of Nanotechnology},
  year = {2014},
  volume = {5},
  pages = {1--10},
  doi = {10.3762/bjnano.5.1},
  note = {Review},
}
`,
  );
});
