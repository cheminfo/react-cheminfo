/**
 * The last work a page reopens as it starts: the draft this tab held before a
 * reload, or else the newest draft no tab holds, while the page shows nothing
 * else. A draft that took the page down the last time it was opened is
 * skipped once.
 */

import { formatRelativeTime } from '../../format/core/relativeTime.ts';
import type { ChromeKey } from '../../i18n/core/chromeCatalog.ts';
import type { Language } from '../../i18n/core/languages.ts';
import type { MessageValues } from '../../i18n/core/messageValues.ts';

import type { DraftStore } from './createDraftStore.ts';
import type { RestoreGuard } from './createRestoreGuard.ts';
import type { TabClaims } from './createTabClaims.ts';

/** What reopening the last work reads and calls. */
export interface ReopenContext<D> {
  /** The drafts this tab and the others hold. */
  claims: TabClaims;
  /** Which draft took the page down the last time it was opened. */
  guard: RestoreGuard;
  /** Where the drafts are kept. */
  store: DraftStore<D>;
  /** Whether the page already shows work, which no draft replaces. */
  holdsWork: () => boolean;
  /** Show a draft, saying nothing when it cannot be. */
  open: (id: string, options: { quiet: boolean }) => Promise<boolean>;
  /** Say something to the visitor. */
  notify: (
    key: ChromeKey,
    values?: MessageValues,
    intent?: 'success' | 'danger',
  ) => void;
  /** The language things are said in. */
  language: () => Language;
}

/**
 * Reopen the last work of the page.
 * @param context - See {@link ReopenContext}.
 * @returns When it is done.
 */
export async function reopenLastWork<D>(
  context: ReopenContext<D>,
): Promise<void> {
  const { claims, store, open } = context;
  const remembered = claims.remembered();
  if (remembered !== undefined) {
    if (skipCrashed(context, remembered)) return;
    // A duplicated tab finds its draft held by the original, and starts empty.
    await open(remembered, { quiet: true });
    return;
  }
  const held = await claims.held();
  if (held === undefined) return;
  const kept = await store.list();
  const orphan = kept.find((draft) => !held.has(draft.id));
  if (!orphan || context.holdsWork()) return;
  if (skipCrashed(context, orphan.id)) return;
  if (await open(orphan.id, { quiet: true })) {
    context.notify('drafts.reopened', {
      when: formatRelativeTime(orphan.updatedAt, {
        locale: context.language(),
      }),
    });
  }
}

// Skipped once: the mark is cleared, so a reload tries the draft again.
function skipCrashed<D>(context: ReopenContext<D>, id: string): boolean {
  const { guard } = context;
  if (!guard.crashedOn(id)) return false;
  guard.finish(id);
  context.notify('drafts.crashed', undefined, 'danger');
  return true;
}
