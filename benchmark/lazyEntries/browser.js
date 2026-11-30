/**
 * The suites of benchmark/lazyEntries.js in a page of headless Chromium
 * (benchmark/writeArchive/page.js), the thread a site reopens a project on.
 *
 *   node benchmark/lazyEntries/browser.js [set...]
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH.
 */

import { argv } from 'node:process';

import { runInPage } from '../writeArchive/page.js';

await runInPage({
  title: 'lazyEntries',
  suites: 'lazyEntries/suites.js',
  sets: argv.slice(2),
});
