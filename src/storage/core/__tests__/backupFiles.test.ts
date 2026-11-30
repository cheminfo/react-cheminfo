import { expect, onTestFinished, test } from 'vitest';

import {
  backupFileName,
  isArchive,
  readArchive,
  readJsonFile,
  writeArchive,
} from '../backupFiles.ts';
import { loadZip } from '../zipLibrary.ts';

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
