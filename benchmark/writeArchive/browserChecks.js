// What each writeArchive copy does in a page of Chromium, checked before
// browser.js times them: the archive it writes, how many workers zip.js
// starts for it, and how long an archive with an entry that cannot be read
// takes to fail. browser.js runs them in a page with no policy and in one
// whose CSP forbids every worker. Nothing here imports a Node module.

import { writeArchiveOneByOne } from './oneByOne.js';
import { warmEntries } from './sets.js';
import { checked, digestsOf } from './suites.js';
import { writeArchiveTogether } from './together.js';

const COPIES = [
  ['today', writeArchiveOneByOne],
  ['new', writeArchiveTogether],
];
const UNREADABLE = 'the file changed on disk';

/**
 * Run the checks, printing one line each.
 * @param {(line: string) => void} print - Writes one line.
 * @param {() => { started: number, failed: number }} workers - The workers the page has constructed so far, and those whose script did not start.
 * @returns {Promise<void>} When every check has run.
 */
export async function runChecks(print, workers) {
  const warm = warmEntries();
  const inputs = await digestsOf(warm);
  for (const [name, write] of COPIES) {
    const before = workers();
    const start = performance.now();
    // eslint-disable-next-line no-await-in-loop -- each copy checked alone
    const line = await checked(write, warm, inputs);
    print(
      `  ${name}: ${line}; ${(performance.now() - start).toFixed(0)} ms, ${countsSince(workers(), before)}`,
    );
  }
  for (const [name, write] of COPIES) {
    const before = workers();
    const start = performance.now();
    // eslint-disable-next-line no-await-in-loop -- each copy checked alone
    const outcome = await write(unreadableEntries()).then(
      (archive) => `written (${archive.size} bytes)`,
      (error) => `refused: ${error.message}`,
    );
    print(
      `  ${name}, an entry that cannot be read second of four: ${outcome} after ${(performance.now() - start).toFixed(0)} ms, ${countsSince(workers(), before)}`,
    );
  }
}

function countsSince(now, before) {
  return `${now.started - before.started} workers started, ${now.failed - before.failed} failed to start`;
}

// Two 8 MB entries around one whose bytes cannot be read, then a text.
function unreadableEntries() {
  const big = new Uint8Array(8_000_000);
  for (let index = 0; index < big.length; index++) {
    big[index] = Math.imul(index, 2_654_435_761) >>> 24;
  }
  return [
    { path: 'first.bin', content: new Blob([big]) },
    { path: 'unreadable.bin', content: new UnreadableBlob([big]) },
    { path: 'third.bin', content: new Blob([big]) },
    { path: 'notes.txt', content: 'notes' },
  ];
}

// A file that went away after it was picked: its stream fails at once.
class UnreadableBlob extends Blob {
  stream() {
    return new ReadableStream({
      pull(controller) {
        controller.error(new Error(UNREADABLE));
      },
    });
  }
}
