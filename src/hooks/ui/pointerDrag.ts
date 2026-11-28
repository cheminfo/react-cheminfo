/**
 * A drag of one pointer, from its press to its release: the element pressed
 * captures the pointer, so its moves keep coming when it leaves the element
 * — over a frame, out of the window —, and the drag ends once, however it
 * ends: released, cancelled, or its capture taken away. A pan, a slider's
 * thumb, a divider, a pinch's fingers each follow their pointer this way
 * rather than wiring their own listeners and deciding, each its own way,
 * when a gesture is over; `createPointerDrags` follows several pointers at
 * once.
 */

/**
 * How a drag ended: `released` when its pointer was let go, `cancelled` when
 * the browser cancelled it, took its capture away, or no longer tracked it.
 */
export type PointerDragEnd = 'released' | 'cancelled';

/**
 * What a drag tells, of events read as `TEvent`: the browser's pointer
 * events, or only the part a gesture reads of them — where the pointer is —,
 * so the gesture can be driven where no browser makes the events.
 */
export interface PointerDragHandlers<TEvent = PointerEvent> {
  /** The pointer moved, still pressed. */
  onMove: (event: TEvent) => void;
  /**
   * The drag ended, and how: a drag that commits on release — a reorder, a
   * drop — commits only when it was released, where its release says. Told
   * once, with the event that ended it: the release, the cancel or the lost
   * capture; `null` for a drag that ended at once, its pointer already gone,
   * and for one its follower cancelled (`PointerDrags.cancel`).
   * @default undefined
   */
  onEnd?: (ended: PointerDragEnd, event: TEvent | null) => void;
}

/** The press a drag starts from: the element pressed, and its pointer. */
export interface PointerPress {
  /** The element whose handler read the press: it captures the pointer. */
  currentTarget: Element;
  /** The pointer pressed. */
  pointerId: number;
}

/**
 * What follows one pressed pointer until its drag ends: {@link startPointerDrag},
 * or what stands in for it where no browser makes the presses — a test's.
 * @param press - The press.
 * @param handlers - What its drag tells.
 * @returns What ends the drag early, telling nothing more; `null` when it
 *   ended at once, its pointer already gone.
 */
export type FollowPointer<
  TPress extends Pick<PointerPress, 'pointerId'> = PointerPress,
  TEvent = PointerEvent,
> = (
  press: TPress,
  handlers: PointerDragHandlers<TEvent>,
) => (() => void) | null;

/**
 * Follow a pointer pressed on an element until the drag ends.
 * @param press - The press: the element captures its pointer.
 * @param handlers - See {@link PointerDragHandlers}.
 * @returns What ends the drag early, telling nothing more; `null` when it
 *   ended at once, its pointer already gone.
 */
export function startPointerDrag(
  press: PointerPress,
  handlers: PointerDragHandlers,
): (() => void) | null {
  const element = press.currentTarget;
  const id = press.pointerId;
  const move = (event: Event) => {
    if (ofPointer(event, id)) handlers.onMove(event);
  };
  const end = (event: Event) => {
    if (!ofPointer(event, id)) return;
    stop();
    handlers.onEnd?.(
      event.type === 'pointerup' ? 'released' : 'cancelled',
      event,
    );
  };
  function stop(): void {
    element.removeEventListener('pointermove', move);
    for (const type of ENDS) element.removeEventListener(type, end);
    if (element.hasPointerCapture(id)) element.releasePointerCapture(id);
  }
  element.addEventListener('pointermove', move);
  for (const type of ENDS) element.addEventListener(type, end);
  if (!tryCapturePointer(element, id)) {
    stop();
    handlers.onEnd?.('cancelled', null);
    return null;
  }
  return stop;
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
function ofPointer(event: Event, pointerId: number): event is PointerEvent {
  return 'pointerId' in event && event.pointerId === pointerId;
}
