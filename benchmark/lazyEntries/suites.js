// The suites of benchmark/lazyEntries.js, for any runtime with Blob and
// crypto.subtle: each project written once, then reopened by today's reader
// (today.js), the new readArchive (read.js) and openArchive (opened.js):
// checked first, then timed. Node and Bun run them from that file, a page of
// headless Chromium from lazyEntries/browser.js. No Node module is imported.

import { terminateWorkers } from '@zip.js/zip.js';

import { writeArchiveStored } from '../storedEntries/stored.js';

import { reopenOpened } from './opened.js';
import { reopenRead } from './read.js';
import { ORIGINALS, SET_NAMES, buildSet, warmEntries } from './sets.js';
import { reopenToday } from './today.js';

const MEASURE = { defer: true, minSamples: 30, minTime: 1 };
const WARM_ROUNDS = 3;

/** What is timed: today's reopening first. */
export const VARIANTS = [
  { name: 'today: read whole, originals copied', reopen: reopenToday },
  { name: 'new: read whole, stored ones sliced', reopen: reopenRead },
  { name: 'new: opened, stored ones sliced', reopen: reopenOpened },
];

/**
 * Run the suites, printing one line per measurement: every variant warmed,
 * then each project checked and timed, one variant at a time.
 * @param {object} options - What the runtime offers, and what to time.
 * @param {object} options.Benchmark - benchmark.js.
 * @param {(line: string) => void} options.print - Writes one line.
 * @param {string} options.environment - The runtime and its version.
 * @param {string[]} [options.sets] - The sets to time; SET_NAMES when left out.
 * @param {() => Promise<number>} [options.threadTime] - How long the calling thread has been busy so far, in ms, where the runtime tells it.
 * @returns {Promise<void>} When every suite has run.
 */
export async function runSuites({
  Benchmark,
  print,
  environment,
  sets = SET_NAMES,
  threadTime,
}) {
  print(`reopening a project, ${environment}`);
  const warm = warmEntries();
  const warmArchive = await writeArchiveStored(warm);
  for (const { reopen } of VARIANTS) {
    for (let round = 0; round < WARM_ROUNDS; round++) {
      // eslint-disable-next-line no-await-in-loop -- one reopening after the other, each variant warmed alone
      const { originals } = await reopen(warmArchive);
      // eslint-disable-next-line no-await-in-loop -- the originals read as the engine reads them
      await Promise.all(originals.map((blob) => blob.arrayBuffer()));
    }
  }
  print(
    `each variant first reopened a project of the ${warm.length} entries of every kind ${WARM_ROUNDS} times, reading its originals`,
  );
  for (const name of sets) {
    const set = buildSet(name);
    // eslint-disable-next-line no-await-in-loop -- one project after the other, so they never compete
    const archive = await writeArchiveStored(set.entries);
    // eslint-disable-next-line no-await-in-loop -- one project after the other
    const written = await writtenOf(set.entries);
    print(
      `${set.label}: archive ${archive.size} bytes, ${written.digests.length} originals of ${written.bytes} bytes [${written.digest}]`,
    );
    for (const { name: variant, reopen } of VARIANTS) {
      // eslint-disable-next-line no-await-in-loop -- each variant checked alone
      const line = await checked(reopen, archive, written);
      print(`  ${variant.padEnd(38)} ${line}`);
    }
    const results = [];
    for (const variant of VARIANTS) {
      // eslint-disable-next-line no-await-in-loop -- each variant timed alone
      const result = await timed(Benchmark, variant, archive, threadTime);
      results.push(result);
      print(reportOf(variant.name, result, written.bytes));
    }
    print(ratiosOf(results));
  }
  await terminateWorkers();
}

