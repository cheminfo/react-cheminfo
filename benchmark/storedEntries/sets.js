// The archives the suites of benchmark/storedEntries.js write: the seeded
// stand-ins of benchmark/writeArchive/sets.js and the islets' one PNG, each
// entry marked stored where the image site stores it. An original compressed
// already is stored (the islets' PNG, the 323 and the 240 PNG frames), and
// where the site's owner chose to store every original and the figure, so are
// J1's TIFF, J1's figure and the 126 MB stack. Nothing here imports a Node
// module.

import { XSadd } from 'ml-xsadd';

import {
  buildSet as buildWriteArchiveSet,
  incompressibleBytes,
  warmEntries as writeArchiveWarmEntries,
} from '../writeArchive/sets.js';

/** The sets, in the order they are timed when none is named. */
export const SET_NAMES = ['islets', 'bacteria', 'frames', 'j1', 'stack'];

// The size of the islets' PNG, image_cells.png in the image site's fixtures.
const ISLETS_BYTES = 1_419_151;
// J1's entries stored when every original and the figure are.
const J1_STORED = new Set([
  'PI-Ag_2-2_0010.image.svg',
  'images/a/PI-Ag_2-2_0010.tif',
]);

/**
 * One set's entries, as writeArchive takes them, each marked stored where the
 * image site stores it.
 * @param {string} name - One of SET_NAMES.
 * @returns {{ name: string, label: string, entries: Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }> }} The set.
 */
export function buildSet(name) {
  if (name === 'islets') {
    return {
      name,
      label: "the islets' 1.4 MB PNG, compressed already, stored",
      entries: [
        {
          path: 'images/a/image_cells.png',
          content: new Blob([
            incompressibleBytes(new XSadd(1003), ISLETS_BYTES),
          ]),
          stored: true,
        },
      ],
    };
  }
  const set = buildWriteArchiveSet(name);
  if (name === 'j1') {
    return {
      ...set,
      label: `${set.label}; the figure and the TIFF stored`,
      entries: set.entries.map((entry) =>
        J1_STORED.has(entry.path) ? { ...entry, stored: true } : entry,
      ),
    };
  }
  return {
    ...set,
    label: `${set.label}; every one stored`,
    entries: set.entries.map((entry) => ({ ...entry, stored: true })),
  };
}

/**
 * The archive each variant writes before anything is timed: every kind of
 * content, the empty ones included, once deflated and once marked stored.
 * @returns {Array<{ path: string, content: string | Blob | Uint8Array, stored?: boolean }>} The entries.
 */
export function warmEntries() {
  const entries = [];
  for (const entry of writeArchiveWarmEntries()) {
    entries.push(entry, {
      ...entry,
      path: `${entry.path}.stored`,
      stored: true,
    });
  }
  return entries;
}
