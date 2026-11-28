/**
 * The drags of several pointers at once — the fingers of a pinch, the presses
 * a surface follows for whatever acts on it —, each followed until it ends,
 * however it ends (`startPointerDrag`). A pointer is followed once at a time;
 * a pointer already gone ends its drag at once; and the drags still running
 * end together when what follows them goes away: cancelled, each told so, or
 * stopped, telling nothing. What a gesture keeps of its pointers — where each
 * one is, which one pans — stays the gesture's own.
 */

import type {
  FollowPointer,
  PointerDragHandlers,
  PointerPress,
} from './pointerDrag.ts';

/** The drags of several pointers, each started from a press. */
export interface PointerDrags<
  TPress extends Pick<PointerPress, 'pointerId'> = PointerPress,
  TEvent = PointerEvent,
> {
  /**
   * Follow a press until its drag ends. A pointer whose drag runs is not
   * followed twice: that press starts nothing and tells nothing. A pointer
   * already gone ends its drag at once, told `cancelled` with no event
   * before this returns, so what its handlers read is set up first.
   * @param press - The press.
   * @param handlers - What its drag tells.
   * @returns Whether its drag runs.
   */
  follow: (press: TPress, handlers: PointerDragHandlers<TEvent>) => boolean;
  /**
   * Whether a pointer's drag runs.
   * @param pointerId - The pointer.
   * @returns `true` from its press until its drag ends.
   */
  follows: (pointerId: number) => boolean;
  /**
   * How many drags run.
   * @returns Their number.
   */
  count: () => number;
  /**
   * End every drag that runs as the browser cancels one: each is told
   * `cancelled`, with no event. For the drags of an element that goes away
   * while what they tell stays — a tool outliving the pane it was dragged on.
   */
  cancel: () => void;
  /**
   * Stop every drag that runs, telling nothing, as `startPointerDrag`'s own
   * stop does: what they tell goes away with them.
   */
  stop: () => void;
}

/** A drag that runs. */
interface Running<TEvent> {
  /** What it tells. */
  handlers: PointerDragHandlers<TEvent>;
  /** What stops it; `null` until its pointer is followed. */
  stop: (() => void) | null;
}

/**
 * The drags of several pointers.
 * @param followPointer - What follows one pointer: `startPointerDrag`.
 * @returns See {@link PointerDrags}.
 */
export function createPointerDrags<
  TPress extends Pick<PointerPress, 'pointerId'>,
  TEvent = PointerEvent,
>(followPointer: FollowPointer<TPress, TEvent>): PointerDrags<TPress, TEvent> {
  const running = new Map<number, Running<TEvent>>();
  const endAll = (): Array<Running<TEvent>> => {
    const ending = [...running.values()];
    running.clear();
    for (const drag of ending) drag.stop?.();
    return ending;
  };
  return {
    follow(press, handlers) {
      const { pointerId } = press;
      if (running.has(pointerId)) return false;
      const drag: Running<TEvent> = { handlers, stop: null };
      running.set(pointerId, drag);
      const stop = followPointer(press, {
        onMove: handlers.onMove,
        onEnd: (ended, event) => {
          if (running.get(pointerId) === drag) running.delete(pointerId);
          handlers.onEnd?.(ended, event);
        },
      });
      if (running.get(pointerId) !== drag) return false;
      drag.stop = stop;
      return true;
    },
    follows: (pointerId) => running.has(pointerId),
    count: () => running.size,
    cancel() {
      for (const drag of endAll()) drag.handlers.onEnd?.('cancelled', null);
    },
    stop() {
      endAll();
    },
  };
}
