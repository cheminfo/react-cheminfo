/**
 * Moving the documents an editor saved in this browser to this computer: the
 * figure of each is drawn from that document and carries it, and a figure
 * carrying another one — the page on screen, drawn whatever the move hands
 * over — leaves every document in the browser and says which ones stayed.
 */

import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { withFigureSource } from '../../../download/core/figureSource.ts';
import { readFigureStates } from '../../../download/core/figureState.ts';
import type { Cell } from '../../../state/core/cells.ts';
import type { DocumentFile } from '../documentFile.ts';
import { createEditorDocuments } from '../editorDocuments.ts';

import { cell } from './fakeFileSystem.ts';
import { stubIndexedDB } from './fakeIndexedDB.ts';

interface Bench {
  pieces: string[];
}

const PENDULUM: Bench = { pieces: ['mass', 'string'] };
const PULLEY: Bench = { pieces: ['pulley', 'rope'] };
const SPRING: Bench = { pieces: ['spring'] };

beforeEach(() => {
  stubIndexedDB();
  // Every save a millisecond after the one before, so the list order is fixed.
  let now = 1_800_000_000_000;
  vi.spyOn(Date, 'now').mockImplementation(() => now++);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function stopNothing(): undefined {
  return undefined;
}

function readBench(value: unknown): Bench | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { pieces } = value as { pieces?: unknown };
  return isNames(pieces) ? { pieces } : undefined;
}

function isNames(value: unknown): value is string[] {
  if (!Array.isArray(value)) return false;
  for (const item of value) {
    if (typeof item !== 'string') return false;
  }
  return true;
}

/**
 * The figure of a bench, as a site writes it: a picture carrying the bench.
 * @param bench - The bench drawn.
 * @returns The SVG.
 */
function figureOf(bench: Bench): Promise<string> {
  return withFigureSource(
    `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><text>${bench.pieces.length} pieces</text></svg>`,
    {
      site: 'mechanics',
      href: 'https://mechanics.cheminfo.org/',
      data: { version: 1, value: bench },
    },
  );
}

/**
 * The folder of this computer the visitor picks, and the files written in it:
 * a file the move creates holds nothing until it is written.
 * @returns The files, by name.
 */
function pickedFolder(): Map<string, Blob | string> {
  const files = new Map<string, Blob | string>();
  const directory = {
    kind: 'directory',
    name: 'Course',
    getFileHandle: (name: string, options?: { create?: boolean }) => {
      if (!files.has(name)) {
        if (!options?.create) {
          return Promise.reject(new DOMException('absent', 'NotFoundError'));
        }
        files.set(name, '');
      }
      return Promise.resolve({
        kind: 'file',
        name,
        queryPermission: () => Promise.resolve('granted'),
        createWritable: () =>
          Promise.resolve({
            write: (content: Blob | string) => {
              files.set(name, content);
              return Promise.resolve();
            },
            close: () => Promise.resolve(),
            abort: () => Promise.resolve(),
          }),
      });
    },
  };
  vi.stubGlobal('showDirectoryPicker', () => Promise.resolve(directory));
  return files;
}

/**
 * What a file of the folder carries, read the way the site opens it again.
 * @param files - The folder's files.
 * @param name - The file.
 * @returns The bench it carries, or `undefined` when it carries none.
 */
async function carried(
  files: ReadonlyMap<string, Blob | string>,
  name: string,
): Promise<unknown> {
  const content = files.get(name);
  if (content === undefined) return undefined;
  const svg = typeof content === 'string' ? content : await content.text();
  const states = await readFigureStates(svg, 'mechanics');
  return states?.data?.value;
}

function editor(figure: (bench: Bench) => Promise<string>) {
  const cells = {
    document: cell<Bench>(SPRING),
    file: cell<DocumentFile<Bench> | null>(null),
    draftId: cell<string | null>(null),
  };
  return createEditorDocuments<Bench>({
    site: 'mechanics',
    read: readBench,
    cells,
    signals: {
      batch: (callback) => {
        callback();
      },
      effect: (callback) => {
        callback();
        return stopNothing;
      },
      untracked: (callback) => callback(),
      signal: <T>(value: T): Cell<T> => cell(value),
    },
    empty: () => ({ pieces: [] }),
    isEmpty: (bench) => bench.pieces.length === 0,
    open: () => undefined,
    notify: () => undefined,
    figure,
  });
}

test('each document saved in this browser moves into a file of its own, drawn from it', async () => {
  const files = pickedFolder();
  const drawn: Bench[] = [];
  const { saved, saver } = editor((bench) => {
    drawn.push(bench);
    return figureOf(bench);
  });
  await saved.save('Pendulum', PENDULUM);
  await saved.save('Pulley', PULLEY);

  const outcome = await saver.moveToFolder();

  expect(outcome).toStrictEqual({
    kind: 'moved',
    count: 2,
    folder: ['Course'],
  });
  expect(drawn).toStrictEqual([PULLEY, PENDULUM]);
  await expect(carried(files, 'Pendulum.mechanics.svg')).resolves.toStrictEqual(
    PENDULUM,
  );
  await expect(carried(files, 'Pulley.mechanics.svg')).resolves.toStrictEqual(
    PULLEY,
  );
  await expect(saved.list()).resolves.toStrictEqual([]);
});

test('a figure of the page on screen, whatever the move hands over, leaves every document in this browser', async () => {
  const files = pickedFolder();
  const { saved, saver } = editor(() => figureOf(SPRING));
  await saved.save('Pendulum', PENDULUM);
  await saved.save('Pulley', PULLEY);

  const outcome = await saver.moveToFolder();

  expect(outcome).toStrictEqual({
    kind: 'refused',
    count: 0,
    folder: ['Course'],
    names: ['Pulley', 'Pendulum'],
  });

  const kept = await saved.list();

  expect(kept).toHaveLength(2);
  expect(kept[0]?.data).toStrictEqual(PULLEY);
  expect(kept[1]?.data).toStrictEqual(PENDULUM);
  expect([...files.keys()]).toStrictEqual([]);
});
