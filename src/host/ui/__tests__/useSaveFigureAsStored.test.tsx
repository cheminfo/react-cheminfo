// @vitest-environment jsdom
/**
 * Save as writes the site's other files into the document as the site marks
 * them: an original compressed already is stored, as the site's own Save
 * stores it, and every file reads back as given.
 */

import { Blob as NodeBlob } from 'node:buffer';

import type { ReactElement } from 'react';
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { readLayout } from '../../../storage/core/__tests__/archiveLayout.ts';
import { readSiteDocument } from '../../../storage/core/siteDocument.ts';
import { useSaveFigureAs } from '../useSaveFigureAs.tsx';

const downloads = vi.hoisted(() => [] as Array<{ blob: Blob; name: string }>);

vi.mock('../../../download/core/downloadBlob.ts', () => ({
  downloadBlob: (blob: Blob, name: string) => {
    downloads.push({ blob, name });
  },
}));

const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg"><title>cells</title></svg>';
// The first bytes of a PNG, which deflate has nothing left to take from.
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7]);
const TABLE = '#,Area\n1,426\n';

beforeEach(() => {
  // zip.js writes the document from Node's Blob, not jsdom's.
  vi.stubGlobal('Blob', NodeBlob);
  downloads.length = 0;
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

function Saving(): ReactElement {
  const saveAs = useSaveFigureAs({
    site: 'image',
    figure: async () => SVG,
    stem: () => 'cells',
    data: async () => [
      { path: 'images/a/cells.png', content: PNG, stored: true },
      { path: 'images/b/lanes.json', content: '{"lanes":4}' },
    ],
    attachments: async () => [
      { path: 'tables/step-1.csv', content: TABLE },
      { path: 'frames/1.png', content: new Blob([PNG]), stored: true },
    ],
  });
  return (
    <>
      <button type="button" id="save-as" onClick={saveAs.open} />
      {saveAs.dialog}
    </>
  );
}

test('the document stores the files the site marks stored, deflates the others, and reads back as given', async () => {
  act(() => {
    root.render(<Saving />);
  });
  act(() => {
    document.querySelector<HTMLButtonElement>('#save-as')?.click();
  });
  act(() => {
    document
      .querySelector<HTMLInputElement>('input[value="document"]')
      ?.click();
  });
  await act(async () => {
    document.querySelector('form')?.requestSubmit();
    await vi.waitFor(
      () => {
        expect(downloads).toHaveLength(1);
      },
      { timeout: 10_000 },
    );
  });
  const blob = downloads[0]?.blob ?? new Blob();

  const layout = await readLayout(blob);

  expect(downloads[0]?.name).toBe('cells.image.zip');
  expect(
    layout.entries.map(({ path, method }) => [path, method]),
  ).toStrictEqual([
    ['manifest.json', 8],
    ['cells.image.svg', 8],
    ['images/a/cells.png', 0],
    ['images/b/lanes.json', 8],
    ['files/tables/step-1.csv', 8],
    ['files/frames/1.png', 0],
  ]);

  const saved = await readSiteDocument(blob, 'image');
  const encoder = new TextEncoder();

  expect(
    [...saved.data, ...saved.attachments].map(({ path, bytes }) => [
      path,
      [...bytes],
    ]),
  ).toStrictEqual([
    ['cells.image.svg', [...encoder.encode(SVG)]],
    ['images/a/cells.png', [...PNG]],
    ['images/b/lanes.json', [...encoder.encode('{"lanes":4}')]],
    ['tables/step-1.csv', [...encoder.encode(TABLE)]],
    ['frames/1.png', [...PNG]],
  ]);
});
