import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import { openArchive, readArchive } from '../archiveFiles.ts';
import type { ArchiveEntry } from '../backupFiles.ts';
import { writeArchive } from '../backupFiles.ts';

import { RecordingBlob } from './recordingBlob.ts';
import { bytesFor } from './seededArchives.ts';
import { zipRecords } from './zipRecords.ts';

const FRAME = bytesFor(new XSadd(3).random, 'random', 300_007);

test('a file stored as it is opens as a slice of the archive, read from its place only when its Blob is', async () => {
  const bytes = await archiveBytes([
    { path: 'figure.svg', content: '<svg/>' },
    { path: 'images/a/frame.png', content: FRAME, stored: true },
  ]);
  const frame = zipRecords(bytes)[1];
  const archive = new RecordingBlob([bytes]);

  const files = await openArchive(archive);
  const opened = archive.reads.length;
  const read = new Uint8Array((await files[1]?.blob.arrayBuffer()) ?? []);

  expect(files.map(({ path, blob }) => [path, blob.size])).toStrictEqual([
    ['figure.svg', 6],
    ['images/a/frame.png', 300_007],
  ]);
  expect(archive.reads.slice(opened)).toStrictEqual([
    [frame?.data, (frame?.data ?? 0) + 300_007],
  ]);
  expect(read).toStrictEqual(FRAME);
  await expect(files[0]?.blob.text()).resolves.toBe('<svg/>');
});

test("a stored file opened fails when its Blob is read once the archive's file has changed, where one read whole does not", async () => {
  const bytes = await archiveBytes([
    { path: 'notes.txt', content: 'notes' },
    { path: 'images/a/frame.png', content: FRAME, stored: true },
  ]);
  const opening = new VanishingBlob([bytes], { gone: false });
  const reading = new VanishingBlob([bytes], { gone: false });

  const opened = await openArchive(opening);
  const read = await readArchive(reading);
  opening.vanish();
  reading.vanish();

  await expect(opened[0]?.blob.text()).resolves.toBe('notes');
  await expect(opened[1]?.blob.arrayBuffer()).rejects.toThrow(
    'the file changed on disk',
  );
  expect(read[1]?.bytes).toStrictEqual(FRAME);
});

async function archiveBytes(
  entries: ArchiveEntry[],
): Promise<Uint8Array<ArrayBuffer>> {
  const archive = await writeArchive(entries);
  return new Uint8Array(await archive.arrayBuffer());
}

// An archive whose file can change on disk once it was picked: from then on,
// reading it or any slice of it fails.
class VanishingBlob extends Blob {
  readonly #state: { gone: boolean };

  constructor(parts: BlobPart[], state: { gone: boolean }) {
    super(parts);
    this.#state = state;
  }

  vanish(): void {
    this.#state.gone = true;
  }

  override slice(start?: number, end?: number, type?: string): VanishingBlob {
    return new VanishingBlob([super.slice(start, end, type)], this.#state);
  }

  override arrayBuffer(): Promise<ArrayBuffer> {
    if (this.#state.gone) {
      return Promise.reject(new Error('the file changed on disk'));
    }
    return super.arrayBuffer();
  }
}
