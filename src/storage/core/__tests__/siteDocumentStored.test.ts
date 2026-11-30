import { expect, test } from 'vitest';

import { readSiteDocument, writeSiteDocument } from '../siteDocument.ts';

import { readLayout } from './archiveLayout.ts';

// The first bytes of a PNG, which deflate has nothing left to take from.
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7]);

test('a document writes each of its files as the site marks it, data and attachments alike, and reads them back as given', async () => {
  const archive = await writeSiteDocument(
    {
      data: [
        { path: 'cells.image.svg', content: '<svg/>' },
        { path: 'images/a/cells.png', content: new Blob([PNG]), stored: true },
        { path: 'images/b/notes.txt', content: 'notes', stored: false },
      ],
      attachments: [
        { path: 'workflow.json', content: '{"steps":[]}' },
        { path: 'frames/1.png', content: PNG, stored: true },
      ],
    },
    { site: 'image', date: new Date('2026-11-30T08:00:00Z') },
  );

  const layout = await readLayout(archive);

  expect(layout.inOrder).toBe(true);
  expect(
    layout.entries.map(({ path, method, size }) => [path, method, size]),
  ).toStrictEqual([
    ['manifest.json', 8, 258],
    ['cells.image.svg', 8, 6],
    ['images/a/cells.png', 0, 9],
    ['images/b/notes.txt', 8, 5],
    ['files/workflow.json', 8, 12],
    ['files/frames/1.png', 0, 9],
  ]);

  const document = await readSiteDocument(archive, 'image');

  expect(
    document.data.map(({ path, bytes }) => [path, [...bytes]]),
  ).toStrictEqual([
    ['cells.image.svg', [...new TextEncoder().encode('<svg/>')]],
    ['images/a/cells.png', [...PNG]],
    ['images/b/notes.txt', [...new TextEncoder().encode('notes')]],
  ]);
  expect(
    document.attachments.map(({ path, bytes }) => [path, [...bytes]]),
  ).toStrictEqual([
    ['workflow.json', [...new TextEncoder().encode('{"steps":[]}')]],
    ['frames/1.png', [...PNG]],
  ]);
});
