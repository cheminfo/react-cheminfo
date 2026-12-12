/**
 * Before a move deletes the browser's copy of a document, the figure made for
 * it is read back: a figure carrying another document, or none, is never
 * written and its document stays in the browser; a figure carrying it through
 * JSON — a typed array as an object, its keys in another order, an undefined
 * field left out — moves it.
 */

import { expect, test } from 'vitest';

import { withFigureSource } from '../../../download/core/figureSource.ts';
import type { SavedDocument } from '../createSavedDocuments.ts';
import type { DocumentFile } from '../documentFile.ts';
import type { SaveFormat } from '../documentSaverTypes.ts';
import { figureSaveFormats } from '../figureSaveFormats.ts';
import { moveToFolder } from '../moveToFolder.ts';

import { cell, folderOn, memoryStore } from './fakeFileSystem.ts';

interface Spectrum {
  title: string;
  y: Float64Array;
  note?: string;
}

const INFRARED: SavedDocument<Spectrum> = {
  id: 'i',
  name: 'Infrared',
  savedAt: 2,
  data: { title: 'IR', y: Float64Array.of(0.5, 1), note: undefined },
};
const ULTRAVIOLET: SavedDocument<Spectrum> = {
  id: 'u',
  name: 'Ultraviolet',
  savedAt: 1,
  data: { title: 'UV', y: Float64Array.of(2, 3) },
};

const PICTURE =
  '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><rect width="4" height="4"/></svg>';

function figureOf(value: unknown): Promise<string> {
  return withFigureSource(PICTURE, {
    site: 'plot',
    href: 'https://plot.cheminfo.org/',
    data: { version: 1, value },
  });
}

// A site whose figure wraps its document, as tex keeps a formula: `{ tex }`.
function formulaFigure(tex: string): Promise<string> {
  return figureOf({ tex });
}

// A site whose figure carries its document as its data, as an editor's does.
function svgFormat<D>(
  figure: (document: D) => Promise<string> | string,
): SaveFormat<D> {
  return figureSaveFormats<D>({
    site: 'plot',
    figure,
    documentOf: (states) => states.data?.value as D | undefined,
  })[0];
}

test('a typed array, keys written in another order and an undefined field still read back as the document moved', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([INFRARED, ULTRAVIOLET]);

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat<Spectrum>((spectrum) =>
      figureOf({ y: spectrum.y, title: spectrum.title }),
    ),
    file: cell<DocumentFile<Spectrum> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'moved',
    count: 2,
    folder: ['Course', 'Week 3'],
  });
  expect([...files.keys()]).toStrictEqual([
    'Infrared.plot.svg',
    'Ultraviolet.plot.svg',
  ]);
  expect(kept).toStrictEqual([]);
});

test('a figure carrying no document, drawn off an empty page, moves nothing', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([INFRARED, ULTRAVIOLET]);

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat<Spectrum>(() => PICTURE),
    file: cell<DocumentFile<Spectrum> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'refused',
    count: 0,
    folder: ['Course', 'Week 3'],
    names: ['Infrared', 'Ultraviolet'],
  });
  expect(kept).toStrictEqual([INFRARED, ULTRAVIOLET]);
  expect(files.size).toBe(0);
});

test('a figure of the page moves only the document the page shows', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([INFRARED, ULTRAVIOLET]);
  const file = cell<DocumentFile<Spectrum> | null>({
    name: 'Infrared',
    savedId: 'i',
    saved: INFRARED.data,
  });

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat<Spectrum>(() => figureOf(INFRARED.data)),
    file,
  });

  expect(outcome).toStrictEqual({
    kind: 'refused',
    count: 1,
    folder: ['Course', 'Week 3'],
    names: ['Ultraviolet'],
  });
  expect(kept).toStrictEqual([ULTRAVIOLET]);
  expect([...files.keys()]).toStrictEqual(['Infrared.plot.svg']);
  expect(file.value?.handle?.name).toBe('Infrared.plot.svg');
});

test('a figure the site cannot read back leaves its document in the browser', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([ULTRAVIOLET]);

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: figureSaveFormats<Spectrum>({
      site: 'plot',
      figure: figureOf,
      documentOf: () => {
        throw new Error('That figure holds no spectrum this page reads.');
      },
    })[0],
    file: cell<DocumentFile<Spectrum> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'refused',
    count: 0,
    folder: ['Course', 'Week 3'],
    names: ['Ultraviolet'],
  });
  expect(kept).toStrictEqual([ULTRAVIOLET]);
  expect(files.size).toBe(0);
});

test('a figure that cannot be drawn leaves no empty file, and its document in the browser', async () => {
  const files = new Map<string, Blob | string>();
  const { store, kept } = memoryStore([INFRARED, ULTRAVIOLET]);

  const outcome = await moveToFolder({
    folder: folderOn(files),
    store,
    format: svgFormat<Spectrum>((spectrum) => {
      if (spectrum.title === 'UV') {
        throw new Error('The chart is not on the page.');
      }
      return figureOf(spectrum);
    }),
    file: cell<DocumentFile<Spectrum> | null>(null),
  });

  expect(outcome).toStrictEqual({
    kind: 'failed',
    count: 1,
    name: 'Ultraviolet',
    message: 'The chart is not on the page.',
  });
  expect([...files.keys()]).toStrictEqual(['Infrared.plot.svg']);
  expect(kept).toStrictEqual([ULTRAVIOLET]);
});

test('a figure wrapping its document moves once the site reads the document back', async () => {
  const formula = { id: 'f', name: 'Energy', savedAt: 1, data: 'E = mc^2' };
  const unread = memoryStore([formula]);
  const read = memoryStore([formula]);

  // A site must say how its figure holds its document: a default would refuse
  // every move of a site whose figure wraps it, as this one's does.
  // @ts-expect-error -- `documentOf` is required.
  figureSaveFormats<string>({ site: 'plot', figure: formulaFigure });

  const refused = await moveToFolder({
    folder: folderOn(new Map()),
    store: unread.store,
    format: svgFormat(formulaFigure),
    file: cell<DocumentFile<string> | null>(null),
  });
  const moved = await moveToFolder({
    folder: folderOn(new Map()),
    store: read.store,
    format: figureSaveFormats<string>({
      site: 'plot',
      figure: formulaFigure,
      documentOf: (states) => (states.data?.value as { tex: string }).tex,
    })[0],
    file: cell<DocumentFile<string> | null>(null),
  });

  expect(refused.kind).toBe('refused');
  expect(unread.kept).toStrictEqual([formula]);
  expect(moved.kind).toBe('moved');
  expect(read.kept).toStrictEqual([]);
});
