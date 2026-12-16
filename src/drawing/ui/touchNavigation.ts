/**
 * Fingers on a canvas, the way a tablet is held. Two fingers pan the view
 * and pinch it closer or farther. One finger is left to the tools, so a
 * canvas still draws by touch, until a pen is used: from then on the pen
 * draws and one finger pans, as in a drawing app, and a palm resting while
 * the pen is down does nothing at all.
 *
 * A finger the view takes is the view's alone: its events stop at the
 * element, before any tool hears them. When a second finger turns the first
 * one's stroke into a pinch, that stroke is cancelled as the browser cancels
 * one it takes over, with a `pointercancel`, so every canvas drops it with
 * nothing to wire.
 */

import { tryCapturePointer } from '../../hooks/ui/followPointer.ts';
import type { Camera } from '../core/camera.ts';
import { pannedCamera, pinchedCamera } from '../core/camera.ts';
import type { Point } from '../core/types.ts';

/** What the fingers move, read afresh on every move. */
export interface TouchNavigationView {
  /** Where the view looks now; `null` while it is not laid out. */
  camera: Camera | null;
  /** Called with where the view looks next. */
  onCamera: (camera: Camera) => void;
}

// Whether a pen has touched a canvas of this page: one finger pans from then
// on, on every canvas, as the visitor now holds the pen to draw.
let penUsed = false;

/** The touch a tool may be following: the first finger down. */
interface ToolTouch {
  /** The pointer. */
  pointerId: number;
  /** What it pressed, which hears its cancel. */
  target: EventTarget | null;
  /** Where it is, in screen pixels. */
  at: Point;
}

/**
 * Pan and pinch a canvas with the fingers, and set a palm aside while a pen
 * draws on it.
 * @param element - The element the canvas fills.
 * @param read - What the fingers move, read on every move.
 * @returns What stops listening, letting every finger go.
 */
