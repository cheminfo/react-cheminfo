import { expect, test } from 'vitest';

import { CancelledRequestError } from '../errors.ts';
import { createKindChannel } from '../kindChannel.ts';
import { portWorker } from '../portWorker.ts';
import { serveWorkerRequests } from '../serveWorkerRequests.ts';

interface Sum {
  kind: 'sum';
  values: Float64Array<ArrayBuffer>;
}

test('a channel asks whoever serves the other end of a port, buffers handed over', async () => {
  const { port1, port2 } = new MessageChannel();
  serveWorkerRequests<Sum, number, string>(
    ({ values }, { reportProgress }) => {
      reportProgress(`${values.length} values`);
      let sum = 0;
      for (const value of values) sum += value;
      return sum;
    },
    { scope: port2 },
  );
  port2.start();
  const channel = createKindChannel<Sum, { sum: number }, string>(
    portWorker(port1),
  );
  const values = new Float64Array([1.5, 2, 4]);
  const news: string[] = [];

  const answer = channel.request(
    { kind: 'sum', values },
    { transfer: [values.buffer], onProgress: (said) => news.push(said) },
  );

  expect(values).toHaveLength(0);
  await expect(answer).resolves.toBe(7.5);
  expect(news).toStrictEqual(['3 values']);

  channel.terminate();
});

test('a request given up on is stopped at the other end, and a closed port is asked no more', async () => {
  const { port1, port2 } = new MessageChannel();
  const started = defer();
  const stopped = defer();
  serveWorkerRequests<Sum, number>(
    (_request, { signal }) =>
      new Promise<number>((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          stopped.resolve();
          reject(new Error('stopped'));
        });
        started.resolve();
      }),
    { scope: port2 },
  );
  port2.start();
  const channel = createKindChannel<Sum, { sum: number }>(portWorker(port1), {
    cooperativeCancel: true,
  });
  const controller = new AbortController();
  const answer = channel.request(
    { kind: 'sum', values: new Float64Array(1) },
    { signal: controller.signal },
  );
  await started.promise;
  controller.abort();

  await expect(answer).rejects.toBeInstanceOf(CancelledRequestError);
  await expect(stopped.promise).resolves.toBeUndefined();

  channel.terminate();

  await expect(
    channel.request({ kind: 'sum', values: new Float64Array(1) }),
  ).rejects.toBeInstanceOf(CancelledRequestError);
});

function defer(): { promise: Promise<void>; resolve: () => void } {
  let resolve = nothing;
  const promise = new Promise<void>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

function nothing(): void {
  // Replaced by the promise's own, before anybody calls it.
}
