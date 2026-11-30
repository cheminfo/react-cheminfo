/**
 * The suites of benchmark/writeArchive.js in a page of headless Chromium, the
 * thread a site saves from: there Chromium deflates a CompressionStream on the
 * thread that writes to it, so today's archives keep the page's thread busy
 * for as long as they take. CDP tells how long the page's thread was busy
 * (Performance.getMetrics, TaskDuration) and a PerformanceObserver its long
 * tasks. Before timing, browserChecks.js looks at what each copy does in a
 * page with no policy and in one whose CSP forbids workers; what a page does
 * not catch, or logs as an error, is printed too. The pages load benchmark.js,
 * zip.js, ml-xsadd and the suites from a local origin the browser is answered
 * on.
 *
 *   node benchmark/writeArchive/browser.js [set...]
 *
 * CHROMIUM=<executable> runs another Chromium than Playwright's own, with the
 * libraries it needs on LD_LIBRARY_PATH. CORES=<n> makes the pages say they
 * have n cores (navigator.hardwareConcurrency, the number of workers zip.js
 * starts at most), for a run pinned to n CPUs with taskset.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';
import { argv, env, stdout } from 'node:process';

import { chromium } from '@playwright/test';

const ORIGIN = 'https://benchmark.test';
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
const MODULES = new Set([
  'browserChecks.js',
  'oneByOne.js',
  'sets.js',
  'suites.js',
  'together.js',
]);
const PAGE = `<!doctype html>
<title>writeArchive</title>
<script type="importmap">
{ "imports": { "@zip.js/zip.js": "/zip/index.js", "ml-xsadd": "/xsadd.js" } }
</script>
<script src="/lodash.js"></script>
<script src="/platform.js"></script>
<script src="/benchmark.js"></script>`;
const CORES = env.CORES === undefined ? undefined : Number(env.CORES);

const browser = await chromium.launch({ executablePath: env.CHROMIUM });
try {
  const context = await browser.newContext();
  await context.route(`${ORIGIN}/**`, (route) => answer(route));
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

  const guarded = await context.newPage();
  await guarded.goto(`${ORIGIN}/csp`);
  stdout.write("checks, in a page whose CSP says worker-src 'none':\n");
  await guarded.evaluate(checksInPage);
  await guarded.close();

  const page = await context.newPage();
  await page.goto(`${ORIGIN}/`);
  stdout.write('checks, in a page with no policy:\n');
  await page.evaluate(checksInPage);
  const client = await context.newCDPSession(page);
  await client.send('Performance.enable');
  await page.exposeFunction('pageThreadTime', async () => {
    const { metrics } = await client.send('Performance.getMetrics');
    return 1000 * metrics.find(({ name }) => name === 'TaskDuration').value;
  });
  await page.evaluate(
    async ({ sets, version }) => {
      const { runSuites } = await import(
        new URL('suites.js', document.baseURI).href
      );
      let printed = Promise.resolve();
      await runSuites({
        Benchmark: globalThis.Benchmark,
        print: (line) => {
          printed = printed.then(() => globalThis.printLine(line));
        },
        environment: `a page of Chromium ${version}, navigator.hardwareConcurrency ${navigator.hardwareConcurrency}`,
        ...(sets.length > 0 ? { sets } : {}),
        threadTime: () => globalThis.pageThreadTime(),
        longTasks: () => Promise.resolve([...globalThis.longTaskDurations]),
      });
      await printed;
    },
    { sets: argv.slice(2), version: browser.version() },
  );
} finally {
  await browser.close();
}

function answer(route) {
  const { pathname } = new URL(route.request().url());
  if (pathname === '/' || pathname === '/csp') {
    return route.fulfill({
      body: PAGE,
      contentType: 'text/html',
      headers:
        pathname === '/csp'
          ? { 'content-security-policy': "worker-src 'none'" }
          : {},
    });
  }
  let file = SCRIPTS.get(pathname);
  if (pathname.startsWith('/zip/')) file = join(ZIP, pathname.slice(5));
  if (MODULES.has(pathname.slice(1))) {
    file = join(import.meta.dirname, pathname.slice(1));
  }
  if (file === undefined) return route.fulfill({ status: 404 });
  return route.fulfill({
    body: readFileSync(file),
    contentType:
      extname(file) === '.wasm' ? 'application/wasm' : 'text/javascript',
  });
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

async function checksInPage() {
  const { runChecks } = await import(
    new URL('browserChecks.js', document.baseURI).href
  );
  let printed = Promise.resolve();
  await runChecks(
    (line) => {
      printed = printed.then(() => globalThis.printLine(line));
    },
    () => globalThis.workerCounts(),
  );
  await printed;
}
