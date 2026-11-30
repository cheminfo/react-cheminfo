// The suites of benchmark/writeArchive.js, written for any runtime with Blob,
// CompressionStream and crypto.subtle: Node and Bun run them from that file, a
// page of headless Chromium from browser.js, where the page's own thread is
// what the new code frees. Nothing here imports a Node module.

import {
  BlobReader,
  Uint8ArrayWriter,
  ZipReader,
  terminateWorkers,
} from '@zip.js/zip.js';

import { writeArchiveOneByOne } from './oneByOne.js';
import { SET_NAMES, buildSet, warmEntries } from './sets.js';
import { writeArchiveTogether } from './together.js';

const MEASURE = { defer: true, minSamples: 30, minTime: 1 };
const WARM_ROUNDS = 3;
const VARIANTS = [
  { name: 'today: one by one, on this thread', write: writeArchiveOneByOne },
  { name: 'new: together, in zip.js workers', write: writeArchiveTogether },
];

/**
 * Run the suites, printing one line per measurement.
 * @param {object} options - What the runtime offers.
 * @param {object} options.Benchmark - benchmark.js.
 * @param {(line: string) => void} options.print - Writes one line.
 * @param {string} options.environment - The runtime and its version.
 * @param {string[]} [options.sets] - The sets to time; every one of SET_NAMES when left out.
 * @param {() => Promise<number>} [options.threadTime] - How long the calling thread has been busy so far, in ms, where the runtime tells it.
 * @param {() => Promise<number[]>} [options.longTasks] - The durations of the page's long tasks so far, in ms.
 * @returns {Promise<void>} When every suite has run.
 */
export async function runSuites({
  Benchmark,
  print,
  environment,
  sets = SET_NAMES,
  threadTime,
  longTasks,
}) {
  print(`writeArchive, ${environment}`);
  const warm = warmEntries();
  for (const { write } of VARIANTS) {
    for (let round = 0; round < WARM_ROUNDS; round++) {
      // eslint-disable-next-line no-await-in-loop -- one archive after the other, each variant warmed alone
      await write(warm);
    }
  }
  print(
    `each variant first wrote the ${warm.length} entries of every kind ${WARM_ROUNDS} times`,
  );
  for (const name of sets) {
    const set = buildSet(name);
    // eslint-disable-next-line no-await-in-loop -- one set after the other, so they never compete
    const inputs = await digestsOf(set.entries);
    print(
      `${set.label}: ${set.entries.length} entries, ${inputs.bytes} bytes [${inputs.digest}]`,
    );
    for (const { name: variant, write } of VARIANTS) {
      // eslint-disable-next-line no-await-in-loop -- each variant checked alone
      const check = await checked(write, set.entries, inputs);
      print(`  ${variant.padEnd(34)} ${check}`);
    }
    const results = [];
    for (const variant of VARIANTS) {
      // eslint-disable-next-line no-await-in-loop -- each variant timed alone
      const result = await timed(Benchmark, variant, set.entries, {
        threadTime,
        longTasks,
      });
      results.push(result);
      print(reportOf(variant.name, result, inputs.bytes));
    }
    print(ratiosOf(results));
  }
  await terminateWorkers();
}

/**
 * What an archive's entries hold: the SHA-256 of each one's bytes, and of
 * those.
 * @param {Array<{ content: string | Blob | Uint8Array }>} entries - The entries.
 * @returns {Promise<{ bytes: number, digests: string[], digest: string }>} Their size, their hashes and the hash of those (the first 6 bytes, in hex).
 */
export async function digestsOf(entries) {
  const digests = [];
  let bytes = 0;
  for (const { content } of entries) {
    // eslint-disable-next-line no-await-in-loop -- one entry read at a time
    const data = await bytesOf(content);
    bytes += data.length;
    // eslint-disable-next-line no-await-in-loop -- one entry hashed at a time
    digests.push(await hex(data));
  }
  return {
    bytes,
    digests,
    digest: await hex(new TextEncoder().encode(digests.join(','))),
  };
}

