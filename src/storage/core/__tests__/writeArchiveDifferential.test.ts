import { XSadd } from 'ml-xsadd';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { digestHex } from '../../../download/core/digestHex.ts';
import { toError } from '../../../error/core/toError.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { readArchive, writeArchive } from '../backupFiles.ts';

import { writeArchiveReference } from './writeArchiveReference.ts';

type Content = ArchiveEntry['content'];
// What writing an archive gave: its size and SHA-256, or why it was refused.
type Outcome = { size: number; sha256: string } | { refused: string };

// Sizes around zip.js's 64 KiB and 256 KiB chunks, and odd ones.
const SIZES = [
  0, 1, 2, 3, 7, 13, 255, 256, 65_535, 65_537, 262_143, 262_144, 262_145,
  1_000_003,
];
const FOLDERS = ['images', 'a', 'files', 'tables', 'é', 'avec espace', '😀'];
const CHARACTERS = ['a', 'Z', '0', ',', '\n', '\0', 'é', 'µ', '😀', '<'];
const KINDS = ['text', 'blob', 'bytes', 'view'] as const;
const PATTERNS = ['random', 'runs', 'zeros'] as const;
// What the archives hold, counted once from 0.152.1's.
const TALLY = {
  written: 52,
  refused: 1,
  entries: 316,
  inputBytes: 50_322_256,
  archiveBytes: 18_924_679,
};

beforeEach(() => {
  // zip.js stamps each entry with the time it is written.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 10, 29, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

test('seeded archives are byte for byte the ones 0.152.1 writes, and read back as their entries', async () => {
  const random = new XSadd(20261129).random;
  const archives = specialArchives();
  for (let index = 0; index < 48; index++) {
    archives.push(seededArchive(random, index));
  }
  const reference: Outcome[] = [];
  const current: Outcome[] = [];
  const tally = {
    written: 0,
    refused: 0,
    entries: 0,
    inputBytes: 0,
    archiveBytes: 0,
  };
  for (const entries of archives) {
    // eslint-disable-next-line no-await-in-loop -- one archive at a time, the reference first
    const released = await written(writeArchiveReference(entries));
    reference.push(released.outcome);
    // eslint-disable-next-line no-await-in-loop -- one archive at a time, the reference first
    const { outcome, archive } = await written(writeArchive(entries));
    current.push(outcome);
    if (archive === undefined) {
      tally.refused++;
      continue;
    }
    tally.written++;
    tally.archiveBytes += archive.size;
    const expected = [];
    for (const { path, content } of entries) {
      // eslint-disable-next-line no-await-in-loop -- one entry at a time
      const bytes = await bytesOf(content);
      tally.inputBytes += bytes.length;
      // eslint-disable-next-line no-await-in-loop -- one entry at a time
      const sha256 = await digestHex('SHA-256', bytes);
      expected.push({ path, size: bytes.length, sha256 });
    }
    // eslint-disable-next-line no-await-in-loop -- one archive read back at a time
    const files = await filesOf(archive);
    tally.entries += files.length;

    expect(files).toStrictEqual(expected);
  }

  expect(current).toStrictEqual(reference);
  expect(tally).toStrictEqual(TALLY);
});

test('small entries done before a big one written earlier are laid out after it, as 0.152.1 lays them out', async () => {
  const big = bytesFor(new XSadd(1129).random, 'random', 3_000_001);
  const entries: ArchiveEntry[] = [
    { path: 'big.bin', content: new Blob([big]) },
    { path: 'small.txt', content: 'é' },
    { path: 'middle.bin', content: big.subarray(1, 70_002) },
    { path: 'empty.txt', content: '' },
  ];

  const { outcome, archive } = await written(writeArchive(entries));
  const released = await written(writeArchiveReference(entries));

  expect(outcome).toStrictEqual(released.outcome);

  const files = archive === undefined ? [] : await filesOf(archive);

  expect(files.map(({ path, size }) => [path, size])).toStrictEqual([
    ['big.bin', 3_000_001],
    ['small.txt', 2],
    ['middle.bin', 70_001],
    ['empty.txt', 0],
  ]);
});

async function written(
  writing: Promise<Blob>,
): Promise<{ outcome: Outcome; archive?: Blob }> {
  try {
    const archive = await writing;
    const bytes = new Uint8Array(await archive.arrayBuffer());
    return {
      outcome: {
        size: bytes.length,
        sha256: await digestHex('SHA-256', bytes),
      },
      archive,
    };
  } catch (error) {
    return { outcome: { refused: toError(error).message } };
  }
}

// The files of an archive as readArchive reads them, each by its size and
// SHA-256.
async function filesOf(
  archive: Blob,
): Promise<Array<{ path: string; size: number; sha256: string }>> {
  const files = [];
  for (const { path, bytes } of await readArchive(archive)) {
    // eslint-disable-next-line no-await-in-loop -- one file at a time
    const sha256 = await digestHex('SHA-256', bytes);
    files.push({ path, size: bytes.length, sha256 });
  }
  return files;
}

// The archives every run writes: none, one of each empty content, and two
// entries under one path, which zip.js refuses.
function specialArchives(): ArchiveEntry[][] {
  return [
    [],
    [{ path: 'empty.txt', content: '' }],
    [{ path: 'empty.blob', content: new Blob([]) }],
    [{ path: 'empty.bin', content: new Uint8Array(0) }],
    [
      { path: 'twice.txt', content: 'first' },
      { path: 'twice.txt', content: 'second' },
    ],
  ];
}

function seededArchive(random: () => number, index: number): ArchiveEntry[] {
  const count = Math.floor(random() * 12);
  const entries: ArchiveEntry[] = [];
  for (let entry = 0; entry < count; entry++) {
    const kind = pick(random, KINDS);
    entries.push({
      path: pathOf(random, `${index}-${entry}.${kind}`),
      content: contentOf(random, kind, pick(random, SIZES)),
    });
  }
  return entries;
}

function pathOf(random: () => number, name: string): string {
  const depth = Math.floor(random() * 3);
  const parts: string[] = [];
  for (let level = 0; level < depth; level++) {
    parts.push(pick(random, FOLDERS));
  }
  parts.push(name);
  return parts.join('/');
}

function contentOf(
  random: () => number,
  kind: (typeof KINDS)[number],
  size: number,
): Content {
  if (kind === 'text') {
    let text = '';
    for (let index = 0; index < size; index++) {
      text += pick(random, CHARACTERS);
    }
    return text;
  }
  const pattern = pick(random, PATTERNS);
  if (kind === 'view') {
    const offset = 1 + Math.floor(random() * 7);
    return bytesFor(random, pattern, size + offset + 3).subarray(
      offset,
      offset + size,
    );
  }
  const bytes = bytesFor(random, pattern, size);
  return kind === 'blob' ? new Blob([bytes]) : bytes;
}

function bytesFor(
  random: () => number,
  pattern: (typeof PATTERNS)[number],
  size: number,
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(size);
  if (pattern === 'zeros') return bytes;
  let value = 0;
  for (let index = 0; index < size; index++) {
    if (pattern === 'random' || random() < 0.001) {
      value = Math.floor(random() * 256);
    }
    bytes[index] = value;
  }
  return bytes;
}

async function bytesOf(content: Content): Promise<Uint8Array> {
  if (typeof content === 'string') return new TextEncoder().encode(content);
  if (content instanceof Blob) {
    return new Uint8Array(await content.arrayBuffer());
  }
  return content;
}

function pick<T>(random: () => number, values: readonly T[]): T {
  const value = values[Math.floor(random() * values.length)];
  if (value === undefined) throw new Error('nothing to pick from');
  return value;
}
