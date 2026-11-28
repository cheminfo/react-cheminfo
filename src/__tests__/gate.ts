/**
 * A promise the test settles when it chooses.
 * @returns The promise, and what settles it.
 */
export function gate(): { opened: Promise<void>; open: () => void } {
  const waiting: Array<() => void> = [];
  const opened = new Promise<void>((resolve) => {
    waiting.push(resolve);
  });
  return {
    opened,
    open: () => {
      for (const resolve of waiting) resolve();
    },
  };
}
