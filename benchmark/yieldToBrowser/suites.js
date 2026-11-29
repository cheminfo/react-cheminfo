// The suites of benchmark/yieldToBrowser.js, written for any thread without a
// page on screen: Node and Bun run them from that file, a dedicated worker of
// headless Chromium from browser.js. Nothing here imports a Node module.

import { runInChunksChannel, yieldToBrowserChannel } from './channel.js';
import {
  closeReusedChannel,
  yieldToBrowserReusedChannel,
} from './reusedChannel.js';
import { runInChunksTimeout, yieldToBrowserTimeout } from './timeout.js';

// One operation hands the thread back this many times in a row.
const HAND_BACKS = 100;
// A whole-stack loop: 96 items of about a millisecond each, handed back every
// 12 ms as the image site's engine does (its SLICE_MS). Each item adds up a
// table that stays in the core's own cache. The clock of a shared machine
// moves with what else runs on it, so the time a loop waits for its turns is
// read inside each timed loop: its wall time less the time spent in the items.
const ITEMS = 96;
const SLICE_MS = 12;
const TABLE = 2048;
const PASSES = 256;
const WARM_LOOPS = 30;
const MEASURE = { defer: true, minSamples: 30, minTime: 1 };

/**
 * Run the suites, printing one line per measurement.
 * @param {object} options - What the thread offers.
 * @param {object} options.Benchmark - benchmark.js, whose Suite times the variants.
 * @param {(line: string) => void} options.print - Writes one line.
 * @param {string} options.environment - The runtime and its version.
 * @returns {Promise<void>} When every suite has run.
 */
export async function runSuites({ Benchmark, print, environment }) {
  print(`yieldToBrowser without a page on screen, ${environment}`);
  await checkEvents(print);
  await handBacks(Benchmark, print);
  await wholeStackLoop(Benchmark, print);
  closeReusedChannel();
}

async function checkEvents(print) {
  const timeout = await eventsOf(runInChunksTimeout);
  const channel = await eventsOf(runInChunksChannel);
  print(
    `the same 101 items, 3 a slice: ${channel.turns} turns, events ${
      timeout.log === channel.log ? 'identical' : 'DIFFERENT'
    }`,
  );
}

async function eventsOf(runInChunks) {
  const items = [];
  for (let index = 0; index < 101; index++) items.push(index * 7);
  const events = [];
  let turns = -1;
  const count = await runInChunks(
    items,
    (item, index) => {
      events.push(`${index}:${item}`);
    },
    {
      sliceMs: 0,
      chunkSize: 3,
      onProgress: (done, total) => {
        turns++;
        events.push(`${done}/${total}`);
      },
    },
  );
  return { log: `${count} ${events.join(' ')}`, turns };
}

async function handBacks(Benchmark, print) {
  const variants = [
    ['today: a timeout', yieldToBrowserTimeout],
    ['new: a channel per turn', yieldToBrowserChannel],
    ['not shipped: one channel kept', yieldToBrowserReusedChannel],
  ];
  const done = new Map();
  const suite = new Benchmark.Suite();
  for (const [name, handBack] of variants) {
    for (let index = 0; index < 2000; index++) {
      // eslint-disable-next-line no-await-in-loop -- one hand-back after the other, as a loop makes them
      await handBack();
    }
    done.set(name, 0);
    suite.add(name, {
      ...MEASURE,
      fn: async (deferred) => {
        for (let index = 0; index < HAND_BACKS; index++) {
          // eslint-disable-next-line no-await-in-loop -- one hand-back after the other, as a loop makes them
          await handBack();
        }
        done.set(name, done.get(name) + HAND_BACKS);
        deferred.resolve();
      },
    });
  }
  print(`${HAND_BACKS} hand-backs in a row, per hand-back:`);
  await run(suite, (name, stats) => {
    const microseconds = (stats.mean * 1e6) / HAND_BACKS;
    print(
      `  ${name.padEnd(30)} ${microseconds.toFixed(3).padStart(10)} µs ${rme(stats)}, ${done.get(name)} hand-backs`,
    );
  });
}

