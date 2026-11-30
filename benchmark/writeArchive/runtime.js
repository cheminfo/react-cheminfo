// What Node and Bun give the suites of benchmark/writeArchive.js and
// benchmark/storedEntries.js: benchmark.js, a printer of lines, the runtime
// and its version and, in Node, how long the calling thread has been busy.

import { argv, stdout, version, versions } from 'node:process';

import Benchmark from 'benchmark';

/**
 * Run a benchmark's suites in this runtime, on the sets the command line
 * names, or on all of them.
 * @param {(options: object) => Promise<void>} runSuites - The suites' runner.
 * @returns {Promise<void>} When every suite has run.
 */
export function runHere(runSuites) {
  const sets = argv.slice(2);
  // Bun's eventLoopUtilization is absent from its global performance object
  // and answers zeros from node:perf_hooks, so only Node tells the thread's
  // time.
  const { eventLoopUtilization } = globalThis.performance;
  return runSuites({
    Benchmark,
    print: (line) => stdout.write(`${line}\n`),
    environment:
      versions.bun === undefined ? `node ${version}` : `bun ${versions.bun}`,
    ...(sets.length > 0 ? { sets } : {}),
    ...(typeof eventLoopUtilization === 'function'
      ? {
          threadTime: () =>
            Promise.resolve(
              globalThis.performance.eventLoopUtilization().active,
            ),
        }
      : {}),
  });
}
