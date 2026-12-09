/**
 * A drag of one pointer, from its press to its release: the element pressed
 * captures the pointer, so its moves keep coming when it leaves the element
 * — over a frame, out of the window —, and the drag ends once, however it
 * ends: released, cancelled, or its capture taken away. A pan, a slider's
 * thumb, a divider, a piece, a selection, a pinch's fingers each follow their
 * pointer this way rather than wiring their own listeners and deciding, each
 * its own way, when a gesture is over; `createPointerDrags` follows several
 * pointers at once.
 *
 * While a drag runs it holds the canvas (`inGesture`): any drag followed this
 * way may commit against the document it started from — a piece moved, a
 * slider's value set —, so a key that changes the document meanwhile — Undo,
 * Delete — waits for every one of them, a pan's and a divider's included.
 */

/** How far the pointer goes, in screen pixels, before a press is a drag. */
export const CLICK_SLOP = 3;

/**
 * How a drag ended: `released` when its pointer was let go, `cancelled` when
 * the browser cancelled it, took its capture away, or no longer tracked it.
 */
export type PointerDragEnd = 'released' | 'cancelled';

/**
 * What a drag does as the pointer moves and when it ends, of events read as
 * `TEvent`: the browser's pointer events, or only the part a gesture reads of
 * them — where the pointer is —, so the gesture can be driven where no
 * browser makes the events.
 */
export interface DragHandlers<TEvent = PointerEvent> {
  /** The pointer moved, still pressed. */
  move: (event: TEvent) => void;
  /**
   * The drag ended. Told once, with the event that ended it — the release,
   * the cancel or the lost capture: `event.type` says how —, and how it ended,
   * said for every end: a drag that commits on release — a reorder, a drop —
   * commits only when it was released, where its release says. The event is
   * `null` for a drag that ended at once, its pointer already gone, and for one
   * its follower cancelled (`PointerDrags.cancel`).
   * @default undefined — not told
   */
  end?: (event: TEvent | null, ended: PointerDragEnd) => void;
}

/** The press a drag starts from: the element pressed, and its pointer. */
export interface PointerPress {
  /** The element whose handler read the press: it captures the pointer. */
  currentTarget: Element;
  /** The pointer pressed. */
  pointerId: number;
}

/**
 * What follows one pressed pointer until its drag ends: {@link followPointer}
 * on the press, or what stands in for it where no browser makes the presses
 * — a test's.
 * @param press - The press.
 * @param handlers - What its drag tells.
 * @returns What ends the drag early, telling nothing more; `null` when it
 *   ended at once, its pointer already gone.
 */
export type FollowPointer<
  TPress extends Pick<PointerPress, 'pointerId'> = PointerPress,
  TEvent = PointerEvent,
> = (press: TPress, handlers: DragHandlers<TEvent>) => (() => void) | null;

let active = 0;

/**
 * Follow a pointer pressed on an element until the drag ends: it takes the
 * pointer, holds the canvas meanwhile, reads the moves and the end of that
 * pointer alone, and ends exactly once.
 * @param target - The element pressed: it captures the pointer.
 * @param pointerId - The pointer.
 * @param handlers - See {@link DragHandlers}.
 * @returns What ends the drag early, telling nothing more and letting the
 *   pointer go; `null` when it ended at once, its pointer already gone.
 */
export function followPointer(
  target: Element,
  pointerId: number,
  handlers: DragHandlers,
): (() => void) | null {
  const move = (event: Event) => {
    if (ofPointer(event, pointerId)) handlers.move(event);
  };
  const finish = (event: Event) => {
    if (!ofPointer(event, pointerId)) return;
    stop();
    handlers.end?.(
      event,
      event.type === 'pointerup' ? 'released' : 'cancelled',
    );
  };
  let ended = false;
  function stop(): void {
    if (ended) return;
    ended = true;
    active = Math.max(0, active - 1);
    target.removeEventListener('pointermove', move);
    for (const type of ENDS) target.removeEventListener(type, finish);
    if (target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture(pointerId);
    }
  }
  active++;
  target.addEventListener('pointermove', move);
  for (const type of ENDS) target.addEventListener(type, finish);
  if (!tryCapturePointer(target, pointerId)) {
    stop();
    handlers.end?.(null, 'cancelled');
    return null;
  }
  return stop;
}

/**
 * {@link followPointer} on a press, as `createPointerDrags` takes it.
 * @param press - The press: its element captures its pointer.
 * @param handlers - See {@link DragHandlers}.
 * @returns What ends the drag early; `null` when it ended at once.
 */
export const followPress: FollowPointer = (press, handlers) =>
  followPointer(press.currentTarget, press.pointerId, handlers);

/**
 * Whether a drag is under way: any drag {@link followPointer} follows, so a
 * key that changes the document waits for it.
 * @returns Whether it is.
 */
export function inGesture(): boolean {
  return active > 0;
}

/**
 * Whether a pointer has gone far enough from where it was pressed to make
 * the press a drag.
 * @param from - Where it was pressed, in screen pixels.
 * @param from.clientX - Its x.
 * @param from.clientY - Its y.
 * @param to - Where it is now.
 * @param to.clientX - Its x.
 * @param to.clientY - Its y.
 * @param slop - How far, in screen pixels.
 * @default slop CLICK_SLOP
 * @returns True once it has.
 */
export function pastClickSlop(
  from: { clientX: number; clientY: number },
  to: { clientX: number; clientY: number },
  slop = CLICK_SLOP,
): boolean {
  return (
    Math.hypot(to.clientX - from.clientX, to.clientY - from.clientY) >= slop
  );
}

/**
 * Capture a pointer on an element, so its moves and its release keep coming
 * there.
 * @param element - The element.
 * @param pointerId - The pointer.
 * @returns Whether it was captured: `false` for a pointer the browser no
 *   longer tracks, already released; anything else the browser refuses is
 *   thrown on.
 */
export function tryCapturePointer(
  element: Element,
  pointerId: number,
): boolean {
  try {
    element.setPointerCapture(pointerId);
    return true;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') {
      return false;
    }
    throw error;
  }
}

/** How a drag can end. */
const ENDS = ['pointerup', 'pointercancel', 'lostpointercapture'] as const;

/**
 * Whether an event is one of a pointer's.
 * @param event - The event.
 * @param pointerId - The pointer.
 * @returns Whether it is a pointer event of that pointer.
 */
export function ofPointer(
  event: Event,
  pointerId: number,
): event is PointerEvent {
  return 'pointerId' in event && event.pointerId === pointerId;
}
