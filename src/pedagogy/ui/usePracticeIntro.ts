import { useState } from 'react';

import { EMBED_PARAM } from '../../share/core/config.ts';
import {
  readStorageEntry,
  versionedStorageKey,
  writeStorageEntry,
} from '../../state/core/storageEntry.ts';

/** Whether a page's note is on show, and what closes or opens it. */
export interface PracticeIntroState {
  /** Whether the note is on show. */
  shown: boolean;
  /** Close the note, and keep it closed on the next visit. */
  close: () => void;
  /** Show the note again, until it is closed again. */
  open: () => void;
}

/**
 * Whether a practice page says how it is worked: on a first visit, until the
 * note is closed, and again whenever the help glyph beside the title is
 * clicked. A framed page leaves it out, since the course around it explains
 * the exercise.
 * @param page - The page explained, which names where its closing is kept.
 * @returns The note's state.
 */
export function usePracticeIntro(page: string): PracticeIntroState {
  const key = versionedStorageKey(`practice-intro:${page}`, 1);
  const [state, setState] = useState(() => ({ page, shown: startsShown(key) }));
  if (state.page !== page) setState({ page, shown: startsShown(key) });

  return {
    shown: state.shown,
    close: () => {
      writeStorageEntry(key, true);
      setState({ page, shown: false });
    },
    open: () => {
      if (isFramed()) return;
      writeStorageEntry(key, false);
      setState({ page, shown: true });
    },
  };
}

function startsShown(key: string): boolean {
  return !isFramed() && readStorageEntry(key) !== true;
}

function isFramed(): boolean {
  const search = globalThis.location?.search;
  return search !== undefined && new URLSearchParams(search).has(EMBED_PARAM);
}
