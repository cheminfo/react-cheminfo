import { XSadd } from 'ml-xsadd';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { openSiteDocument, readSiteDocument } from '../siteDocument.ts';

import type { DocumentOutcome } from './archiveOutcomes.ts';
import { documentOutcome } from './archiveOutcomes.ts';
import { readSiteDocumentReference } from './readSiteDocumentReference.ts';
import { RecordingBlob, storedFileReads } from './recordingBlob.ts';
import { seededDocument, specialDocuments } from './seededDocuments.ts';
import { zipRecords } from './zipRecords.ts';

// What the documents hold, counted once, each archive read without naming a
// site and as the image site's: none of the data or attachments stored in
// them is read when a document is opened, only the manifests, views and
// preferences stored there, when a document was zipped again.
const TALLY = {
  archives: 45,
  storedFiles: 71,
  readings: 90,
  read: 72,
  refused: 18,
  dataFiles: 172,
  attachments: 74,
  ownFileReadsWhenOpened: 30,
  storedReadsWhenOpened: 0,
};
const OWN_FILES = /(?:^|\/)(?:manifest|view|preferences)\.json$/;

beforeEach(() => {
  // zip.js stamps each entry with the time it is written.
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.UTC(2026, 11, 1, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

test('documents read back as commit 6794963 reads them, whole or opened, and opening one reads none of its stored data', async () => {
  const random = new XSadd(1202).random;
  const archives = await specialDocuments();
  for (let index = 0; index < 40; index++) {
    // eslint-disable-next-line no-await-in-loop -- one document at a time
    archives.push(await seededDocument(random, index));
  }
  const expected: DocumentOutcome[] = [];
  const read: DocumentOutcome[] = [];
  const opened: DocumentOutcome[] = [];
  const tally = {
    archives: 0,
    storedFiles: 0,
    readings: 0,
    read: 0,
    refused: 0,
    dataFiles: 0,
    attachments: 0,
    ownFileReadsWhenOpened: 0,
    storedReadsWhenOpened: 0,
  };
  for (const archive of archives) {
    // eslint-disable-next-line no-await-in-loop -- one document at a time
    const bytes = new Uint8Array(await archive.arrayBuffer());
    tally.archives++;
    for (const { name, method } of zipRecords(bytes)) {
      if (method === 0 && !OWN_FILES.test(name)) tally.storedFiles++;
    }
    for (const site of [undefined, 'image']) {
      // eslint-disable-next-line no-await-in-loop -- one document at a time, the reference first
      const reference = await documentOutcome(
        readSiteDocumentReference(archive, site),
      );
      expected.push(reference);
      // eslint-disable-next-line no-await-in-loop -- one document at a time
      read.push(await documentOutcome(readSiteDocument(archive, site)));
      const recorded = new RecordingBlob([bytes]);
      const opening = openSiteDocument(recorded, site);
      // eslint-disable-next-line no-await-in-loop -- the reads of the opening alone
      const reads = await opening.then(
        () => recorded.reads.slice(),
        () => recorded.reads.slice(),
      );
      // eslint-disable-next-line no-await-in-loop -- one document at a time
      opened.push(await documentOutcome(opening));
      count(tally, reference, bytes, reads);
    }
  }

  expect(read).toStrictEqual(expected);
  expect(opened).toStrictEqual(expected);
  expect(tally).toStrictEqual(TALLY);
});

function count(
  tally: typeof TALLY,
  reference: DocumentOutcome,
  archive: Uint8Array,
  reads: ReadonlyArray<readonly [number, number]>,
) {
  tally.readings++;
  if ('refused' in reference) {
    tally.refused++;
    return;
  }
  tally.read++;
  tally.dataFiles += reference.document.data.length;
  tally.attachments += reference.document.attachments.length;
  tally.ownFileReadsWhenOpened += storedFileReads(archive, reads, (name) =>
    OWN_FILES.test(name),
  );
  tally.storedReadsWhenOpened += storedFileReads(
    archive,
    reads,
    (name) => !OWN_FILES.test(name),
  );
}
