import type * as ZipModule from '@zip.js/zip.js';
import { XSadd } from 'ml-xsadd';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { openArchive, readArchive } from '../archiveFiles.ts';
import { loadZip } from '../zipLibrary.ts';

import type { ReadOutcome } from './archiveOutcomes.ts';
import { factsOf, openOutcome, readOutcome } from './archiveOutcomes.ts';
import { readArchiveReference } from './readArchiveReference.ts';
import { RecordingBlob, storedFileReads } from './recordingBlob.ts';
import { bytesFor } from './seededArchives.ts';
import { changedArchive, zipRecords } from './zipRecords.ts';

const FRAME = bytesFor(new XSadd(5).random, 'random', 70_001);
const NOTES = new TextEncoder().encode('notes\n'.repeat(200));
const STORED = { level: 0, dataDescriptor: false };
// Offsets within the records (APPNOTE 4.3.7, 4.3.9, 4.3.12).
const LOCAL_COMPRESSED_SIZE = 18;
const CENTRAL_COMPRESSED_SIZE = 20;
const CENTRAL_SIZE = 24;
const CENTRAL_LOCAL_OFFSET = 42;
const DESCRIPTOR_CRC = 4;

beforeEach(() => {
  // zip.js stamps each entry with the time it is written.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 1, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

test('a stored file whose local header carries more extra field than its directory record is read and sliced past it', async () => {
  const times = {
    ...STORED,
    lastAccessDate: new Date(Date.UTC(2026, 0, 2)),
    creationDate: new Date(Date.UTC(2025, 0, 3)),
  };
  const archive = await zipped({}, [['frame.png', FRAME, times]]);
  const [frame] = zipRecords(new Uint8Array(await archive.arrayBuffer()));

  expect([frame?.localExtra, frame?.centralExtra]).toStrictEqual([53, 45]);

  await expectRead(archive, { files: [await factsOf('frame.png', FRAME)] });
});

test('ZIP64 records and a data descriptor after a stored file read as commit 6794963 reads them', async () => {
  const files = [
    await factsOf('frame.png', FRAME),
    await factsOf('notes.txt', NOTES),
  ];
  const entries: Entries = [
    ['frame.png', FRAME, STORED],
    ['notes.txt', NOTES, {}],
  ];

  await expectRead(await zipped({ zip64: true }, entries), { files });
  await expectRead(
    await zipped({}, [
      ['frame.png', FRAME, { level: 0, dataDescriptor: true }],
      ['notes.txt', NOTES, {}],
    ]),
    { files },
  );
});

test('a folder is skipped, an empty archive holds no file, and a file that is no ZIP archive, data before one included, is refused', async () => {
  await expectRead(
    await zipped({}, [
      ['folder/', undefined, { directory: true }],
      ['folder/frame.png', FRAME, STORED],
    ]),
    { files: [await factsOf('folder/frame.png', FRAME)] },
  );
  await expectRead(await zipped({}, []), { files: [] });
  const notArchive = {
    refused: 'This file is not a ZIP archive, so nothing was imported.',
  };
  await expectRead(new Blob(['PK not an archive']), notArchive);
  const archive = await zipped({}, [['frame.png', FRAME, STORED]]);
  await expectRead(new Blob([new Uint8Array(1000), archive]), notArchive);
});

test('two directory records of one stored file, which zip.js finds overlapping, read it twice as commit 6794963 does', async () => {
  const archive = await changedArchive(
    await zipped({}, [
      ['first.png', FRAME, STORED],
      ['second.png', FRAME, STORED],
    ]),
    (view, [first, second]) => {
      if (!first || !second) throw new Error('two files were written');
      view.setUint32(second.central + CENTRAL_LOCAL_OFFSET, first.local, true);
    },
  );

  // The second record is read through zip.js, as before; the first is sliced.
  await expectRead(
    archive,
    {
      files: [
        await factsOf('first.png', FRAME),
        await factsOf('second.png', FRAME),
      ],
    },
    1,
  );
});

test('a data descriptor at odds with the directory, which a read lets through, reads as commit 6794963 reads it', async () => {
  const archive = await changedArchive(
    await zipped({}, [
      ['frame.png', FRAME, { level: 0, dataDescriptor: true }],
    ]),
    (view, [frame]) => {
      if (!frame) throw new Error('one file was written');
      const crc = frame.data + frame.compressedSize + DESCRIPTOR_CRC;
      view.setUint32(crc, view.getUint32(crc, true) ^ 1, true);
    },
  );

  // The file is read through zip.js, as before.
  await expectRead(archive, { files: [await factsOf('frame.png', FRAME)] }, 1);
});

test('a damaged local header, sizes at odds with the directory, encrypted files and bytes beyond the archive are refused as commit 6794963 refuses them', async () => {
  // The stored file comes second, so the archive still starts like one.
  const plain = await zipped({}, [
    ['notes.txt', NOTES, {}],
    ['frame.png', FRAME, STORED],
  ]);
  const described = await zipped({}, [
    ['notes.txt', NOTES, {}],
    ['frame.png', FRAME, { level: 0, dataDescriptor: true }],
  ]);
  await expectRead(
    await changedArchive(plain, (view, [, frame]) => {
      view.setUint32(frame?.local ?? 0, 0x0403_4b51, true);
    }),
    refusedFor('Local file header not found'),
  );
  await expectRead(
    await changedArchive(plain, (view, [, frame]) => {
      view.setUint32((frame?.local ?? 0) + LOCAL_COMPRESSED_SIZE, 70_000, true);
    }),
    refusedFor('Ambiguous archive'),
  );
  await expectRead(
    await changedArchive(described, (view, [, frame]) => {
      const central = frame?.central ?? 0;
      view.setUint32(central + CENTRAL_COMPRESSED_SIZE, 140_000, true);
      view.setUint32(central + CENTRAL_SIZE, 140_000, true);
    }),
    refusedFor('Entry data out of bounds'),
  );
  await expectRead(
    await changedArchive(described, (view, [, frame]) => {
      view.setUint32((frame?.central ?? 0) + CENTRAL_SIZE, 70_002, true);
    }),
    refusedFor('Invalid uncompressed size'),
  );
  for (const encryption of [{}, { zipCrypto: true }]) {
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    const archive = await zipped({ password: 'secret', ...encryption }, [
      ['frame.png', FRAME, STORED],
    ]);
    // eslint-disable-next-line no-await-in-loop -- one archive at a time
    await expectRead(archive, refusedFor('File contains encrypted entry'));
  }
});

// What the readers say of an archive one of whose files cannot be read.
function refusedFor(reason: string): ReadOutcome {
  return {
    refused: `This archive could not be read (${reason}), so nothing was imported.`,
  };
}

type Entries = Array<
  [
    path: string,
    bytes: Uint8Array | undefined,
    options: ZipModule.ZipWriterAddDataOptions,
  ]
>;

// An archive zip.js writes, with options the family's writer never passes.
async function zipped(
  options: ZipModule.ZipWriterConstructorOptions,
  entries: Entries,
): Promise<Blob> {
  const { BlobWriter, Uint8ArrayReader, ZipWriter } = await loadZip();
  const writer = new ZipWriter(new BlobWriter('application/zip'), {
    useWebWorkers: false,
    ...options,
  });
  for (const [path, bytes, entryOptions] of entries) {
    const reader =
      bytes === undefined ? undefined : new Uint8ArrayReader(bytes);
    // eslint-disable-next-line no-await-in-loop -- one entry after the other, in order
    await writer.add(path, reader, entryOptions);
  }
  return writer.close();
}

// Commit 6794963's reader gives what is expected, both readers give what it
// gives, and opening an archive it reads reads `storedReads` times a file
// stored in it: never, when each is a slice of the archive.
async function expectRead(
  archive: Blob,
  expected: ReadOutcome,
  storedReads = 0,
) {
  const reference = await readOutcome(readArchiveReference(archive));

  expect(reference).toStrictEqual(expected);
  await expect(readOutcome(readArchive(archive))).resolves.toStrictEqual(
    reference,
  );

  const bytes = new Uint8Array(await archive.arrayBuffer());
  const recorded = new RecordingBlob([bytes]);
  const opening = openArchive(recorded);
  const reads = await opening.then(
    () => recorded.reads.slice(),
    () => recorded.reads.slice(),
  );

  await expect(openOutcome(opening)).resolves.toStrictEqual(reference);
  expect('files' in reference ? storedFileReads(bytes, reads) : 0).toBe(
    storedReads,
  );
}
