/**
 * A/B of writeArchive in one process on the same archives: react-cheminfo
 * 0.152.1 adds one entry after the other, each deflated on the calling thread
 * (writeArchive/oneByOne.js); the new code starts every entry at once, and
 * zip.js deflates them side by side in its workers where the runtime starts
 * them (writeArchive/together.js). The suites (writeArchive/suites.js) check
 * that both write the same entries, laid out in order and identical to their
 * inputs, then time each set: ms per archive, ns per byte of input and, in
 * Node, how long the calling thread was busy per archive. Node has no workers,
 * so there only the entries written side by side change, its deflate running
 * on libuv's threads already; Bun starts zip.js's workers.
 *
 *   node benchmark/writeArchive.js [set...]
 *   bun benchmark/writeArchive.js [set...]
 *   node benchmark/writeArchive/browser.js [set...]   (a page of headless Chromium)
 *
 * The sets (writeArchive/sets.js): j1, bacteria, frames, stack; all of them
 * when none is named.
 */

import { runHere } from './writeArchive/runtime.js';
import { runSuites } from './writeArchive/suites.js';

await runHere(runSuites);
