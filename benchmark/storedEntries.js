/**
 * A/B of writeArchive in one process on the same archives: as it is, every
 * entry deflated (storedEntries/deflated.js), against the one writing the
 * entries marked stored as they are, their CRC-32 and sizes in their local
 * headers (storedEntries/stored.js). The entries stand in for what the image
 * site stores: originals compressed already and, where its owner chose so,
 * every original and the figure. The suites of benchmark/writeArchive.js
 * check that both write the same files, laid out in order and identical to
 * their inputs, and tell which entries each wrote stored and how many of
 * those a data descriptor follows, then time each set: ms per archive, ns per
 * byte of input and, in Node, how long the calling thread was busy per
 * archive. Node starts no worker; Bun and Chromium start zip.js's, which
 * compute the CRC-32 of a stored entry too.
 *
 *   node benchmark/storedEntries.js [set...]
 *   bun benchmark/storedEntries.js [set...]
 *   node benchmark/storedEntries/browser.js [set...]   (a page of headless Chromium)
 *
 * The sets (storedEntries/sets.js): islets, bacteria, frames, j1, stack; all
 * of them when none is named.
 */

import { runSuites } from './storedEntries/suites.js';
import { runHere } from './writeArchive/runtime.js';

await runHere(runSuites);
