import { XSadd } from 'ml-xsadd';
import { expect, test } from 'vitest';

import type { RunInChunksOptions } from '../chunks.ts';
import { runInChunks } from '../chunks.ts';

import { runInChunksReference } from './chunksReference.ts';

type Run = typeof runInChunks;

interface Scenario {
  items: number[];
  kind: 'array' | 'set' | 'generator' | 'async generator';
  options: Omit<RunInChunksOptions, 'onProgress' | 'signal'>;
  // Items whose work answers with a promise, and where the work aborts or throws.
  promised: ReadonlySet<number>;
  abortAt: number;
  throwAt: number;
}

// Only slices that make the turns independent of the clock: every chunk, or never.
const SLICES = [0, -4, 1e9];
const CHUNK_SIZES = [1, 2, 3, 5, 0, -2, 2.7, Number.NaN, Infinity, 1e9];
const SIZES = [0, 1, 2, 3, 7, 13, 31];
// What the seeded scenarios hold, counted once from 0.152.1's runs.
const TALLY = { resolved: 192, rejected: 48, work: 1661, turn: 889 };
const TOGETHER_EVENTS = 1190;

test('the same items, options, aborts and failures give the same work, turns and outcome as 0.152.1', async () => {
  const random = new XSadd(20261129).random;
  const reference: string[][] = [];
  const current: string[][] = [];
  for (let index = 0; index < 240; index++) {
    const scenario = scenarioOf(random, index);
    // eslint-disable-next-line no-await-in-loop -- each scenario on its own, the reference first
    reference.push(await eventsOf(runInChunksReference, scenario));
    // eslint-disable-next-line no-await-in-loop -- each scenario on its own, the reference first
    current.push(await eventsOf(runInChunks, scenario));
  }

  expect(current).toStrictEqual(reference);
  expect(tally(current)).toStrictEqual(TALLY);
});

test('runs started together take their turns in the same order as 0.152.1', async () => {
  const random = new XSadd(1129).random;
  const reference: string[][] = [];
  const current: string[][] = [];
  for (let index = 0; index < 60; index++) {
    const runs = 2 + Math.floor(random() * 3);
    const lists: number[][] = [];
    const chunkSizes: number[] = [];
    for (let run = 0; run < runs; run++) {
      lists.push(itemsOf(random, Math.floor(random() * 12)));
      chunkSizes.push(1 + Math.floor(random() * 3));
    }
    // eslint-disable-next-line no-await-in-loop -- each scenario on its own, the reference first
    reference.push(await together(runInChunksReference, lists, chunkSizes));
    // eslint-disable-next-line no-await-in-loop -- each scenario on its own, the reference first
    current.push(await together(runInChunks, lists, chunkSizes));
  }

  expect(current).toStrictEqual(reference);
  expect(current.flat()).toHaveLength(TOGETHER_EVENTS);
});

// How many scenarios resolved and rejected, and how many items were worked and
// turns taken across them: the seeded scenarios cover each outcome.
function tally(logs: string[][]): Record<string, number> {
  const counts: Record<string, number> = {
    resolved: 0,
    rejected: 0,
    work: 0,
    turn: 0,
  };
  for (const log of logs) {
    for (const event of log) {
      const kind = event.slice(0, event.indexOf(' '));
      counts[kind] = (counts[kind] ?? 0) + 1;
    }
  }
  return counts;
}

function scenarioOf(random: () => number, index: number): Scenario {
  const size =
    index < SIZES.length
      ? (SIZES[index] ?? 0)
      : Math.floor(random() * (random() < 0.2 ? 41 : 9));
  const items = itemsOf(random, size);
  const kinds = ['array', 'set', 'generator', 'async generator'] as const;
  const totals = [undefined, size, Math.max(0, size - 3), 0, size + 5];
  const promised = new Set<number>();
  for (let item = 0; item < size; item++) {
    if (random() < 0.3) promised.add(item);
  }
  return {
    items,
    kind: kinds[Math.floor(random() * kinds.length)] ?? 'array',
    options: {
      sliceMs: SLICES[Math.floor(random() * SLICES.length)],
      chunkSize: CHUNK_SIZES[Math.floor(random() * CHUNK_SIZES.length)],
      total: totals[Math.floor(random() * totals.length)],
    },
    promised,
    abortAt: random() < 0.15 ? Math.floor(random() * (size + 1)) : -1,
    throwAt: random() < 0.15 ? Math.floor(random() * (size + 1)) : -1,
  };
}

// Distinct values, so an item worked twice or out of place shows.
function itemsOf(random: () => number, size: number): number[] {
  const items: number[] = [];
  for (let item = 0; item < size; item++) {
    items.push(item * 1000 + Math.floor(random() * 1000));
  }
  return items;
}

async function eventsOf(run: Run, scenario: Scenario): Promise<string[]> {
  const { items, kind, options, promised, abortAt, throwAt } = scenario;
  const events: string[] = [];
  const controller = new AbortController();
  try {
    const count = await run(
      iterableOf(items, kind),
      (item, index) => {
        events.push(`work ${index}:${item}`);
        if (index === abortAt) {
          controller.abort(new Error(`aborted at ${index}`));
        }
        if (index === throwAt) throw new Error(`failed at ${index}`);
        if (promised.has(index)) return Promise.resolve(item);
        return undefined;
      },
      {
        ...options,
        signal: controller.signal,
        onProgress: (done, total) => events.push(`turn ${done}/${total}`),
      },
    );
    events.push(`resolved ${count}`);
  } catch (error) {
    events.push(`rejected ${error instanceof Error ? error.message : 'value'}`);
  }
  return events;
}

function iterableOf(
  items: number[],
  kind: Scenario['kind'],
): Iterable<number> | AsyncIterable<number> {
  if (kind === 'array') return items;
  if (kind === 'set') return new Set(items);
  if (kind === 'generator') return generated(items);
  return streamed(items);
}

function* generated(items: number[]): Generator<number> {
  yield* items;
}

async function* streamed(items: number[]): AsyncGenerator<number> {
  yield* items;
}

// Every run handing the thread back after each chunk, all started at once.
async function together(
  run: Run,
  lists: number[][],
  chunkSizes: number[],
): Promise<string[]> {
  const events: string[] = [];
  await Promise.all(
    lists.map((items, which) =>
      run(
        items,
        (item) => {
          events.push(`${which}:${item}`);
        },
        { sliceMs: 0, chunkSize: chunkSizes[which] },
      ).then((count) => events.push(`${which} done ${count}`)),
    ),
  );
  return events;
}
