/**
 * A drag across empty space with a picking tool, as on draw: the select tool
 * and the eraser drag out a box, the lasso draws a loop, and on release what
 * lies wholly inside is selected — added to the selection with Shift — or,
 * for the eraser, taken away. A press lets go of the selection, unless Shift
 * is held.
 */

import type { PointerEvent } from 'react';

import { svgPointAt } from '../../chart/core/svgPoint.ts';
import { CLICK_SLOP, followPointer } from '../../hooks/ui/followPointer.ts';
import type { Cell } from '../../state/core/cells.ts';
import { boxFromCorners, distance } from '../core/geometry.ts';
import type { Box, Point } from '../core/types.ts';

import type { BenchGeometry } from './selectionArea.ts';
import { itemsInBox, itemsInLoop } from './selectionArea.ts';
import type { PickTool } from './tools.ts';
import type { Bench } from './types.ts';

/** The box or the loop a selection or an eraser is being dragged out with. */
export type BenchMarquee = { box: Box } | { loop: Point[] };

/** What a drag across empty space is kept on, and what it does on release. */
export interface PickAreaOptions<K extends string> {
  /** The bench on screen, read as the pointer is let go. */
  bench: { peek: () => Bench<K> };
  /** What the bench's model says about the room its items take. */
  geometry: BenchGeometry<K>;
  /** The items selected. */
  selection: Cell<readonly string[]>;
  /** The box or the loop being dragged out, drawn over the bench. */
  marquee: Cell<BenchMarquee | null>;
  /** The items a press or a box picks, grown to the whole of their groups. */
  picked: (ids: readonly string[]) => string[];
  /** Add items to the selection, keeping those already in it. */
  addToSelection: (ids: readonly string[]) => void;
  /** Take items away, as the eraser does. */
  eraseItems: (ids: readonly string[]) => void;
  /**
   * The items a gesture may select: all but those a lesson keeps where they
   * are.
   * @default undefined — every item
   */
  unlocked?: (ids: readonly string[]) => string[];
}

/**
 * Follow a press on empty space until it is let go.
 * @param options - What the drag is kept on.
 * @returns The function a press on the bench's drawing calls.
 */
export function createPickArea<K extends string>(
  options: PickAreaOptions<K>,
): (
  event: PointerEvent<SVGElement>,
  tool: PickTool,
  svg?: SVGSVGElement,
) => void {
  const { bench, geometry, selection, marquee, unlocked } = options;
  const free = unlocked ?? ((ids: readonly string[]) => [...ids]);
  return (event, tool, drawing) => {
    const svg = drawing ?? (event.currentTarget as SVGSVGElement);
    const start = svgPointAt(svg, event.clientX, event.clientY);
    if (start === null) return;
    const additive = event.shiftKey;
    const origin = { x: event.clientX, y: event.clientY };
    const loop: Point[] = [start];
    let end = start;
    let dragging = false;
    let lastClient = origin;
    // A press on empty space lets go of what was selected, unless it adds.
    if (tool !== 'erase' && !additive) selection.value = [];
    const move = (moveEvent: globalThis.PointerEvent) => {
      const client = { x: moveEvent.clientX, y: moveEvent.clientY };
      if (!dragging && distance(client, origin) < CLICK_SLOP) return;
      const at = svgPointAt(svg, client.x, client.y);
      if (at === null) return;
      dragging = true;
      end = at;
      if (tool !== 'lasso') {
        marquee.value = { box: boxFromCorners(start, end) };
        return;
      }
      if (distance(client, lastClient) < CLICK_SLOP) return;
      lastClient = client;
      loop.push(end);
      marquee.value = { loop: [...loop] };
    };
    const stop = () => {
      marquee.value = null;
      if (!dragging) return;
      const current = bench.peek();
      const enclosed =
        tool === 'lasso'
          ? itemsInLoop(current, [...loop, end], geometry)
          : itemsInBox(current, boxFromCorners(start, end), geometry);
      // The eraser takes what it encloses, and nothing grouped with it.
      if (tool === 'erase') {
        options.eraseItems(enclosed);
        return;
      }
      const inside = free(options.picked(enclosed));
      if (additive) options.addToSelection(inside);
      else selection.value = inside;
    };
    followPointer(svg, event.pointerId, { move, end: stop });
  };
}
