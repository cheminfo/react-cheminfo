import { XSadd } from 'ml-xsadd';
import { expect, onTestFinished, test } from 'vitest';

import { digestHex } from '../../../download/core/digestHex.ts';
import { isArchive, readArchive } from '../archiveFiles.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { backupFileName, readJsonFile, writeArchive } from '../backupFiles.ts';
import { loadZip } from '../zipLibrary.ts';

import { readLayout } from './archiveLayout.ts';
import { bytesFor, bytesOf } from './seededArchives.ts';

test('a backup is named after the site and the day it is taken', () => {
  expect(
    backupFileName('draw-cheminfo', 'zip', new Date('2026-11-01T09:30:00Z')),
  ).toBe('draw-cheminfo-backup-2026-11-01.zip');
});

test('files written into an archive come back in order, text and bytes alike', async () => {
  const archive = await writeArchive([
    { path: 'manifest.json', content: '{"version":1}' },
    { path: 'drawings/benzène.svg', content: new Blob(['<svg/>']) },
    { path: 'raw.bin', content: new Uint8Array([0, 1, 255]) },
  ]);

  expect(archive.type).toBe('application/zip');
  await expect(isArchive(archive)).resolves.toBe(true);

  const files = await readArchive(archive);

  expect(files.map((file) => file.path)).toStrictEqual([
    'manifest.json',
    'drawings/benzène.svg',
    'raw.bin',
  ]);
  expect(files[0]?.text()).toBe('{"version":1}');
  expect(files[1]?.text()).toBe('<svg/>');
  expect([...(files[2]?.bytes ?? [])]).toStrictEqual([0, 1, 255]);
});

test('an entry marked stored is written as it is, between deflated ones and in their order, and every one reads back as given', async () => {
  const big = bytesFor(new XSadd(31).random, 'random', 3_000_001);
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const entries: ArchiveEntry[] = [
    { path: 'big.bin', content: new Blob([big]) },
    { path: 'images/cells.png', content: new Blob([png]), stored: true },
    { path: 'middle.jpg', content: big.subarray(1, 1_000_002), stored: true },
    { path: 'notes.txt', content: 'é'.repeat(1000), stored: false },
    { path: 'empty.gif', content: '', stored: true },
  ];
  const given: string[] = [];
  for (const { content } of entries) {
    // eslint-disable-next-line no-await-in-loop -- one entry at a time
    given.push(await digestHex('SHA-256', await bytesOf(content)));
  }

  const layout = await readLayout(await writeArchive(entries));

  expect(layout.inOrder).toBe(true);
  expect(
    layout.entries.map(({ path, method, size, compressedSize }) => [
      path,
      method,
      size,
      compressedSize === size,
    ]),
  ).toStrictEqual([
    ['big.bin', 8, 3_000_001, false],
    ['images/cells.png', 0, 8, true],
    ['middle.jpg', 0, 1_000_001, true],
    ['notes.txt', 8, 2000, false],
    ['empty.gif', 0, 0, true],
  ]);
  expect(layout.entries.map(({ sha256 }) => sha256)).toStrictEqual(given);
});

test('an entry stored carries its CRC-32 and sizes in its local header, where a reader reading the archive from its start looks for them', async () => {
  const frame = bytesFor(new XSadd(7).random, 'random', 100_003);

  const layout = await readLayout(
    await writeArchive([
      { path: 'frame.png', content: frame, stored: true },
      { path: 'notes.txt', content: 'hello\n'.repeat(500) },
      {
        path: 'tile.jpg',
        content: new Blob([frame.subarray(3, 50_003)]),
        stored: true,
      },
      { path: 'empty.gif', content: '', stored: true },
    ]),
  );

  // The CRC-32s are node:zlib's of the same bytes; deflated data ends by
  // itself, so a deflated entry keeps its data descriptor.
  expect(
    layout.entries.map(({ path, crc32, local }) => [path, crc32, local]),
  ).toStrictEqual([
    [
      'frame.png',
      3_651_773_752,
      {
        dataDescriptor: false,
        crc32: 3_651_773_752,
        compressedSize: 100_003,
        size: 100_003,
      },
    ],
    [
      'notes.txt',
      1_897_691_880,
      { dataDescriptor: true, crc32: 0, compressedSize: 0, size: 0 },
    ],
    [
      'tile.jpg',
      2_704_465_529,
      {
        dataDescriptor: false,
        crc32: 2_704_465_529,
        compressedSize: 50_000,
        size: 50_000,
      },
    ],
    [
      'empty.gif',
      0,
      { dataDescriptor: false, crc32: 0, compressedSize: 0, size: 0 },
    ],
  ]);
});

