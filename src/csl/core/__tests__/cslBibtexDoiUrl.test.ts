import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('natbib links a thesis and a report by their DOI, which it never prints', () => {
  const report: CslItem = {
    id: 'report',
    type: 'report',
    title: 'Calibration of the 600 MHz spectrometer',
    author: [{ family: 'Weber', given: 'Jonas' }],
    publisher: 'Example Institute',
    number: '42',
    DOI: '10.1234/report.42',
    URL: 'https://doi.org/10.1234/report.42',
    issued: { 'date-parts': [[2022]] },
  };
  const thesis: CslItem = {
    id: 'thesis',
    type: 'thesis',
    title: 'Quantification of metabolites by NMR',
    author: [{ family: 'Rossi', given: 'Giulia' }],
    publisher: 'EPFL',
    DOI: '10.5075/epfl-thesis-1234',
    issued: { 'date-parts': [[2021]] },
  };

  expect(
    formatCslBibtex([report, thesis], { bibliographyStyle: 'unsrtnat' }),
  ).toBe(
    `@techreport{weber2022calibration,
  author = {Weber, Jonas},
  title = {Calibration of the 600 {MHz} spectrometer},
  year = {2022},
  number = {42},
  institution = {Example Institute},
  organization = {Example Institute},
  doi = {10.1234/report.42},
  url = {https://doi.org/10.1234/report.42},
}

@phdthesis{rossi2021quantification,
  author = {Rossi, Giulia},
  title = {Quantification of metabolites by {NMR}},
  year = {2021},
  school = {EPFL},
  doi = {10.5075/epfl-thesis-1234},
  url = {https://doi.org/10.5075/epfl-thesis-1234},
}
`,
  );
});

test('IEEEtran links every article by its DOI, naturemag one not yet in an issue', () => {
  const online: CslItem = {
    id: 'online',
    type: 'article-journal',
    title: 'Fast NMR',
    author: [{ family: 'Lee', given: 'Ann' }],
    'container-title': 'Journal of Magnetic Resonance',
    DOI: '10.1016/j.jmr.2020.1',
    URL: 'https://doi.org/10.1016/j.jmr.2020.1',
    issued: { 'date-parts': [[2020]] },
  };
  const article: CslItem = {
    ...online,
    id: 'article',
    volume: '12',
    page: '1-9',
  };

  expect(formatCslBibtex([article], { bibliographyStyle: 'IEEEtran' })).toBe(
    `@article{lee2020fast,
  author = {Lee, Ann},
  title = {Fast {NMR}},
  journal = {Journal of Magnetic Resonance},
  year = {2020},
  volume = {12},
  pages = {1--9},
  doi = {10.1016/j.jmr.2020.1},
  url = {https://doi.org/10.1016/j.jmr.2020.1},
}
`,
  );
  expect(formatCslBibtex([article], { bibliographyStyle: 'naturemag' })).toBe(
    `@article{lee2020fast,
  author = {Lee, Ann},
  title = {Fast {NMR}},
  journal = {Journal of Magnetic Resonance},
  year = {2020},
  volume = {12},
  pages = {1--9},
  doi = {10.1016/j.jmr.2020.1},
}
`,
  );
  expect(formatCslBibtex([online], { bibliographyStyle: 'naturemag' })).toBe(
    `@article{lee2020fast,
  author = {Lee, Ann},
  title = {Fast {NMR}},
  journal = {Journal of Magnetic Resonance},
  year = {2020},
  doi = {10.1016/j.jmr.2020.1},
  url = {https://doi.org/10.1016/j.jmr.2020.1},
}
`,
  );
});
