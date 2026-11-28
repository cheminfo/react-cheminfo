import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

import type { PointerDragEnd } from './followPointer.ts';
import { followPress } from './followPointer.ts';
import { createPointerDrags } from './pointerDrags.ts';

/** What {@link usePointerDrag} asks of a press, and tells of its drag. */
export interface PointerDragOptions<THandle = undefined> {
  /** The pointer moved, still pressed (`DragHandlers.move`). */
  onMove: (event: PointerEvent) => void;
  /**
   * The drag ended, and how (`DragHandlers.end`).
   * @default undefined — not told
   */
  onEnd?: (event: PointerEvent | null, ended: PointerDragEnd) => void;
  /**
   * The button a drag is pressed with: a press of any other starts none.
   * @default 0 — the main button: a left click, a finger, a pen's tip
   */
  button?: number;
  /**
   * Told of a press of the drag's button while no drag is under way, with
   * the handle pressed when the drag serves several: answer whether it starts
   * a drag, having set the drag up when it does — before its first move.
   * @default every such press starts one
   */
  onPress?: (press: ReactPointerEvent<Element>, handle?: THandle) => boolean;
}

/** What the element dragged carries, or each of its handles. */
export interface PointerDragProps<THandle = undefined> {
  /** Starts a drag on a press {@link PointerDragOptions.onPress} takes. */
  onPointerDown: (press: ReactPointerEvent<Element>) => void;
  /**
   * Starts a drag on a press of one of several handles — the names of a
   * figure's axes —, telling `onPress` which.
   */
  pressHandle: (press: ReactPointerEvent<Element>, handle: THandle) => void;
}

/**
 * A drag of an element by one pointer, as the prop of the element pressed:
 * from the press the element captures the pointer and follows it until the
 * drag ends, however it ends — released, cancelled or its capture taken away,
 * told once (`createPointerDrags`). A drag outlives the render that started it,
 * so it tells the handlers of the latest render, read through the one ref
 * this hook keeps: a handler closing over props that changed mid-drag is never
 * a stale one. An element unmounted mid-drag stops following, telling nothing.
 * One hook serves several handles too, each press naming its handle, and the
 * drag's button is asked of every press once, here.
 * @param options - See {@link PointerDragOptions}.
 * @returns The prop to spread on the element dragged.
 */
export function usePointerDrag<THandle = undefined>(
  options: PointerDragOptions<THandle>,
): PointerDragProps<THandle> {
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  const [drags] = useState(() => createPointerDrags(followPress));
  useEffect(() => () => drags.stop(), [drags]);
  const pressHandle = useCallback(
    (press: ReactPointerEvent<Element>, handle?: THandle) => {
      const { button = 0, onPress } = latest.current;
      if (drags.count() > 0 || press.button !== button) return;
      if (onPress !== undefined && !onPress(press, handle)) return;
      drags.follow(press, {
        move: (event) => latest.current.onMove(event),
        end: (event, ended) => latest.current.onEnd?.(event, ended),
      });
    },
    [drags],
  );
  const onPointerDown = useCallback(
    (press: ReactPointerEvent<Element>) => pressHandle(press),
    [pressHandle],
  );
  return { onPointerDown, pressHandle };
}
