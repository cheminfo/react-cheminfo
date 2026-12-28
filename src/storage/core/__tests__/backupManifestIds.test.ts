/**
 * A backup is a file anybody can edit, so a draft's identifier is read only
 * when it is one this library could have written.
 */

import { expect, test } from 'vitest';

import type { ArchiveFile } from '../archiveFiles.ts';
import { readBackupManifest } from '../backupManifest.ts';

function manifestOf(draftIds: unknown[]): ArchiveFile[] {
  const text = JSON.stringify({
    generator: 'notes.cheminfo.org',
    version: 1,
    exportedAt: 5,
    documents: [
      { id: '../kept', name: 'Kept', savedAt: 1, path: 'a/kept.note' },
    ],
    drafts: draftIds.map((id) => ({
      id,
      path: 'drafts/one.note',
      createdAt: 1,
      updatedAt: 2,
    })),
  });
  return [
    {
      path: 'manifest.json',
      bytes: new TextEncoder().encode(text),
      text: () => text,
    },
  ];
}

test('a draft whose identifier is not a plain word is left out of the table of contents', async () => {
  const found = await readBackupManifest(
    manifestOf([
      'abc-123_DEF',
      '../escape',
      'with space',
      '',
      'x'.repeat(65),
      'x'.repeat(64),
      42,
    ]),
  );

  expect(found?.manifest.drafts.map((draft) => draft.id)).toStrictEqual([
    'abc-123_DEF',
    'x'.repeat(64),
  ]);
});

test('a document keeps whatever identifier its backup gave it', async () => {
  const found = await readBackupManifest(manifestOf([]));

  expect(found?.manifest.documents).toStrictEqual([
    { id: '../kept', name: 'Kept', savedAt: 1, path: 'a/kept.note' },
  ]);
});
