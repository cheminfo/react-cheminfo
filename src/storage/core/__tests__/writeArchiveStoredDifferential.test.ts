import { XSadd } from 'ml-xsadd';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { digestHex } from '../../../download/core/digestHex.ts';
import { toError } from '../../../error/core/toError.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { writeArchive } from '../backupFiles.ts';

import type { ArchiveLayout, LaidOutEntry } from './archiveLayout.ts';
import { readLayout } from './archiveLayout.ts';
import { bytesOf, seededArchive } from './seededArchives.ts';
import { writeArchiveDeflatedReference } from './writeArchiveDeflatedReference.ts';

// What writing an archive gave: how it is laid out and, when no entry is
// stored, its size and SHA-256; or why it was refused.
type Outcome =
  | { archive?: { size: number; sha256: string }; layout: ArchiveLayout }
  | { refused: string };
// One file, as given or as read back.
interface FileFacts {
  path: string;
  size: number;
  sha256: string;
}
// How many archives were written or refused, written unchanged since no entry
// of theirs is stored; how many entries and bytes they hold, and are stored.
interface Tally {
  written: number;
  refused: number;
  unchanged: number;
  entries: number;
  stored: number;
  inputBytes: number;
  storedBytes: number;
}

// What the archives hold, counted once.
const TALLY: Tally = {
  written: 54,
  refused: 2,
  unchanged: 12,
  entries: 292,
  stored: 115,
  inputBytes: 36_072_632,
  storedBytes: 15_550_828,
};

beforeEach(() => {
  // zip.js stamps each entry with the time it is written.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 10, 30, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

test('seeded archives are those written today, each entry marked stored written as it is with its CRC-32 and sizes in its local header, and read back as given', async () => {
  const random = new XSadd(20261130).random;
  const marks = new XSadd(1130).random;
  const archives = specialArchives();
  for (let index = 0; index < 48; index++) {
    archives.push(markedStored(marks, seededArchive(random, index)));
  }
  const expected: Outcome[] = [];
  const current: Outcome[] = [];
  const given: FileFacts[] = [];
  const readBack: FileFacts[] = [];
  const tally: Tally = {
    written: 0,
    refused: 0,
    unchanged: 0,
    entries: 0,
    stored: 0,
    inputBytes: 0,
    storedBytes: 0,
  };
  for (const entries of archives) {
    // eslint-disable-next-line no-await-in-loop -- one archive at a time, the reference first
    const reference = await outcomeOf(
      writeArchiveDeflatedReference(entries),
      entries,
    );
    // eslint-disable-next-line no-await-in-loop -- one archive at a time, the reference first
    current.push(await outcomeOf(writeArchive(entries), entries));
    expected.push(storedIn(reference, entries));
    // eslint-disable-next-line no-await-in-loop -- one archive's entries at a time
    const inputs = await inputsOf(reference, entries);
    given.push(...inputs);
    readBack.push(...filesOf(reference));
    count(tally, entries, reference, inputs);
  }

  expect(current).toStrictEqual(expected);
  expect(readBack).toStrictEqual(given);
  expect(tally).toStrictEqual(TALLY);
});

// Only the writing's own refusal becomes an outcome: a failure to read the
// archive back fails the test.
function outcomeOf(
  writing: Promise<Blob>,
  entries: readonly ArchiveEntry[],
): Promise<Outcome> {
  return writing.then(
    async (archive) => {
      const layout = await readLayout(archive);
      if (entries.some(({ stored }) => stored)) return { layout };
      const bytes = new Uint8Array(await archive.arrayBuffer());
      const sha256 = await digestHex('SHA-256', bytes);
      return { archive: { size: bytes.length, sha256 }, layout };
    },
    (error: unknown) => ({ refused: toError(error).message }),
  );
}

// What writeArchive gives: the reference's outcome, each entry marked stored
// written as it is, every entry laid out in order.
function storedIn(
  reference: Outcome,
  entries: readonly ArchiveEntry[],
): Outcome {
  if (!('layout' in reference)) return reference;
  return {
    ...reference,
    layout: {
      entries: reference.layout.entries.map((entry, index) =>
        entries[index]?.stored ? writtenAsItIs(entry) : entry,
      ),
      inOrder: true,
    },
  };
}

// An entry stored: its bytes as they are, their CRC-32 and sizes in its local
// header and no data descriptor after them.
function writtenAsItIs(entry: LaidOutEntry): LaidOutEntry {
  const { size, crc32 } = entry;
  return {
    ...entry,
    method: 0,
    compressedSize: size,
    local: { dataDescriptor: false, crc32, compressedSize: size, size },
  };
}

// The files given for an archive the reference wrote; none for one refused.
async function inputsOf(
  reference: Outcome,
  entries: readonly ArchiveEntry[],
): Promise<FileFacts[]> {
  if (!('layout' in reference)) return [];
  const inputs: FileFacts[] = [];
  for (const { path, content } of entries) {
    // eslint-disable-next-line no-await-in-loop -- one entry at a time
    const bytes = await bytesOf(content);
    // eslint-disable-next-line no-await-in-loop -- one entry at a time
    const sha256 = await digestHex('SHA-256', bytes);
    inputs.push({ path, size: bytes.length, sha256 });
  }
  return inputs;
}

function filesOf(outcome: Outcome): FileFacts[] {
  if (!('layout' in outcome)) return [];
  return outcome.layout.entries.map(({ path, size, sha256 }) => ({
    path,
    size,
    sha256,
  }));
}

function count(
  tally: Tally,
  entries: readonly ArchiveEntry[],
  reference: Outcome,
  inputs: readonly FileFacts[],
): void {
  if (!('layout' in reference)) {
    tally.refused++;
    return;
  }
  tally.written++;
  if (reference.archive) tally.unchanged++;
  for (const [index, { size }] of inputs.entries()) {
    tally.entries++;
    tally.inputBytes += size;
    if (entries[index]?.stored) {
      tally.stored++;
      tally.storedBytes += size;
    }
  }
}

// Each entry marked stored, said not to be, or left unsaid.
function markedStored(
  marks: () => number,
  entries: readonly ArchiveEntry[],
): ArchiveEntry[] {
  const marked: ArchiveEntry[] = [];
  for (const entry of entries) {
    const mark = marks();
    if (mark < 0.4) marked.push({ ...entry, stored: true });
    else if (mark < 0.55) marked.push({ ...entry, stored: false });
    else marked.push(entry);
  }
  return marked;
}

// The archives every run writes: none, each empty content stored, an empty
// one stored beside an empty one deflated, an entry said not to be stored,
// and two entries under one path, which zip.js refuses either way.
function specialArchives(): ArchiveEntry[][] {
  return [
    [],
    [{ path: 'empty.txt', content: '', stored: true }],
    [{ path: 'empty.blob', content: new Blob([]), stored: true }],
    [{ path: 'empty.bin', content: new Uint8Array(0), stored: true }],
    [
      { path: 'deflated.txt', content: '' },
      { path: 'stored.txt', content: '', stored: true },
    ],
    [{ path: 'said-not.txt', content: 'deflated', stored: false }],
    [
      { path: 'twice.png', content: 'first', stored: true },
      { path: 'twice.png', content: 'second' },
    ],
    [
      { path: 'twice.txt', content: 'first' },
      { path: 'twice.txt', content: 'second', stored: true },
    ],
  ];
}
