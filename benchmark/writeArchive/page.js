/**
 * A benchmark's suites in a page of headless Chromium, the thread a site saves
 * from: there Chromium deflates a CompressionStream on the thread that writes
 * to it, and zip.js's workers take that work off it. CDP tells how long the
 * page's thread was busy (Performance.getMetrics, TaskDuration) and a
 * PerformanceObserver its long tasks. A module of checks, when there is one,
 * runs first in a page whose CSP forbids workers and in one with no policy;
 * what a page does not catch, or logs as an error, is printed too. The pages
 * load benchmark.js, zip.js, ml-xsadd and the modules of benchmark/ from a
 * local origin the browser is answered on.
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH. CORES=<n> makes the pages say they
 * have n cores (navigator.hardwareConcurrency, the number of workers zip.js
 * starts at most), for a run pinned to n CPUs with taskset.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, relative, sep } from 'node:path';
import { env, stdout } from 'node:process';

import { chromium } from '@playwright/test';

const ORIGIN = 'https://benchmark.test';
const BENCHMARK = dirname(import.meta.dirname);
const fromHere = createRequire(import.meta.url);
const fromBenchmark = createRequire(fromHere.resolve('benchmark'));
const ZIP = dirname(fromHere.resolve('@zip.js/zip.js/package.json'));
const XSADD = join(
  dirname(fromHere.resolve('ml-xsadd/package.json')),
  'lib-esm/XSadd.js',
);
const SCRIPTS = new Map([
  ['/lodash.js', fromBenchmark.resolve('lodash')],
  ['/platform.js', fromBenchmark.resolve('platform')],
  ['/benchmark.js', fromHere.resolve('benchmark')],
  ['/xsadd.js', XSADD],
]);
const CORES = env.CORES === undefined ? undefined : Number(env.CORES);

/**
 * Run a benchmark's suites in a page of headless Chromium, printing what the
 * page prints.
 * @param {object} options - What to run.
 * @param {string} options.title - The pages' title.
 * @param {string} options.suites - The module under benchmark/ whose `runSuites` the page runs, e.g. `writeArchive/suites.js`.
 * @param {string} [options.checks] - The module under benchmark/ whose `runChecks(print, workers)` runs first, in a page whose CSP forbids workers and in one with no policy; none when left out.
 * @param {string[]} options.sets - The sets to time; the suites' own when empty.
 * @returns {Promise<void>} When the suites have run and the browser is closed.
 */
export async function runInPage({ title, suites, checks, sets }) {
  const page = `<!doctype html>
<title>${title}</title>
<script type="importmap">
{ "imports": { "@zip.js/zip.js": "/zip/index.js", "ml-xsadd": "/xsadd.js" } }
</script>
<script src="/lodash.js"></script>
<script src="/platform.js"></script>
<script src="/benchmark.js"></script>`;
  const browser = await chromium.launch({ executablePath: env.CHROMIUM });
  try {
    const context = await browser.newContext();
    await context.route(`${ORIGIN}/**`, (route) => answer(route, page));
    await context.addInitScript(instrument, CORES ?? null);
    await context.exposeFunction('printLine', (line) => {
      stdout.write(`${line}\n`);
    });
    // What a page did not catch, a rejection a copy left behind included, and
    // what it logged as an error.
    context.on('weberror', (webError) => {
      stdout.write(`  page error: ${webError.error().message}\n`);
    });
    context.on('console', (message) => {
      if (message.type() === 'error') {
        stdout.write(`  console error: ${message.text().slice(0, 160)}\n`);
      }
    });

    if (checks !== undefined) {
      const guarded = await context.newPage();
      await guarded.goto(`${ORIGIN}/csp`);
      stdout.write("checks, in a page whose CSP says worker-src 'none':\n");
      await guarded.evaluate(checksInPage, `/bench/${checks}`);
      await guarded.close();
    }

    const timing = await context.newPage();
    await timing.goto(`${ORIGIN}/`);
    if (checks !== undefined) {
      stdout.write('checks, in a page with no policy:\n');
      await timing.evaluate(checksInPage, `/bench/${checks}`);
    }
    const client = await context.newCDPSession(timing);
    await client.send('Performance.enable');
    await timing.exposeFunction('pageThreadTime', async () => {
      const { metrics } = await client.send('Performance.getMetrics');
      return 1000 * metrics.find(({ name }) => name === 'TaskDuration').value;
    });
    await timing.evaluate(
      async ({ module, sets: named, version }) => {
        const { runSuites } = await import(
          new URL(module, document.baseURI).href
        );
        let printed = Promise.resolve();
        await runSuites({
          Benchmark: globalThis.Benchmark,
          print: (line) => {
            printed = printed.then(() => globalThis.printLine(line));
          },
          environment: `a page of Chromium ${version}, navigator.hardwareConcurrency ${navigator.hardwareConcurrency}`,
          ...(named.length > 0 ? { sets: named } : {}),
          threadTime: () => globalThis.pageThreadTime(),
          longTasks: () => Promise.resolve([...globalThis.longTaskDurations]),
        });
        await printed;
      },
      { module: `/bench/${suites}`, sets, version: browser.version() },
    );
  } finally {
    await browser.close();
  }
}

function answer(route, page) {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/' || pathname === '/csp') {
    return route.fulfill({
      body: page,
      contentType: 'text/html',
      headers:
        pathname === '/csp'
          ? { 'content-security-policy': "worker-src 'none'" }
          : {},
    });
  }
  const file = fileOf(pathname);
  if (file === undefined) return route.fulfill({ status: 404 });
  return route.fulfill({
    body: readFileSync(file),
    contentType:
      extname(file) === '.wasm' ? 'application/wasm' : 'text/javascript',
  });
}

// The file a path names: one of the scripts, a file of zip.js, or a module of
// benchmark/, never anything outside it.
function fileOf(pathname) {
  if (SCRIPTS.has(pathname)) return SCRIPTS.get(pathname);
  if (pathname.startsWith('/zip/')) return join(ZIP, pathname.slice(5));
  if (!pathname.startsWith('/bench/') || extname(pathname) !== '.js') {
    return undefined;
  }
  const file = join(BENCHMARK, pathname.slice(7));
  const inside = relative(BENCHMARK, file);
  return inside.startsWith(`..${sep}`) ? undefined : file;
}

// Runs in every page before its scripts: the cores it says it has, a count of
// the workers it constructs and of those whose script does not start, and
// its long tasks.
function instrument(cores) {
  if (cores !== null) {
    Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', {
      get: () => cores,
    });
  }
  const workers = { started: 0, failed: 0 };
  globalThis.workerCounts = () => ({ ...workers });
  const NativeWorker = globalThis.Worker;
  globalThis.Worker = class extends NativeWorker {
    constructor(url, options) {
      try {
        super(url, options);
      } catch (error) {
        workers.failed++;
        throw error;
      }
      workers.started++;
      this.addEventListener('error', () => workers.failed++);
    }
  };
  globalThis.longTaskDurations = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      globalThis.longTaskDurations.push(entry.duration);
    }
  }).observe({ type: 'longtask', buffered: true });
}

async function checksInPage(module) {
  const { runChecks } = await import(new URL(module, document.baseURI).href);
  let printed = Promise.resolve();
  await runChecks(
    (line) => {
      printed = printed.then(() => globalThis.printLine(line));
    },
    () => globalThis.workerCounts(),
  );
  await printed;
}
