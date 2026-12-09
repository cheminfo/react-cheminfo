import type { WorkerLike } from './messages.ts';

/**
 * One end of a `MessageChannel` as the worker a channel posts to, for a job
 * answered by somebody who is no worker of this thread: a worker asking the
 * page that started it, or two workers asking a third. The other end is
 * served by `serveWorkerRequests` with the port as its `scope`, and started
 * (`port.start()`) there too.
 *
 * A port never tells that the other side is gone, so a request over one ends
 * by its answer, its signal or its budget.
 * @param port - This thread's end. It is started here.
 * @returns The worker: terminating it closes the port.
 */
export function portWorker(port: MessagePort): WorkerLike {
  port.start();
  return {
    postMessage: (message, transfer = []) =>
      port.postMessage(message, transfer),
    addEventListener: (type, listener) => {
      if (type === 'message') port.addEventListener('message', listener);
    },
    terminate: () => port.close(),
  };
}
