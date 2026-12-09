/**
 * A press that is a click until it moves: a card that selects on a click and
 * pans its drawing on a drag, a row that opens on a click and is dragged to
 * reorder. An element that captures a pointer is sent its click — every
 * engine does so —, so a press followed at once never clicks what it landed
 * on. This one captures nothing until the pointer has gone `CLICK_SLOP` from
 * where it was pressed; from there it is followed as `followPress` follows a
 * press, and its click goes to the element that captured it.
 */

import type { FollowPointer, PointerPress } from './followPointer.ts';
import { followPointer, ofPointer, pastClickSlop } from './followPointer.ts';

/** A press, and where it was pressed. */
export interface PointerPressAt extends PointerPress {
  /** Where it was pressed across, client pixels. */
  clientX: number;
  /** Where it was pressed down, client pixels. */
  clientY: number;
}

/**
 * Follow a press as a drag once it has moved past the click slop. Short of
 * it, its moves are not told and nothing is captured; released or cancelled
 * there, its drag ends as `followPointer`'s does — `released` is then a click.
 * Past it, the move that crossed the slop is told first, then everything
 * `followPointer` tells.
 * @param press - The press: its element captures its pointer once it drags.
 * @param handlers - What its drag tells, as `followPointer` tells it.
 * @returns What ends the drag early, telling nothing more and letting the
 *   pointer go; `null` when it ended at once, its pointer already gone.
 */
export const followPressPastSlop: FollowPointer<PointerPressAt> = (
  press,
  handlers,
) => {
  const { currentTarget: target, pointerId } = press;
  // Short of the slop the pointer is not held, so it may leave the element:
  // the page hears it wherever it goes.
  const page = target.ownerDocument;
  let following: (() => void) | null = null;
  let waiting = true;
  const wait = (event: Event) => {
    if (!ofPointer(event, pointerId)) return;
    if (event.type === 'pointermove') {
      if (!pastClickSlop(press, event)) return;
      unwait();
      following = followPointer(target, pointerId, handlers);
      if (following !== null) handlers.move(event);
      return;
    }
    unwait();
    handlers.end?.(
      event,
      event.type === 'pointerup' ? 'released' : 'cancelled',
    );
  };
  function unwait(): void {
    if (!waiting) return;
    waiting = false;
    for (const type of WAITS) page.removeEventListener(type, wait, true);
  }
  for (const type of WAITS) page.addEventListener(type, wait, true);
  return () => {
    unwait();
    following?.();
  };
};

/** What a press short of the slop hears: a move, and how it can end. */
const WAITS = ['pointermove', 'pointerup', 'pointercancel'] as const;
