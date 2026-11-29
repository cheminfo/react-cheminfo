/**
 * A/B of yieldToBrowser where no page is on screen — a worker, a background
 * tab, a test, a server — in one process on the same work: react-cheminfo
 * 0.152.1 hands the thread back with a timeout (timeout.js), the new code
 * with a message on a channel of its own (channel.js); a channel kept for the
 * thread's life (reusedChannel.js) is measured beside them and not shipped.
 * The suites (yieldToBrowser/suites.js) time 100 hand-backs in a row, then a
 * loop of 96 items of about a millisecond handed back every 12 ms, with the
 * share of its time spent waiting for its turns. They check first that both
 * runInChunks copies give the same events on the same items.
 *
 *   node benchmark/yieldToBrowser.js
 *   bun benchmark/yieldToBrowser.js
 *   node benchmark/yieldToBrowser/browser.js   (the same suites in a worker of headless Chromium)
 */

import { stdout, version, versions } from 'node:process';

import Benchmark from 'benchmark';

import { runSuites } from './yieldToBrowser/suites.js';

await runSuites({
  Benchmark,
  print: (line) => stdout.write(`${line}\n`),
  environment:
    versions.bun === undefined ? `node ${version}` : `bun ${versions.bun}`,
});
