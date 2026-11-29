// A hand-back that keeps one channel for the life of the thread and lets its
// waiters go in the order they asked: the performance survey's candidate,
// measured beside the code that ships to show what reusing the channel would
// save. It does not ship: a port kept open holds a Node or Bun process open
// once the work is done, and there a message posted on a port made after the
// channel is read only after the hand-back, a whole slice late.

const waiting = [];
let channel;

/**
 * Give the thread a turn with a message on the one channel kept for it.
 * @returns {Promise<void>} When the thread has had its turn.
 */
export function yieldToBrowserReusedChannel() {
  return new Promise((resolve) => {
    if (typeof document !== 'undefined' && !document.hidden) {
      setTimeout(resolve, 0);
      return;
    }
    if (channel === undefined) {
      channel = new MessageChannel();
      channel.port1.addEventListener('message', () => waiting.shift()?.());
      channel.port1.start();
    }
    waiting.push(resolve);
    channel.port2.postMessage(null);
  });
}

/** Close the kept channel, so a Node or Bun process can end. */
export function closeReusedChannel() {
  channel?.port1.close();
  channel = undefined;
}
