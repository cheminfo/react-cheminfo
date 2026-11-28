/**
 * A press anywhere outside an element while it is open — a card, a palette —
 * which then closes: read on the window, where every press arrives, and
 * matched against the element by the node pressed, so a press inside it,
 * however deep, is its own.
 */

import type { RefObject } from 'react';
import { useEffect, useEffectEvent } from 'react';

/**
 * Whether a press landed outside an element.
 * @param element - The element, or `null` while it is not drawn.
 * @param target - What the press landed on.
 * @returns `true` for a press on anything but the element and what it holds.
 */
export function pressedOutside(
  element: Element | null,
  target: EventTarget | null,
): boolean {
  return !(target instanceof Node && element?.contains(target) === true);
}

/**
 * Tell each press outside an element while `active`.
 * @param ref - The element.
 * @param onOutside - Told each press outside it, with the press.
 * @param active - Whether presses are watched: the card is open.
 */
export function usePressOutside(
  ref: RefObject<Element | null>,
  onOutside: (event: PointerEvent) => void,
  active: boolean,
): void {
  const tell = useEffectEvent((event: PointerEvent) => {
    if (pressedOutside(ref.current, event.target)) onOutside(event);
  });
  useEffect(() => {
    if (!active) return;
    const listener = (event: PointerEvent) => tell(event);
    globalThis.addEventListener('pointerdown', listener);
    return () => globalThis.removeEventListener('pointerdown', listener);
  }, [active]);
}
