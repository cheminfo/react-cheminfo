import { XSadd } from 'ml-xsadd';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { openArchive, readArchive } from '../archiveFiles.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { writeArchive } from '../backupFiles.ts';

import type { ReadOutcome } from './archiveOutcomes.ts';
import { openOutcome, readOutcome } from './archiveOutcomes.ts';
import { readArchiveReference } from './readArchiveReference.ts';
import type { ByteRange } from './recordingBlob.ts';
import { RecordingBlob, storedFileReads } from './recordingBlob.ts';
import { bytesFor, seededArchive } from './seededArchives.ts';
import { zipRecords } from './zipRecords.ts';

// How many archives were read, how many files and bytes they hold, how many
// of those are stored, and how many reads of the archive read a file stored
// in it, when it was read whole and when it was opened.
interface Tally {
  archives: number;
  files: number;
  bytes: number;
  stored: number;
  storedEmpty: number;
  storedBytes: number;
  storedReadsWhenRead: number;
  storedReadsWhenOpened: number;
}

// What the archives hold, counted once: every stored file that is not empty
// is read once from its place when the archive is read whole.
const TALLY: Tally = {
  archives: 53,
  files: 309,
  bytes: 24_717_387,
  stored: 139,
  storedEmpty: 10,
  storedBytes: 15_478_313,
  storedReadsWhenRead: 129,
  storedReadsWhenOpened: 0,
};

beforeEach(() => {
  // zip.js stamps each entry with the time it is written.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 1, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

test('seeded archives read back as commit 6794963 reads them, whole or opened, and opening one reads no byte of a file stored in it', async () => {
  const random = new XSadd(20261201).random;
  const marks = new XSadd(1201).random;
  const archives = specialArchives();
  for (let index = 0; index < 48; index++) {
    archives.push(markedStored(marks, seededArchive(random, index)));
  }
  const expected: ReadOutcome[] = [];
  const read: ReadOutcome[] = [];
  const opened: ReadOutcome[] = [];
  const tally: Tally = {
    archives: 0,
    files: 0,
    bytes: 0,
    stored: 0,
    storedEmpty: 0,
    storedBytes: 0,
    storedReadsWhenRead: 0,
    storedReadsWhenOpened: 0,
  };
  for (const entries of archives) {
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    const written = await writeArchive(entries);
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    const bytes = new Uint8Array(await written.arrayBuffer());
    // eslint-disable-next-line no-await-in-loop -- one archive at a time, the reference first
    expected.push(await readOutcome(readArchiveReference(new Blob([bytes]))));
    const whole = new RecordingBlob([bytes]);
    const reading = readArchive(whole);
    // eslint-disable-next-line no-await-in-loop -- the reads of the reading alone
    await reading;
    const readWhenRead = whole.reads.slice();
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    read.push(await readOutcome(reading));
    const opening = new RecordingBlob([bytes]);
    const openingFiles = openArchive(opening);
    // eslint-disable-next-line no-await-in-loop -- the reads of the opening alone
    await openingFiles;
    const readWhenOpened = opening.reads.slice();
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    opened.push(await openOutcome(openingFiles));
    count(tally, bytes, readWhenRead, readWhenOpened);
  }

  expect(read).toStrictEqual(expected);
  expect(opened).toStrictEqual(expected);
  expect(tally).toStrictEqual(TALLY);
});

function count(
  tally: Tally,
  archive: Uint8Array,
  readWhenRead: readonly ByteRange[],
  readWhenOpened: readonly ByteRange[],
): void {
  tally.archives++;
  for (const { method, compressedSize } of zipRecords(archive)) {
    tally.files++;
    tally.bytes += compressedSize;
    if (method !== 0) continue;
    tally.stored++;
    if (compressedSize === 0) tally.storedEmpty++;
    tally.storedBytes += compressedSize;
  }
  tally.storedReadsWhenRead += storedFileReads(archive, readWhenRead);
  tally.storedReadsWhenOpened += storedFileReads(archive, readWhenOpened);
}

// Each entry marked stored, said not to be, or left unsaid.
function markedStored(
  marks: () => number,
  entries: readonly ArchiveEntry[],
): ArchiveEntry[] {
  const marked: ArchiveEntry[] = [];
  for (const entry of entries) {
    const mark = marks();
    if (mark < 0.5) marked.push({ ...entry, stored: true });
    else if (mark < 0.6) marked.push({ ...entry, stored: false });
    else marked.push(entry);
  }
  return marked;
}

// The archives every run reads: none, empty files stored and deflated, a file
// stored between deflated ones, and stored files of a size around zip.js's
// chunks, odd and even.
function specialArchives(): ArchiveEntry[][] {
  const bytes = bytesFor(new XSadd(1).random, 'random', 262_147);
  return [
    [],
    [{ path: 'empty.txt', content: '', stored: true }],
    [
      { path: 'empty.blob', content: new Blob([]), stored: true },
      { path: 'empty.bin', content: new Uint8Array(0) },
    ],
    [
      { path: 'a.txt', content: 'é'.repeat(1001) },
      { path: 'b.png', content: bytes, stored: true },
      { path: 'c.txt', content: 'deflated' },
    ],
    [
      { path: 'odd.bin', content: bytes.subarray(1), stored: true },
      {
        path: 'even.bin',
        content: new Blob([bytes.subarray(3)]),
        stored: true,
      },
      { path: 'one.bin', content: bytes.subarray(7, 8), stored: true },
    ],
  ];
}
