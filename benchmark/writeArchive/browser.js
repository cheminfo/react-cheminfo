/**
 * The suites of benchmark/writeArchive.js in a page of headless Chromium
 * (page.js), the thread a site saves from: there Chromium deflates a
 * CompressionStream on the thread that writes to it, so today's archives keep
 * the page's thread busy for as long as they take. Before timing,
 * browserChecks.js looks at what each copy does in a page with no policy and
 * in one whose CSP forbids workers.
 *
 *   node benchmark/writeArchive/browser.js [set...]
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH. CORES=<n> makes the pages say they
 * have n cores (navigator.hardwareConcurrency, the number of workers zip.js
 * starts at most), for a run pinned to n CPUs with taskset.
 */

import { argv } from 'node:process';

import { runInPage } from './page.js';

await runInPage({
  title: 'writeArchive',
  suites: 'writeArchive/suites.js',
  checks: 'writeArchive/browserChecks.js',
  sets: argv.slice(2),
});
