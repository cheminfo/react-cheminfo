/**
 * The suites of benchmark/storedEntries.js in a page of headless Chromium
 * (benchmark/writeArchive/page.js), the thread a site saves from: zip.js's
 * workers deflate the entries there, and compute the CRC-32 of those stored.
 *
 *   node benchmark/storedEntries/browser.js [set...]
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH. CORES=<n> makes the pages say they
 * have n cores (navigator.hardwareConcurrency, the number of workers zip.js
 * starts at most), for a run pinned to n CPUs with taskset.
 */

import { argv } from 'node:process';

import { runInPage } from '../writeArchive/page.js';

await runInPage({
  title: 'storedEntries',
  suites: 'storedEntries/suites.js',
  sets: argv.slice(2),
});
