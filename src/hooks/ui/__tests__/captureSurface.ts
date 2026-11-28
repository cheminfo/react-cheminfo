/**
 * An element whose pointer capture the test keeps, as a browser keeps it:
 * a pointer it no longer tracks cannot be captured.
 * @param tracked - The pointers the browser tracks.
 * @returns The element and the pointers it holds.
 */
export function surface(tracked: readonly number[]) {
  const element = document.createElement('div');
  const held = new Set<number>();
  Object.assign(element, {
    setPointerCapture: (id: number) => {
      if (!tracked.includes(id)) {
        throw new DOMException('no such pointer', 'NotFoundError');
      }
      held.add(id);
    },
    hasPointerCapture: (id: number) => held.has(id),
    releasePointerCapture: (id: number) => {
      held.delete(id);
    },
  });
  return { element, held };
}

/**
 * A pointer event as the browser dispatches one to a capturing element.
 * @param type - Its type: `pointermove`, `pointerup`…
 * @param pointerId - Its pointer.
 * @param clientX - Where the pointer is across, client pixels.
 * @returns The event.
 */
export function pointer(type: string, pointerId: number, clientX = 0): Event {
  return Object.assign(new Event(type), { pointerId, clientX });
}