// What a project was written with: its figure's text, and the SHA-256 of
// each original.
async function writtenOf(entries) {
  let figure = '';
  const digests = [];
  let bytes = 0;
  for (const { path, content } of entries) {
    if (path.startsWith(ORIGINALS)) {
      // eslint-disable-next-line no-await-in-loop -- one original read at a time
      const data = await bytesOf(content);
      bytes += data.length;
      // eslint-disable-next-line no-await-in-loop -- one original hashed at a time
      digests.push(await hex(data));
    } else if (figure === '' && path.endsWith('.svg')) {
      figure = content;
    }
  }
  const digest = await hex(new TextEncoder().encode(digests.join(',')));
  return { figure, digests, bytes, digest };
}

// One reopening, every original read whole: the figure and each original
// identical to those written.
async function checked(reopen, archive, written) {
  const { figure, originals } = await reopen(archive);
  const problems = [];
  if (figure !== written.figure) problems.push('the figure differs');
  if (originals.length !== written.digests.length) {
    problems.push(`${originals.length} originals`);
  }
  const digests = [];
  for (const [index, blob] of originals.entries()) {
    // eslint-disable-next-line no-await-in-loop -- one original read back at a time
    const digest = await hex(new Uint8Array(await blob.arrayBuffer()));
    if (digest !== written.digests[index]) {
      problems.push(`original ${index} differs`);
    }
    digests.push(digest);
  }
  const digest = await hex(new TextEncoder().encode(digests.join(',')));
  return problems.length === 0
    ? `the figure and the ${originals.length} originals identical to those written [${digest}]`
    : `DIFFERENT: ${problems.slice(0, 5).join(', ')}`;
}

// The calling thread's busy time is read before and after the whole
// measurement, and shared among the reopenings it timed.
async function timed(Benchmark, { name, reopen }, archive, threadTime) {
  let reopenings = 0;
  const busyBefore = await threadTime?.();
  const stats = await measure(Benchmark, name, async () => {
    await reopen(archive);
    reopenings++;
  });
  const busyAfter = await threadTime?.();
  return {
    stats,
    reopenings,
    busy:
      busyBefore === undefined || busyAfter === undefined
        ? undefined
        : busyAfter - busyBefore,
  };
}

function measure(Benchmark, name, run) {
  return new Promise((resolve, reject) => {
    const benchmark = new Benchmark(name, {
      ...MEASURE,
      fn: (deferred) => {
        run().then(
          () => deferred.resolve(),
          (error) => {
            benchmark.abort();
            reject(error);
          },
        );
      },
      onComplete: () => resolve(benchmark.stats),
      onError: () => reject(benchmark.error),
    });
    benchmark.run({ async: true });
  });
}

function reportOf(name, { stats, reopenings, busy }, bytes) {
  const wall = stats.mean * 1e3;
  const flag = stats.rme > 10 ? ' (above 10 %: not usable)' : '';
  let line = `  ${name.padEnd(38)} ${wall.toFixed(3).padStart(10)} ms per reopening ±${stats.rme.toFixed(1)} %${flag} (${stats.sample.length} samples), ${((wall * 1e6) / bytes).toFixed(3)} ns/B of originals`;
  if (busy !== undefined) {
    const thread = busy / reopenings;
    line += `; thread busy ${thread.toFixed(1)} ms per reopening (${((100 * thread) / wall).toFixed(1)} % of its wall time)`;
  }
  return `${line}; ${reopenings} reopenings`;
}

function ratiosOf([today, ...next]) {
  const ratios = [];
  for (const { stats } of next) {
    ratios.push(`${(stats.mean / today.stats.mean).toFixed(2)}×`);
  }
  return `  new / today, wall: read whole ${ratios[0]}, opened ${ratios[1]}`;
}

async function bytesOf(content) {
  if (typeof content === 'string') return new TextEncoder().encode(content);
  if (content instanceof Blob) {
    return new Uint8Array(await content.arrayBuffer());
  }
  return content;
}

async function hex(data) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  let text = '';
  for (let index = 0; index < 6; index++) {
    text += digest[index].toString(16).padStart(2, '0');
  }
  return text;
}
