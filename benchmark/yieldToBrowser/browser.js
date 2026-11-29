/**
 * The suites of benchmark/yieldToBrowser.js in a dedicated worker of headless
 * Chromium, the thread the image site's engine runs on: there a timeout set
 * from inside a timeout five deep waits at least 4 ms. The page loads
 * benchmark.js and the same suites.js from a local origin the browser is
 * answered on, and prints what the worker reports.
 *
 *   node benchmark/yieldToBrowser/browser.js
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { env, stdout } from 'node:process';

import { chromium } from '@playwright/test';

const ORIGIN = 'https://benchmark.test';
const fromHere = createRequire(import.meta.url);
const fromBenchmark = createRequire(fromHere.resolve('benchmark'));
const FILES = new Map([
  ['/lodash.js', fromBenchmark.resolve('lodash')],
  ['/platform.js', fromBenchmark.resolve('platform')],
  ['/benchmark.js', fromHere.resolve('benchmark')],
  ['/suites.js', join(import.meta.dirname, 'suites.js')],
  ['/timeout.js', join(import.meta.dirname, 'timeout.js')],
  ['/channel.js', join(import.meta.dirname, 'channel.js')],
  ['/reusedChannel.js', join(import.meta.dirname, 'reusedChannel.js')],
]);

const browser = await chromium.launch({ executablePath: env.CHROMIUM });
try {
  const environment = `a worker of Chromium ${browser.version()}`;
  // A classic worker, so benchmark.js and its two dependencies load as the
  // scripts they are; the suites are a module it imports.
  const worker = `importScripts('/lodash.js', '/platform.js', '/benchmark.js');
import('/suites.js')
  .then(({ runSuites }) =>
    runSuites({
      Benchmark,
      print: (line) => postMessage({ line }),
      environment: ${JSON.stringify(environment)},
    }),
  )
  .then(
    () => postMessage({ done: true }),
    (error) => postMessage({ error: String(error) }),
  );
`;
  const page = await browser.newPage();
  await page.route(`${ORIGIN}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/') {
      return route.fulfill({
        body: '<!doctype html><title>yieldToBrowser</title>',
        contentType: 'text/html',
      });
    }
    if (pathname === '/worker.js') {
      return route.fulfill({ body: worker, contentType: 'text/javascript' });
    }
    const file = FILES.get(pathname);
    if (file === undefined) return route.fulfill({ status: 404 });
    return route.fulfill({
      body: readFileSync(file),
      contentType: 'text/javascript',
    });
  });
  await page.goto(`${ORIGIN}/`);
  await page.exposeFunction('printLine', (line) => {
    stdout.write(`${line}\n`);
  });
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        // Each line printed before the next, and all of them before the end.
        let printed = Promise.resolve();
        const suites = new Worker('/worker.js');
        suites.addEventListener('error', (event) => {
          reject(new Error(event.message));
        });
        suites.addEventListener('message', ({ data }) => {
          if (data.line !== undefined) {
            printed = printed.then(() => globalThis.printLine(data.line));
          } else if (data.done) {
            void printed.then(resolve);
          } else {
            reject(new Error(data.error));
          }
        });
      }),
  );
} finally {
  await browser.close();
}
