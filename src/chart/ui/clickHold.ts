/**
 * A click held back long enough to tell it from the first half of a double
 * click.
 *
 * A host told of every click at once is told of two for every double click, and
 * on a chart where a click places something — a signal on a spectrum a student
 * is assigning — the double click made to fit the window places it twice. So a
 * click waits `DOUBLE_CLICK_DELAY` before it is reported; a second one landing
 * near it in that time makes the pair a double click, and neither is reported.
 *
 * The double click is read off the releases rather than left to the browser's
 * `dblclick`, which Safari on an iPad does not send to a chart that takes its
 * own touches (`touch-action: none`). Nothing here knows of React;
 * `useChartDrag` holds one for as long as its chart is mounted.
 */

import type { DragBox } from '../core/dragGeometry.ts';
import { isTouchPointer, wentNowhere } from '../core/dragGeometry.ts';

/**
 * How long a click waits for a second one before it is reported, in
 * milliseconds: Android's double-tap timeout.
 */
export const DOUBLE_CLICK_DELAY = 300;

/**
 * How near the first a second click made with a mouse has to land for the two
 * to be a double click, in user units of the SVG.
 */
export const DOUBLE_CLICK_DISTANCE = 16;

/**
 * How near the first a second tap made with a finger or a pen has to land, in
 * user units of the SVG: a fingertip is wider than a cursor, and the second tap
 * of a double tap rarely lands where the first one did.
 */
export const DOUBLE_TAP_DISTANCE = 40;

/** The click being held, and what reports it. */
export interface ClickHold {
  /**
   * Read a release, whatever it was.
   *
   * A press that went nowhere near the one held completes a double click: the
   * held click is dropped unreported. Anything else reports the held click at
   * once — another click further off, a drag — and a press that went nowhere is
   * then held in its place, for `DOUBLE_CLICK_DELAY`.
   * @param drag - The gesture as it was let go, in user units of the SVG.
   * @returns Whether it completed a double click.
   */
  released: (drag: DragBox) => boolean;
  /**
   * Hold the report of the click just released, until the delay runs out or
   * the next release says it was a single click; reported at once when nothing
   * is held.
   * @param report - What tells the host of it.
   */
  hold: (report: () => void) => void;
  /** Report the held click now, before the chart does something else. */
  flush: () => void;
  /** Drop the held click unreported: the browser saw a double click. */
  cancel: () => void;
}

/**
 * Hold clicks until they cannot be half of a double click.
 * @returns The hold, holding nothing.
 */
export function createClickHold(): ClickHold {
  let held: HeldPress | null = null;

  function cancel(): void {
    if (held === null) return;
    clearTimeout(held.timer);
    held = null;
  }

  function flush(): void {
    const report = held?.report ?? null;
    cancel();
    report?.();
  }

  return {
    released: (drag) => {
      const nowhere = wentNowhere(drag);
      if (nowhere && held !== null && isNear(held, drag)) {
        cancel();
        return true;
      }
      flush();
      if (nowhere) {
        held = {
          x: drag.toX,
          y: drag.toY,
          report: null,
          timer: setTimeout(flush, DOUBLE_CLICK_DELAY),
        };
      }
      return false;
    },
    hold: (report) => {
      if (held === null) {
        report();
      } else {
        held.report = report;
      }
    },
    flush,
    cancel,
  };
}

/** A press that went nowhere, waiting for a second one. */
interface HeldPress {
  /** Where it was let go, across. */
  x: number;
  /** Where it was let go, down. */
  y: number;
  /** What runs out the wait. */
  timer: ReturnType<typeof setTimeout>;
  /** What tells the host of it, `null` when the host asked for nothing. */
  report: (() => void) | null;
}

/**
 * Whether a second press landed near enough the first for the two to be a
 * double click.
 * @param first - The press held.
 * @param second - The press just let go.
 * @returns Whether they are one double click.
 */
function isNear(first: HeldPress, second: DragBox): boolean {
  const reach = isTouchPointer(second.pointerType)
    ? DOUBLE_TAP_DISTANCE
    : DOUBLE_CLICK_DISTANCE;
  return Math.hypot(second.toX - first.x, second.toY - first.y) <= reach;
}
