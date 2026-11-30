// The suites of benchmark/storedEntries.js: writeArchive as it is, every entry
// deflated (deflated.js), against the one writing the entries marked stored
// as they are (stored.js), run by the suites of benchmark/writeArchive.js.
// Nothing here imports a Node module.

import { BlobReader, ZipReader } from '@zip.js/zip.js';

import {
  checked,
  runSuites as runWriteArchiveSuites,
} from '../writeArchive/suites.js';

import { writeArchiveDeflated } from './deflated.js';
import { SET_NAMES, buildSet, warmEntries } from './sets.js';
import { writeArchiveStored } from './stored.js';

/** What benchmark/storedEntries.js times, on the sets of sets.js. */
export const STORED_ENTRIES_SUITE = {
  title: 'writeArchive, entries marked stored',
  variants: [
    { name: 'today: every entry deflated', write: writeArchiveDeflated },
    { name: 'new: the marked ones stored', write: writeArchiveStored },
  ],
  setNames: SET_NAMES,
  buildSet,
  warmEntries,
  check: checkedStored,
};

/**
 * Run the suites of benchmark/storedEntries.js, printing one line per
 * measurement.
 * @param {object} options - What the runtime offers, as the runSuites of benchmark/writeArchive/suites.js takes it, the suite left out.
 * @returns {Promise<void>} When every suite has run.
 */
export function runSuites(options) {
  return runWriteArchiveSuites({ ...options, suite: STORED_ENTRIES_SUITE });
}

// One archive checked as benchmark/writeArchive.js checks its own, then
// written again to tell how each entry is written: stored (ZIP's method 0)
// where it is marked so, deflated where it is not, and how many of those
// stored a data descriptor follows rather than their CRC-32 and sizes being
// in their local headers.
async function checkedStored(write, entries, inputs) {
  const line = await checked(write, entries, inputs);
  const reader = new ZipReader(new BlobReader(await write(entries)), {
    useWebWorkers: false,
  });
  const read = await reader.getEntries();
  await reader.close();
  let marked = 0;
  let storedMarked = 0;
  let storedOthers = 0;
  let described = 0;
  for (let index = 0; index < read.length; index++) {
    const stored = read[index].compressionMethod === 0;
    if (entries[index].stored) marked++;
    if (stored && entries[index].stored) storedMarked++;
    if (stored && !entries[index].stored) storedOthers++;
    if (stored && read[index].bitFlag.dataDescriptor) described++;
  }
  const deflated = read.length - storedMarked - storedOthers;
  return `${line}; stored ${storedMarked} of the ${marked} marked and ${storedOthers} others, ${described} of them with a data descriptor; deflated ${deflated}`;
}
