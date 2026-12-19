import { expect, test } from 'vitest';

import { formatCslBibtex } from '../cslBibtex.ts';
import {
  bareDoi,
  doiAddress,
  notInAnIssue,
  readAddress,
  sameDoi,
} from '../cslBibtexAddress.ts';
import type { CslItem } from '../cslItems.ts';

const SICI = '10.1002/(sici)1521-4095(199807)10:10<797::aid-adma797>3.0.co;2-#';

test('a DOI’s address percent-encodes what would change how it is read', () => {
  expect(doiAddress('10.1021/ci300563h')).toBe(
    'https://doi.org/10.1021/ci300563h',
  );
  expect(doiAddress(SICI)).toBe(
    'https://doi.org/10.1002/(sici)1521-4095(199807)10:10<797::aid-adma797>3.0.co;2-%23',
  );
  expect(doiAddress('10.1000/a b?c%d"e')).toBe(
    'https://doi.org/10.1000/a%20b%3Fc%25d%22e',
  );
  expect(doiAddress('')).toBe('');
  expect(bareDoi(' doi: 10.1021/ci300563h ')).toBe('10.1021/ci300563h');
  expect(bareDoi('https://dx.doi.org/10.1021/ci300563h')).toBe(
    '10.1021/ci300563h',
  );
});

test('an address is the DOI’s own when a resolver or its path ends with it', () => {
  expect(
    sameDoi(
      'https://zenodo.org/doi/10.5281/zenodo.1234567',
      '10.5281/ZENODO.1234567',
    ),
  ).toBe(true);
  expect(
    sameDoi(
      'https://datadryad.org/dataset/doi:10.5061/dryad.x3ffbg7',
      '10.5061/dryad.x3ffbg7',
    ),
  ).toBe(true);
  expect(
    sameDoi('https://pubs.acs.org/doi/10.1021/ci300563h/', '10.1021/ci300563h'),
  ).toBe(true);
  expect(
    sameDoi('https://dx.doi.org/10.1021/CI300563H', '10.1021/ci300563h'),
  ).toBe(true);
  expect(
    sameDoi(
      'https://onlinelibrary.wiley.com/doi/10.1002/(SICI)1521-4095(199807)10:10%3C797::AID-ADMA797%3E3.0.CO;2-%23',
      SICI,
    ),
  ).toBe(true);
  expect(
    sameDoi(
      'https://www.nature.com/articles/s41586-020-2649-2',
      '10.1038/s41586-020-2649-2',
    ),
  ).toBe(false);
  expect(sameDoi('not an address', '10.1021/ci300563h')).toBe(false);
  expect(sameDoi('https://doi.org/10.1021/ci300563h', '')).toBe(false);
});

test('where one address is read it is the DOI’s, else the work’s own', () => {
  expect(
    readAddress({
      id: 'article',
      type: 'article-journal',
      DOI: 'doi:10.1021/ci300563h',
      URL: 'https://pubs.acs.org/doi/abs/10.1021/ci300563h',
    }),
  ).toBe('https://doi.org/10.1021/ci300563h');
  expect(
    readAddress({
      id: 'page',
      type: 'webpage',
      URL: ' https://pubchem.ncbi.nlm.nih.gov/compound/2244 ',
    }),
  ).toBe('https://pubchem.ncbi.nlm.nih.gov/compound/2244');
  expect(readAddress({ id: 'book', type: 'book' })).toBe('');
  expect(
    notInAnIssue({ id: 'online', type: 'article-journal', volume: ' ' }),
  ).toBe(true);
  expect(
    notInAnIssue({ id: 'paged', type: 'article-journal', page: 'e2024' }),
  ).toBe(false);
});

test('a published article keeps no landing page where Nature prints no address', () => {
  const article: CslItem = {
    id: 'article',
    type: 'article-journal',
    title: 'Imaging single molecules with NMR',
    author: [{ family: 'Lindqvist', given: 'Anna K.' }],
    'container-title': 'Nature',
    volume: '585',
    issue: '7825',
    page: '357-362',
    DOI: '10.1234/nature.2649',
    URL: 'https://www.nature.com/articles/nature-2649',
    issued: { 'date-parts': [[2020, 9, 16]] },
  };

  expect(formatCslBibtex([article], { bibliographyStyle: 'naturemag' })).toBe(
    natureEntry(''),
  );
  expect(formatCslBibtex([article], { bibliographyStyle: 'IEEEtran' })).toBe(
    natureEntry('https://doi.org/10.1234/nature.2649'),
  );
  expect(formatCslBibtex([article], { bibliographyStyle: 'unsrtnat' })).toBe(
    natureEntry('https://www.nature.com/articles/nature-2649'),
  );
});

test('a repository’s address ending with the DOI is not written twice', () => {
  const dataset: CslItem = {
    id: 'dataset',
    type: 'dataset',
    title: 'Spectra of amino acids',
    author: [{ family: 'Smith', given: 'John' }],
    publisher: 'Zenodo',
    version: '1.0',
    DOI: '10.5281/ZENODO.1234567',
    URL: 'https://zenodo.org/doi/10.5281/zenodo.1234567',
    issued: { 'date-parts': [[2026, 12, 1]] },
  };
  const head = `@misc{smith2026spectra,
  author = {Smith, John},
  title = {Spectra of amino acids},
  howpublished = {Zenodo},
  year = {2026},
  month = dec,`;

  expect(formatCslBibtex([dataset])).toBe(
    `${head}
  version = {1.0},
  doi = {10.5281/ZENODO.1234567},
}
`,
  );
  expect(
    formatCslBibtex([dataset], { bibliographyStyle: 'elsarticle-num' }),
  ).toBe(
    `${head}
  doi = {10.5281/ZENODO.1234567},
  note = {{Version 1.0}},
}
`,
  );
});

test('a SICI DOI ending with # keeps its # in the address a style links', () => {
  const report: CslItem = {
    id: 'report',
    type: 'report',
    title: 'Thin films',
    author: [{ family: 'Weber', given: 'Jonas' }],
    DOI: SICI,
    issued: { 'date-parts': [[1998, 7]] },
  };
  const head = `@techreport{weber1998thin,
  author = {Weber, Jonas},
  title = {Thin films},
  year = {1998},
  month = jul,`;

  expect(formatCslBibtex([report], { bibliographyStyle: 'unsrtnat' })).toBe(
    String.raw`${head}
  doi = {10.1002/(sici)1521-4095(199807)10:10<797::aid-adma797>3.0.co;2-\#},
  url = {https://doi.org/10.1002/(sici)1521-4095(199807)10:10<797::aid-adma797>3.0.co;2-\%23},
}
`,
  );
  expect(formatCslBibtex([report])).toBe(
    `${head}
  doi = {${SICI}},
}
`,
  );
});

// The entry of the Nature article, with the `url` a style is given, if any.
function natureEntry(url: string): string {
  const link = url === '' ? '' : `\n  url = {${url}},`;
  return `@article{lindqvist2020imaging,
  author = {Lindqvist, Anna K.},
  title = {Imaging single molecules with {NMR}},
  journal = {Nature},
  year = {2020},
  month = sep,
  volume = {585},
  number = {7825},
  pages = {357--362},
  doi = {10.1234/nature.2649},${link}
}
`;
}
