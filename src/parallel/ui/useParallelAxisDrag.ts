/**
 * Dragging an axis by its name to stand somewhere else.
 *
 * Two columns only show their relationship when they are neighbours, so the
 * order the axes stand in is a question the reader asks, not a decision the
 * caller takes once. The name is the handle: it is the only part of an axis
 * that is not already spoken for by the brush, and it is what a reader reaches
 * for anyway.
 *
 * The gesture moves the name and nothing else. Reordering the axes for real
 * would repaint every line on every frame, which a library of ten thousand
 * molecules cannot afford — so the figure shows where the axis would land and
 * moves it once, on release.
 */

import type { KeyboardEvent, PointerEvent } from 'react';
import { useRef, useState } from 'react';

import { usePointerDrag } from '../../hooks/ui/usePointerDrag.ts';
import type { ParallelAxisLayout } from '../core/parallelAxes.ts';
import {
  parallelAxisOrder,
  parallelDropIndex,
  parallelMoveAxis,
} from '../core/parallelOrder.ts';

/** What {@link useParallelAxisDrag} needs. */
export interface ParallelAxisDragOptions {
  /** The axes, from left to right, already placed. */
  layouts: readonly ParallelAxisLayout[];
  /**
   * Called with the axis ids in the order the reader put them in.
   * @default undefined — the axes cannot be moved
   */
  onAxisOrder?: ((ids: readonly string[]) => void) | undefined;
}

/** The name being dragged, and where it would land. */
export interface ParallelAxisDragState {
  /** Which axis is moving, as an index into the axes. */
  from: number;
  /** How far its name has been dragged, in pixels. */
  dx: number;
  /** Which place it would take if let go now. */
  to: number;
}

/** The reorder gesture, as the figure renders it. */
export interface ParallelAxisDrag {
  /** Whether the axes can be moved at all. */
  enabled: boolean;
  /** The name being dragged, or `null` when none is. */
  active: ParallelAxisDragState | null;
  /** Spread onto one axis's name. */
  propsFor: (index: number) => ParallelAxisHandleProps;
}

/** What one axis name carries so it can be dragged and stepped with the keys. */
export interface ParallelAxisHandleProps {
  /** Starts dragging the name: the drag follows the pointer until it ends, however it ends. */
  onPointerDown: (event: PointerEvent<HTMLElement>) => void;
  /** Steps the axis one place with ← and →. */
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  /** The name's place in the order Tab follows. */
  tabIndex: number;
}

/** A name that has not been dragged, and is not moving anything. */
const IDLE: ParallelAxisHandleProps = {
  onPointerDown: noop,
  onKeyDown: noop,
  tabIndex: -1,
};

/**
 * Move an axis by dragging its name, or by stepping it with the arrow keys.
 * @param options - See {@link ParallelAxisDragOptions}.
 * @returns The gesture. See {@link ParallelAxisDrag}.
 */
export function useParallelAxisDrag(
  options: ParallelAxisDragOptions,
): ParallelAxisDrag {
  const { layouts, onAxisOrder } = options;
  const [active, setActive] = useState<ParallelAxisDragState | null>(null);
  const originRef = useRef(0);
  // The drag is read back on release, outside a state updater: an updater may
  // run twice, and the drop must reach `onAxisOrder` once.
  const dragRef = useRef<ParallelAxisDragState | null>(null);

  function show(drag: ParallelAxisDragState | null): void {
    dragRef.current = drag;
    setActive(drag);
  }

  function move(from: number, to: number): void {
    if (onAxisOrder === undefined) return;
    const order = parallelAxisOrder(layouts);
    if (to < 0 || to >= order.length || to === from) return;
    onAxisOrder(parallelMoveAxis(order, from, to));
  }

  function dropAt(from: number, dx: number): number {
    const layout = layouts[from];
    if (layout === undefined) return from;
    return parallelDropIndex(layout.x + dx, layouts);
  }

  // A name is let go where it would land: released, it moves the axis there;
  // cancelled, it moves nothing.
  const { pressHandle } = usePointerDrag<number>({
    onPress: (press, index) => {
      if (index === undefined) return false;
      press.preventDefault();
      originRef.current = press.clientX;
      show({ from: index, dx: 0, to: index });
      return true;
    },
    onMove: (event) => {
      const held = dragRef.current;
      if (held === null) return;
      const dx = event.clientX - originRef.current;
      show({ from: held.from, dx, to: dropAt(held.from, dx) });
    },
    onEnd: (ended) => {
      const held = dragRef.current;
      show(null);
      if (ended === 'released' && held !== null) move(held.from, held.to);
    },
  });

  function propsFor(index: number): ParallelAxisHandleProps {
    if (onAxisOrder === undefined) return IDLE;
    return {
      tabIndex: 0,
      onPointerDown: (event) => {
        pressHandle(event, index);
      },
      onKeyDown: (event) => {
        const step =
          event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
        if (step === 0) return;
        event.preventDefault();
        move(index, index + step);
      },
    };
  }

  return { enabled: onAxisOrder !== undefined, active, propsFor };
}

function noop(): void {
  // A figure whose axes are fixed hands its names no handlers at all.
}