/**
 * One archive written and read back: its entries in the order given, laid out
 * in that order, each identical to its input.
 * @param {(entries: object[]) => Promise<Blob>} write - The writeArchive copy.
 * @param {Array<{ path: string, content: string | Blob | Uint8Array }>} entries - The entries.
 * @param {{ digests: string[] }} inputs - What digestsOf gave for them.
 * @returns {Promise<string>} What was found, in a line.
 */
export async function checked(write, entries, inputs) {
  const archive = await write(entries);
  const reader = new ZipReader(new BlobReader(archive), {
    useWebWorkers: false,
  });
  const read = await reader.getEntries();
  const problems = [];
  if (read.length !== entries.length) {
    problems.push(`${read.length} entries`);
  }
  let offset = -1;
  const digests = [];
  for (let index = 0; index < read.length; index++) {
    const entry = read[index];
    if (entry.filename !== entries[index]?.path) {
      problems.push(`entry ${index} is ${entry.filename}`);
    }
    if (entry.offset <= offset) problems.push(`entry ${index} laid out early`);
    offset = entry.offset;
    // eslint-disable-next-line no-await-in-loop -- one entry read back at a time
    const digest = await hex(await entry.getData(new Uint8ArrayWriter()));
    if (digest !== inputs.digests[index]) {
      problems.push(`entry ${index} differs`);
    }
    digests.push(digest);
  }
  await reader.close();
  const digest = await hex(new TextEncoder().encode(digests.join(',')));
  return problems.length === 0
    ? `archive ${archive.size} bytes, entries in order and identical to the inputs [${digest}]`
    : `archive ${archive.size} bytes, DIFFERENT: ${problems.slice(0, 5).join(', ')}`;
}

// The calling thread's busy time and the page's long tasks are read before
// and after the whole measurement, and shared among the archives it wrote.
async function timed(Benchmark, { name, write }, entries, use) {
  let archives = 0;
  const busyBefore = await use.threadTime?.();
  const longBefore = await use.longTasks?.();
  const stats = await measure(Benchmark, name, async () => {
    await write(entries);
    archives++;
  });
  const busyAfter = await use.threadTime?.();
  const longAfter = await use.longTasks?.();
  const longTasks = longAfter?.slice(longBefore?.length);
  return {
    stats,
    archives,
    busy:
      busyBefore === undefined || busyAfter === undefined
        ? undefined
        : busyAfter - busyBefore,
    longTasks,
  };
}

function measure(Benchmark, name, write) {
  return new Promise((resolve, reject) => {
    const benchmark = new Benchmark(name, {
      ...MEASURE,
      fn: (deferred) => {
        write().then(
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

function reportOf(name, { stats, archives, busy, longTasks }, bytes) {
  const wall = stats.mean * 1e3;
  const flag = stats.rme > 10 ? ' (above 10 %: not usable)' : '';
  let line = `  ${name.padEnd(34)} ${wall.toFixed(3).padStart(10)} ms per archive ±${stats.rme.toFixed(1)} %${flag} (${stats.sample.length} samples), ${((wall * 1e6) / bytes).toFixed(3)} ns/B`;
  if (busy !== undefined) {
    const thread = busy / archives;
    line += `; thread busy ${thread.toFixed(1)} ms per archive (${((100 * thread) / wall).toFixed(1)} % of its wall time)`;
  }
  if (longTasks !== undefined) {
    let total = 0;
    let longest = 0;
    for (const duration of longTasks) {
      total += duration;
      longest = Math.max(longest, duration);
    }
    line += `; long tasks ${(longTasks.length / archives).toFixed(2)} per archive, ${(total / archives).toFixed(1)} ms, longest ${longest.toFixed(0)} ms`;
  }
  return `${line}; ${archives} archives`;
}

function ratiosOf([today, next]) {
  let line = `  new / today: wall ${(next.stats.mean / today.stats.mean).toFixed(2)}×`;
  if (today.busy !== undefined) {
    const ratio = next.busy / next.archives / (today.busy / today.archives);
    line += `, thread busy ${ratio.toFixed(2)}×`;
  }
  return line;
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
