/**
 * A press on a piece or a caption selects it, with whatever it is grouped
 * with, and the drag that follows moves it — a piece alone where the model
 * places it, a caption where it is let go — shown as it goes and committed
 * once let go. Pressed inside a selection of several, the whole selection
 * moves as one. Shift and a press add the item to the selection or take it
 * out; the eraser takes it away; a click on a caption already selected opens
 * it. With the text tool in hand a press on a caption opens it, and one on a
 * piece is the tool's. A press while a caption is typed only ends it.
 */

import type { PointerEvent } from 'react';

import { svgPointAt } from '../../chart/core/svgPoint.ts';
import { CLICK_SLOP, followPointer } from '../../hooks/ui/followPointer.ts';
import type { Cell, ReadonlyCell } from '../../state/core/cells.ts';
import type { Point } from '../core/types.ts';

import { pieceById } from './bench.ts';
import { captionById, moveCaption } from './captions.ts';
import type { BenchHistory, BenchTyping } from './history.ts';
import type { BenchSelection } from './selection.ts';
import type { Bench } from './types.ts';

/** What a press on a piece or a caption is kept on, and what it does. */
export interface BenchPressOptions<K extends string> {
  /** The bench on screen. */
  bench: ReadonlyCell<Bench<K>>;
  /** The tool in hand: Erase and Text act on a press, any other selects. */
  tool: ReadonlyCell<string>;
  /** The caption being typed. */
  typing: ReadonlyCell<BenchTyping | null>;
  /** The items selected. */
  selection: Cell<readonly string[]>;
  /** What is done with the selection. */
  actions: Pick<
    BenchSelection,
    'eraseItems' | 'picked' | 'toggleSelected' | 'unlocked'
  >;
  /** The history the drag previews on and commits to. */
  history: Pick<BenchHistory<K>, 'commit' | 'preview'>;
  /** Open the caption editor on a caption. */
  startTyping: (typing: BenchTyping) => void;
  /**
   * Where the items of a selection of several stand once the pointer has
   * moved by a shift, with what the pieces carry: the model's.
   */
  moveSelection: (
    bench: Bench<K>,
    ids: readonly string[],
    shift: Point,
  ) => Bench<K>;
  /**
   * Where a piece pressed alone stands once the pointer has carried it to a
   * point, from the bench as it was last shown: where the model places it.
   */
  placePiece: (bench: Bench<K>, id: string, to: Point) => Bench<K>;
  /**
   * Whether a lesson keeps a piece where it is: pressed, it is selected alone,
   * to be read, and stays.
   * @default undefined — no piece is kept
   */
  isLocked?: (id: string) => boolean;
  /**
   * Called as a drag starts, so the view stays where it is while the bench is
   * moved.
   * @default undefined — nothing is called
   */
  holdView?: () => void;
}

/**
 * What a press on a piece or a caption does.
 * @param options - The bench, its signals and what the model places.
 * @returns The press handler, given the drawing to read the pointer in its
 * points.
 */
export function createBenchPress<K extends string>(
  options: BenchPressOptions<K>,
): (
  event: PointerEvent<SVGElement>,
  id: string,
  svg: SVGSVGElement | null,
) => void {
  const { bench, tool, typing, selection, actions, history } = options;
  return (event, id, svg) => {
    if (typing.peek() !== null || event.button !== 0) return;
    const before = bench.peek();
    const caption = captionById(before, id);
    const held: Point | undefined = caption ?? pieceById(before, id);
    if (tool.peek() === 'erase') {
      event.stopPropagation();
      event.preventDefault();
      actions.eraseItems([id]);
      return;
    }
    if (tool.peek() === 'text') {
      if (caption === undefined) return;
      event.stopPropagation();
      event.preventDefault();
      options.startTyping({ id });
      return;
    }
    event.stopPropagation();
    if (options.isLocked?.(id)) {
      event.preventDefault();
      selection.value = [id];
      return;
    }
    if (event.shiftKey) {
      event.preventDefault();
      actions.toggleSelected(actions.picked([id]));
      return;
    }
    if (svg === null || held === undefined) return;
    const start = svgPointAt(svg, event.clientX, event.clientY);
    if (start === null) return;
    event.preventDefault();
    const current = selection.peek();
    const inSelection = current.length > 1 && current.includes(id);
    // A click on a caption already selected opens it for typing.
    const opens = caption !== undefined && current.includes(id);
    const selected = actions.unlocked(
      inSelection ? current : actions.picked([id]),
    );
    selection.value = selected;
    const offset = { x: held.x - start.x, y: held.y - start.y };
    // From the bench as it was last shown, so a piece the model places comes
    // back to where it stood when the pointer returns.
    const movedTo = (pointer: Point): Bench<K> => {
      if (selected.length > 1) {
        return options.moveSelection(before, selected, {
          x: pointer.x - start.x,
          y: pointer.y - start.y,
        });
      }
      const to = { x: pointer.x + offset.x, y: pointer.y + offset.y };
      return caption === undefined
        ? options.placePiece(bench.peek(), id, to)
        : moveCaption(bench.peek(), id, to);
    };
    options.holdView?.();
    const pressedAt = { x: event.clientX, y: event.clientY };
    let moved = false;
    const move = (moveEvent: globalThis.PointerEvent) => {
      // A click that trembles is still a click: nothing moves before the
      // pointer has gone a few pixels.
      const way = Math.hypot(
        moveEvent.clientX - pressedAt.x,
        moveEvent.clientY - pressedAt.y,
      );
      if (!moved && way < CLICK_SLOP) return;
      const pointer = svgPointAt(svg, moveEvent.clientX, moveEvent.clientY);
      if (pointer === null) return;
      moved = true;
      history.preview(movedTo(pointer));
    };
    const end = () => {
      if (moved) {
        history.commit(bench.peek(), undefined, before);
      } else if (opens) {
        options.startTyping({ id });
      } else if (inSelection) {
        // A click inside a selection of several narrows it to the item, and
        // whatever is grouped with it.
        selection.value = actions.picked([id]);
      }
    };
    followPointer(event.currentTarget, event.pointerId, { move, end });
  };
}
