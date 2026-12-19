import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('a book carries its edition, publisher, place and ISBN', () => {
  const book: CslItem = {
    id: 'silverstein',
    type: 'book',
    title: 'Spectrometric identification of organic compounds',
    author: [
      { family: 'Silverstein', given: 'Robert M.' },
      { family: 'Webster', given: 'Francis X.' },
      { family: 'Kiemle', given: 'David J.' },
    ],
    edition: '7',
    issued: { 'date-parts': [[2005]] },
    'number-of-pages': '502',
    publisher: 'John Wiley & Sons',
    'publisher-place': 'Hoboken, NJ',
    ISBN: '978-0-471-39362-7',
  };

  expect(formatCslBibtex([book])).toBe(
    String.raw`@book{silverstein2005spectrometric,
  author = {Silverstein, Robert M. and Webster, Francis X. and Kiemle, David J.},
  title = {Spectrometric identification of organic compounds},
  edition = {7},
  year = {2005},
  pagetotal = {502},
  publisher = {John Wiley \& Sons},
  address = {Hoboken, NJ},
  isbn = {978-0-471-39362-7},
}
`,
  );
});

test('a chapter names its book, its editors and its page range', () => {
  const chapter: CslItem = {
    id: 'chapter',
    type: 'chapter',
    title: 'Mass spectrometry of natural products',
    author: [{ family: 'Dupont', given: 'Émile' }],
    editor: [{ family: 'Müller', given: 'Anna' }],
    'container-title': 'Handbook of Analytical Chemistry',
    'collection-title': 'Methods in Chemistry',
    publisher: 'Springer',
    'publisher-place': 'Cham',
    page: '123–130',
    issued: { 'date-parts': [[2019, 3]] },
  };

  expect(formatCslBibtex([chapter])).toBe(
    String.raw`@incollection{dupont2019mass,
  author = {Dupont, {\'{E}}mile},
  editor = {Müller, Anna},
  title = {Mass spectrometry of natural products},
  booktitle = {Handbook of Analytical Chemistry},
  series = {Methods in Chemistry},
  year = {2019},
  month = mar,
  pages = {123--130},
  publisher = {Springer},
  address = {Cham},
}
`,
  );
});

test('a thesis names its school, a report its institution and number', () => {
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
  const report: CslItem = {
    id: 'report',
    type: 'report',
    genre: 'Technical note',
    number: 'TN-42',
    title: 'Calibration of the 600 MHz spectrometer',
    author: [{ family: 'Weber', given: 'Jonas' }],
    publisher: 'Institute of Chemical Sciences and Engineering',
    issued: { 'date-parts': [[2022, 11, 3]] },
  };

  expect(formatCslBibtex([thesis, report])).toBe(
    `@mastersthesis{rossi2021quantification,
  author = {Rossi, Giulia},
  title = {Quantification of metabolites by {NMR}},
  year = {2021},
  school = {EPFL},
  address = {Lausanne},
  type = {Master's thesis},
}

@techreport{weber2022calibration,
  author = {Weber, Jonas},
  title = {Calibration of the 600 {MHz} spectrometer},
  year = {2022},
  month = nov,
  number = {TN-42},
  institution = {Institute of Chemical Sciences and Engineering},
  organization = {Institute of Chemical Sciences and Engineering},
  type = {Technical note},
}
`,
  );
});

test('a conference paper names its proceedings, a PhD thesis its kind', () => {
  const paper: CslItem = {
    id: 'paper',
    type: 'paper-conference',
    title: 'Fast spectra prediction',
    author: [{ family: 'Kim', given: 'Min-jun' }],
    'container-title': 'Proceedings of the 25th Chemometrics Conference',
    publisher: 'ACM',
    'publisher-place': 'New York',
    page: '2623-2631',
    issued: { 'date-parts': [[2019, 7]] },
  };
  const thesis: CslItem = {
    id: 'phd',
    type: 'thesis',
    genre: 'PhD thesis',
    title: 'Automatic assignment of NMR spectra',
    author: [{ family: 'Rossi', given: 'Giulia' }],
    publisher: 'EPFL',
    issued: { 'date-parts': [[2018]] },
  };

  expect(formatCslBibtex([paper, thesis])).toBe(
    `@inproceedings{kim2019fast,
  author = {Kim, Min-jun},
  title = {Fast spectra prediction},
  booktitle = {Proceedings of the 25th Chemometrics Conference},
  year = {2019},
  month = jul,
  pages = {2623--2631},
  publisher = {ACM},
  address = {New York},
}

@phdthesis{rossi2018automatic,
  author = {Rossi, Giulia},
  title = {Automatic assignment of {NMR} spectra},
  year = {2018},
  school = {EPFL},
  type = {{PhD} thesis},
}
`,
  );
});