async function wholeStackLoop(Benchmark, print) {
  const table = new Float64Array(TABLE);
  for (let index = 0; index < TABLE; index++) table[index] = index / TABLE;
  const items = [];
  for (let item = 0; item < ITEMS; item++) items.push(item);
  const variants = loopVariants(table, items);
  // Each variant warmed for a few seconds, so every one is timed in the
  // compiler tier it settles in rather than on its way there.
  for (const variant of variants) {
    // eslint-disable-next-line no-await-in-loop -- each variant warmed alone, before any is timed
    for (let round = 0; round < WARM_LOOPS; round++) await variant.run();
    variant.clock.reset();
  }
  const suite = new Benchmark.Suite();
  for (const variant of variants) {
    suite.add(variant.name, {
      ...MEASURE,
      fn: async (deferred) => {
        await variant.run();
        deferred.resolve();
      },
    });
  }
  print(
    `a loop of ${ITEMS} items of ${TABLE * PASSES} additions, handed back every ${SLICE_MS} ms, per loop:`,
  );
  await run(suite, (name, stats) => {
    const { clock, total } = variants.find((each) => each.name === name);
    const waiting = clock.wall - clock.inside;
    print(
      `  ${name.padEnd(30)} ${(stats.mean * 1e3).toFixed(3).padStart(10)} ms ${rme(stats)}, ${(clock.turns / clock.loops).toFixed(2)} turns, waiting ${(waiting / clock.loops).toFixed(3)} ms = ${((100 * waiting) / clock.wall).toFixed(2)} %, sum ${total()}`,
    );
  });
}

// Each runInChunks its own work function, so no two share an inline cache.
function loopVariants(table, items) {
  const timeoutClock = loopClock();
  let timeoutTotal = 0;
  function workTimeout(item) {
    const start = performance.now();
    let sum = 0;
    for (let pass = 0; pass < PASSES; pass++) {
      for (let index = 0; index < TABLE; index++) sum += table[index];
    }
    timeoutTotal += sum * item;
    timeoutClock.inside += performance.now() - start;
  }
  const channelClock = loopClock();
  let channelTotal = 0;
  function workChannel(item) {
    const start = performance.now();
    let sum = 0;
    for (let pass = 0; pass < PASSES; pass++) {
      for (let index = 0; index < TABLE; index++) sum += table[index];
    }
    channelTotal += sum * item;
    channelClock.inside += performance.now() - start;
  }
  return [
    {
      name: 'today: a timeout',
      clock: timeoutClock,
      run: async () => {
        timeoutTotal = 0;
        const start = performance.now();
        await runInChunksTimeout(items, workTimeout, {
          sliceMs: SLICE_MS,
          onProgress: () => timeoutClock.turns++,
        });
        timeoutClock.ended(performance.now() - start);
      },
      total: () => timeoutTotal,
    },
    {
      name: 'new: a channel per turn',
      clock: channelClock,
      run: async () => {
        channelTotal = 0;
        const start = performance.now();
        await runInChunksChannel(items, workChannel, {
          sliceMs: SLICE_MS,
          onProgress: () => channelClock.turns++,
        });
        channelClock.ended(performance.now() - start);
      },
      total: () => channelTotal,
    },
  ];
}

// What the loops of one variant took: their wall time, the time in their
// items, and their turns (progress is told at every turn and once at the end).
function loopClock() {
  const clock = {
    loops: 0,
    wall: 0,
    inside: 0,
    turns: 0,
    ended: (wall) => {
      clock.loops++;
      clock.wall += wall;
      clock.turns--;
    },
    reset: () => {
      clock.loops = 0;
      clock.wall = 0;
      clock.inside = 0;
      clock.turns = 0;
    },
  };
  return clock;
}

function rme(stats) {
  const flag = stats.rme > 10 ? ' (above 10 %: not usable)' : '';
  return `±${stats.rme.toFixed(1)} %${flag} (${stats.sample.length} samples)`;
}

function run(suite, report) {
  return new Promise((resolve) => {
    suite.on('cycle', (event) => report(event.target.name, event.target.stats));
    suite.on('complete', resolve);
    suite.run({ async: true });
  });
}