test('an entry stored that cannot be read fails the archive with its own error', async () => {
  const unreadable = new StreamedBlob(
    () =>
      new ReadableStream({
        pull(controller) {
          controller.error(new Error('the file changed on disk'));
        },
      }),
  );

  await expect(
    writeArchive([
      { path: 'frame.png', content: unreadable, stored: true },
      { path: 'notes.txt', content: 'notes' },
    ]),
  ).rejects.toThrow('the file changed on disk');
});

test('an empty archive is an archive with no files', async () => {
  const archive = await writeArchive([]);

  await expect(isArchive(archive)).resolves.toBe(true);
  await expect(readArchive(archive)).resolves.toStrictEqual([]);
});

test('a file that is not an archive is refused, whatever its name', async () => {
  const notZip = new File(['{"version":1}'], 'backup.zip');

  await expect(isArchive(notZip)).resolves.toBe(false);
  await expect(readArchive(notZip)).rejects.toThrow(
    'This file is not a ZIP archive, so nothing was imported.',
  );
});

test('a JSON backup is parsed, and anything else refused in one sentence', async () => {
  await expect(
    readJsonFile(new Blob(['{"version":2,"rows":[]}'])),
  ).resolves.toStrictEqual({ version: 2, rows: [] });
  await expect(readJsonFile(new Blob(['<svg/>']))).rejects.toThrow(
    'This file is not JSON, so nothing was imported.',
  );
});

test('an entry that cannot be read fails the archive with its own error, and stops the entries still being written', async () => {
  const { configure, resetConfiguration } = await loadZip();
  // Three entries are read at once, however many cores the machine has.
  configure({ maxWorkers: 4 });
  onTestFinished(resetConfiguration);
  const states = new Map<string, string>();
  const latch: { open?: () => void } = {};
  const bothRead = new Promise<void>((resolve) => {
    latch.open = resolve;
  });
  const never = new Promise<void>(() => {
    // Nothing settles it: the rest of a stalled file never comes.
  });
  // A file that gives its first bytes, then waits for the rest for ever.
  const stalled = (name: string) =>
    new StreamedBlob(
      () =>
        new ReadableStream({
          pull(controller) {
            if (states.has(name)) return never;
            states.set(name, 'reading');
            controller.enqueue(new Uint8Array(1000));
            if (states.size === 2) latch.open?.();
            return undefined;
          },
          cancel() {
            states.set(name, 'stopped');
          },
        }),
    );
  // A file that went away once the two others were being read.
  const unreadable = new StreamedBlob(
    () =>
      new ReadableStream({
        async pull(controller) {
          await bothRead;
          controller.error(new Error('the file changed on disk'));
        },
      }),
  );

  await expect(
    writeArchive([
      { path: 'first.bin', content: stalled('first') },
      { path: 'unreadable.bin', content: unreadable },
      { path: 'third.bin', content: stalled('third') },
      { path: 'notes.txt', content: 'notes' },
    ]),
  ).rejects.toThrow('the file changed on disk');
  expect(Object.fromEntries(states)).toStrictEqual({
    first: 'stopped',
    third: 'stopped',
  });
});

// A file whose bytes come from a stream the test drives.
class StreamedBlob extends Blob {
  readonly #open: () => ReadableStream<Uint8Array<ArrayBuffer>>;

  constructor(open: () => ReadableStream<Uint8Array<ArrayBuffer>>) {
    super([new Uint8Array(5000)]);
    this.#open = open;
  }

  override stream(): ReadableStream<Uint8Array<ArrayBuffer>> {
    return this.#open();
  }
}
