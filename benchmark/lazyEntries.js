/**
 * A/B of reopening a project in one process on the same archives: readArchive
 * as react-cheminfo reads it at commit 6794963 (lazyEntries/today.js), every
 * file read whole through zip.js, then each original copied into a Blob as
 * the image site's archivedFiles does; against the new readArchive
 * (lazyEntries/read.js), each file stored as it is read straight from its
 * place in the archive, then copied as today; and against openArchive
 * (lazyEntries/opened.js), each original stored as it is a slice of the
 * archive, nothing of it read or copied. Each project holds J1's figure,
 * deflated, beside originals stored as they are: the image site's projects
 * once it stores its originals. The suites (lazyEntries/suites.js) check that
 * every variant gives the figure and each original as written, then time each
 * project: ms per reopening, ns per byte of originals and, in Node, how long
 * the calling thread was busy. The originals are read later, by the engine,
 * whichever way they were reopened; that read is not timed.
 *
 *   node benchmark/lazyEntries.js [set...]
 *   bun benchmark/lazyEntries.js [set...]
 *   node benchmark/lazyEntries/browser.js [set...]   (a page of headless Chromium)
 *
 * The sets (lazyEntries/sets.js): stack, frames, bacteria, j1, j1-deflated;
 * all of them when none is named.
 */

import { runSuites } from './lazyEntries/suites.js';
import { runHere } from './writeArchive/runtime.js';

await runHere(runSuites);