export function followTouches(
  element: HTMLElement,
  read: () => TouchNavigationView,
): () => void {
  // The pens touching the canvas.
  const pens = new Set<number>();
  // The fingers the view follows, where each is, in screen pixels.
  const fingers = new Map<number, Point>();
  // The fingers set aside: a palm under the pen.
  const ignored = new Set<number>();
  let toolTouch: ToolTouch | null = null;

  function take(event: PointerEvent, pointerId: number, at: Point): void {
    fingers.set(pointerId, at);
    tryCapturePointer(element, pointerId);
    event.stopPropagation();
  }
  // The first finger's stroke is over for the tool that follows it, which
  // hears it cancelled: the fingers now pinch, or it was a palm under a pen.
  function dropToolTouch(): ToolTouch | null {
    const dropped = toolTouch;
    if (dropped === null) return null;
    toolTouch = null;
    const { pointerId, target, at } = dropped;
    const heard =
      target instanceof Node && target.isConnected ? target : element;
    heard.dispatchEvent(
      new PointerEvent('pointercancel', {
        bubbles: true,
        pointerId,
        pointerType: 'touch',
        isPrimary: true,
        clientX: at.x,
        clientY: at.y,
      }),
    );
    return dropped;
  }

  function onPointerDown(event: PointerEvent) {
    const { pointerId, pointerType, target, clientX, clientY } = event;
    if (pointerType === 'pen') {
      penUsed = true;
      pens.add(pointerId);
      const palm = dropToolTouch();
      if (palm) ignored.add(palm.pointerId);
      for (const finger of fingers.keys()) ignored.add(finger);
      fingers.clear();
      return;
    }
    if (pointerType !== 'touch' || isTextField(target)) return;
    const at = { x: clientX, y: clientY };
    if (pens.size > 0) {
      ignored.add(pointerId);
      event.stopPropagation();
    } else if (penUsed || fingers.size > 0) {
      take(event, pointerId, at);
    } else if (toolTouch === null) {
      toolTouch = { pointerId, target, at };
    } else {
      const first = dropToolTouch();
      if (first) take(event, first.pointerId, first.at);
      take(event, pointerId, at);
    }
  }
  function onPointerMove(event: PointerEvent) {
    const { pointerId, clientX, clientY } = event;
    if (ignored.has(pointerId)) {
      event.stopPropagation();
      return;
    }
    const at = { x: clientX, y: clientY };
    if (toolTouch?.pointerId === pointerId) toolTouch.at = at;
    const was = fingers.get(pointerId);
    if (was === undefined) return;
    event.stopPropagation();
    const { camera, onCamera } = read();
    const pair = firstTwo(fingers);
    fingers.set(pointerId, at);
    if (camera === null) return;
    if (pair.length < 2) {
      onCamera(pannedCamera(camera, at.x - was.x, at.y - was.y));
    } else if (pair.includes(pointerId)) {
      const rect = element.getBoundingClientRect();
      const centre = {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
      onCamera(
        pinchedCamera(
          camera,
          offsets(pair, fingers, centre, pointerId, was),
          offsets(pair, fingers, centre),
        ),
      );
    }
  }
  function onPointerEnd(event: PointerEvent) {
    const { pointerId } = event;
    if (pens.delete(pointerId)) return;
    if (toolTouch?.pointerId === pointerId) toolTouch = null;
    if (ignored.delete(pointerId) || fingers.delete(pointerId)) {
      event.stopPropagation();
      if (element.hasPointerCapture(pointerId)) {
        element.releasePointerCapture(pointerId);
      }
    }
  }
  // A finger whose capture was taken away will not be heard again.
  function onLostCapture(event: PointerEvent) {
    fingers.delete(event.pointerId);
  }
  const options = { capture: true } as const;
  element.addEventListener('pointerdown', onPointerDown, options);
  element.addEventListener('pointermove', onPointerMove, options);
  element.addEventListener('pointerup', onPointerEnd, options);
  element.addEventListener('pointercancel', onPointerEnd, options);
  element.addEventListener('lostpointercapture', onLostCapture);
  element.addEventListener('gesturestart', refuseGesture);
  return () => {
    element.removeEventListener('pointerdown', onPointerDown, options);
    element.removeEventListener('pointermove', onPointerMove, options);
    element.removeEventListener('pointerup', onPointerEnd, options);
    element.removeEventListener('pointercancel', onPointerEnd, options);
    element.removeEventListener('lostpointercapture', onLostCapture);
    element.removeEventListener('gesturestart', refuseGesture);
    for (const pointerId of fingers.keys()) {
      if (element.hasPointerCapture(pointerId)) {
        element.releasePointerCapture(pointerId);
      }
    }
  };
}

/**
 * Whether a press is in a text field, which keeps its own touches.
 * @param target - What was pressed.
 * @returns Whether it is an input, a text area or an editable element.
 */
export function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLElement && target.isContentEditable)
  );
}

// Safari zooms the whole page on a pinch of its own unless refused.
function refuseGesture(event: Event): void {
  event.preventDefault();
}

// The first two fingers down, which pinch; a third only waits its turn.
function firstTwo(fingers: ReadonlyMap<number, Point>): number[] {
  const pair: number[] = [];
  for (const pointerId of fingers.keys()) {
    pair.push(pointerId);
    if (pair.length === 2) break;
  }
  return pair;
}

// Where two fingers are, from the centre: one of them, optionally, where it
// was before its last move.
function offsets(
  pair: readonly number[],
  fingers: ReadonlyMap<number, Point>,
  centre: Point,
  movedId?: number,
  was?: Point,
): [Point, Point] {
  const [first, second] = pair as [number, number];
  return [
    offset(first === movedId && was ? was : fingers.get(first), centre),
    offset(second === movedId && was ? was : fingers.get(second), centre),
  ];
}

function offset(point: Point | undefined, centre: Point): Point {
  return point
    ? { x: point.x - centre.x, y: point.y - centre.y }
    : { x: 0, y: 0 };
}
