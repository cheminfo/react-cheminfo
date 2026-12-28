import type { ArchiveFile } from './archiveFiles.ts';
import type { BackupEntryCodec } from './backupEntries.ts';
import { readBackupEntry } from './backupEntries.ts';
import type { Draft, DraftStore } from './createDraftStore.ts';
import type { DraftSession } from './draftSessionTypes.ts';

/** The drafts a site keeps several of, for a backup to carry. */
export interface BackupDrafts<D> {
  /** Where they are kept. */
  store: DraftStore<D>;
  /** The session keeping the one on screen. */
  session: DraftSession;
  /** The draft on screen, or null. */
  current: () => string | null;
}

/**
 * Put the drafts of a backup back: one replaces the draft of its identifier,
 * and one a tab holds comes back as a copy of its own, so restoring twice
 * changes nothing and no tab loses what it is editing.
 * @param drafts - Where the drafts are kept, and which one is on screen.
 * @param incoming - The drafts the backup holds.
 * @returns How many came back, and how many of them as copies.
 */
export async function restoreDrafts<D>(
  drafts: BackupDrafts<D>,
  incoming: Array<Draft<D>>,
): Promise<{ drafts: number; copies: number }> {
  const { store, session } = drafts;
  if (incoming.length === 0) return { drafts: 0, copies: 0 };
  const elsewhere = await session.heldElsewhere();
  const current = drafts.current();
  let copies = 0;
  const restored: Array<Draft<D>> = [];
  for (const draft of incoming) {
    if (elsewhere.has(draft.id)) {
      copies++;
      restored.push({ ...draft, id: crypto.randomUUID() });
    } else {
      restored.push(draft);
    }
  }
  const replacesCurrent =
    current !== null && restored.some((draft) => draft.id === current);
  if (replacesCurrent) session.discardPending();
  else await session.flush();
  await store.putMany(restored);
  session.changed();
  if (replacesCurrent && current !== null) {
    await session.open(current, { force: true });
  }
  return { drafts: restored.length, copies };
}

/**
 * The draft a lone file holds, for a codec that restores them: a file picked
 * in place of an archive, which becomes a draft of its own named after it.
 * @param codec - How the site reads an entry.
 * @param file - The file the visitor picked.
 * @returns The draft, or undefined when the file holds no document.
 */
export async function loneDraft<D>(
  codec: BackupEntryCodec<D>,
  file: Blob,
): Promise<Draft<D> | undefined> {
  let document: D | undefined;
  try {
    document = await codec.read(await file.text());
  } catch {
    return undefined;
  }
  if (document === undefined) return undefined;
  return newDraft(document, file instanceof File ? file.name : '');
}

/**
 * The drafts of the files an archive holds beside its table of contents, for a
 * codec that restores them: each file of the site's own format that the table
 * does not list becomes a draft of its own.
 * @param codec - How the site reads an entry.
 * @param files - The archive's files.
 * @param listed - The paths the table of contents lists.
 * @returns The drafts.
 */
export async function strayDrafts<D>(
  codec: BackupEntryCodec<D>,
  files: readonly ArchiveFile[],
  listed: ReadonlySet<string>,
): Promise<Array<Draft<D>>> {
  const ending = `.${codec.extension}`;
  const reading: Array<Promise<D | undefined>> = [];
  for (const file of files) {
    if (listed.has(file.path)) continue;
    if (!file.path.toLowerCase().endsWith(ending)) continue;
    reading.push(readBackupEntry(codec, file));
  }
  const drafts: Array<Draft<D>> = [];
  for (const document of await Promise.all(reading)) {
    if (document !== undefined) drafts.push(newDraft(document, ''));
  }
  return drafts;
}

function newDraft<D>(document: D, name: string): Draft<D> {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    document,
    createdAt: now,
    updatedAt: now,
    // The file it came from is on another computer: Save asks where again.
    ...(name === '' ? {} : { file: { name, modified: true } }),
  };
}
