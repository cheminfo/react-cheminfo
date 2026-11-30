// The projects the suites of benchmark/lazyEntries.js reopen, built from the
// seeded stand-ins of benchmark/writeArchive/sets.js and
// benchmark/storedEntries/sets.js: J1's manifest, figure and attachments,
// deflated, beside originals stored as they are, the way the image site saves
// them once it stores its originals (the 126 MB stack, the 240 PNG frames, the
// 323 frames of the bacteria movie, J1's TIFF); and J1's project as it is
// saved today, nothing stored. Nothing here imports a Node module.

import { XSadd } from 'ml-xsadd';

import {
  buildSet as buildStoredSet,
  warmEntries as storedWarmEntries,
} from '../storedEntries/sets.js';
import {
  buildSet as buildWriteArchiveSet,
  incompressibleBytes,
} from '../writeArchive/sets.js';

/** The sets, in the order they are timed when none is named. */
export const SET_NAMES = ['stack', 'frames', 'bacteria', 'j1', 'j1-deflated'];

/** Where a project keeps its originals. */
export const ORIGINALS = 'images/';

/**
 * One project's entries, as writeArchive takes them, each original stored
 * where the set says.
 * @param {string} name - One of SET_NAMES.
 * @returns {{ name: string, label: string, entries: Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }> }} The set.
 */
export function buildSet(name) {
  const j1 = buildWriteArchiveSet('j1');
  if (name === 'j1-deflated') {
    return {
      name,
      label: `${j1.label}, nothing stored: a project as saved today`,
      entries: j1.entries,
    };
  }
  if (name === 'j1') {
    return {
      name,
      label: `${j1.label}; the TIFF stored`,
      entries: j1.entries.map((entry) =>
        entry.path.startsWith(ORIGINALS) ? { ...entry, stored: true } : entry,
      ),
    };
  }
  const originals = buildStoredSet(name);
  const beside = j1.entries.filter(({ path }) => !path.startsWith(ORIGINALS));
  return {
    name,
    label: `${originals.label}, beside J1's figure and attachments, deflated`,
    entries: [...beside, ...originals.entries],
  };
}

/**
 * The project each variant reopens before anything is timed: every kind of
 * content, the empty ones included, once deflated and once stored, beside two
 * originals, one stored and one deflated.
 * @returns {Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }>} The entries.
 */
export function warmEntries() {
  const random = new XSadd(2);
  return [
    ...storedWarmEntries(),
    {
      path: `${ORIGINALS}warm/frame.png`,
      content: incompressibleBytes(random, 100_003),
      stored: true,
    },
    {
      path: `${ORIGINALS}warm/samples.bin`,
      content: incompressibleBytes(random, 65_537),
    },
  ];
}
