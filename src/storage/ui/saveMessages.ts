import type { SaveOutcome } from '../core/documentSaverTypes.ts';

/** What a save said, for the site's status bar or toast. */
export interface SaveMessage {
  /** The sentence. */
  text: string;
  /** Whether it reports a success or a failure. */
  intent?: 'success' | 'danger';
}

/**
 * The sentence a save outcome is reported with.
 * @param outcome - What the save did.
 * @param t - The chrome's translator.
 * @returns The sentence, or `undefined` for an outcome that says nothing:
 * a choice or a name still to ask, a save cancelled.
 */
export function saveMessage(
  outcome: SaveOutcome,
  t: (key: string, values?: Record<string, string>) => string,
): SaveMessage | undefined {
  if (outcome.kind === 'empty') return { text: t('saving.empty') };
  if (outcome.kind === 'failed') {
    const { name, message, missingFolder } = outcome;
    const text =
      missingFolder === undefined
        ? t('saving.failed', { name, message })
        : t('folder.gone', { folder: missingFolder });
    return { text, intent: 'danger' };
  }
  if (outcome.kind !== 'saved') return undefined;
  const saved = savedSentence(outcome, t);
  const { note } = outcome;
  return {
    text:
      note === undefined || note.trim() === ''
        ? saved
        : t('saving.withNote', { saved, note }),
    intent: 'success',
  };
}

function savedSentence(
  outcome: Extract<SaveOutcome, { kind: 'saved' }>,
  t: (key: string, values?: Record<string, string>) => string,
): string {
  const { name, wanted, target } = outcome;
  if (wanted !== undefined) return t('saving.savedRenamed', { name, wanted });
  if (target === 'browser') return t('saving.savedBrowser', { name });
  if (target === 'download') return t('saving.downloaded', { name });
  return t('saving.saved', { name });
}

/**
 * How a folder is named to a reader: the chosen folder, then the folders
 * open inside it.
 * @param root - The chosen folder's name.
 * @param path - The folders open inside it.
 * @returns E.g. `Chemistry course › Week 3`.
 */
export function folderPathLabel(root: string, path: readonly string[]): string {
  return [root, ...path].join(' › ');
}
