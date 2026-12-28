/**
 * The tool in hand and the caption being typed. Choosing a tool puts back the
 * kind taken from the palette. The text tool opens a caption where the bench
 * is pressed, or on the caption pressed; a caption kept is one step of the undo
 * history. A press on the bench while a caption is typed only ends it: the box
 * keeps what was typed as it loses the keys.
 */

import type { PointerEvent } from 'react';

import { svgPointAt } from '../../chart/core/svgPoint.ts';
import type {
  Cell,
  ReadonlyCell,
  SignalTools,
} from '../../state/core/cells.ts';
import type { CaptionEditorResult } from '../captionEditor/captionEditorProps.ts';
import { realignedAnchor } from '../render/captionAlign.ts';
import type { DrawingStyle } from '../render/style.ts';

import { addCaption, captionById, updateCaption } from './captions.ts';
import type { BenchTyping } from './history.ts';
import type { BenchToolId, PickTool } from './tools.ts';
import { isPickTool } from './tools.ts';
import type { Bench } from './types.ts';

/** What the tool in hand and the caption being typed are kept on. */
export interface BenchToolOptions<K extends string> {
  /** The bench on screen. */
  bench: ReadonlyCell<Bench<K>>;
  /** The tool in hand. */
  tool: Cell<BenchToolId>;
  /** The caption being typed. */
  typing: Cell<BenchTyping | null>;
  /** The items selected. */
  selection: Cell<readonly string[]>;
  /** The kind taken from the palette; null while none is. */
  taken: ReadonlyCell<unknown>;
  /** Commit a change of the bench as one step of its history. */
  commit: (
    next: Bench<K>,
    selected?: string | readonly string[] | null,
  ) => void;
  /** Follow a press on empty space with a picking tool. */
  pickArea: (event: PointerEvent<SVGSVGElement>, tool: PickTool) => void;
  /** Put back the kind taken from the palette. */
  releaseHand: () => void;
  /** The drawing style of the captions, for the font a caption is set in. */
  captionStyle: DrawingStyle;
  /** `batch` from the site's signals. */
  signals: Pick<SignalTools, 'batch'>;
  /**
   * Called as the caption editor opens, so the view stays where it is while
   * the box is open.
   * @default undefined — nothing is called
   */
  holdView?: () => void;
}

/** What is done with the tool in hand and the caption being typed. */
export interface BenchTools {
  /**
   * Take a tool in hand.
   * @param tool - The tool.
   */
  setTool: (tool: BenchToolId) => void;
  /**
   * Choose a tool from the palette or by its key: it is taken in hand, and the
   * kind taken from the palette is put back.
   * @param tool - The tool.
   */
  chooseTool: (tool: BenchToolId) => void;
  /**
   * Open the caption editor, on a caption or at a point.
   * @param typing - The caption, or where a new one goes.
   */
  startTyping: (typing: BenchTyping) => void;
  /**
   * A press on the bench itself, or on a piece with the text tool in hand: the
   * text tool opens a caption where it is pressed; Select, Lasso and Erase
   * drag out what they pick, and a click lets go of what is selected.
   * @param event - The press.
   */
  pressPage: (event: PointerEvent<SVGSVGElement>) => void;
  /**
   * A caption double-clicked: its words are changed, whatever the tool but a
   * piece taken from the palette, which a click puts down.
   * @param id - The caption.
   */
  openCaption: (id: string) => void;
  /**
   * Keep what was typed: a new caption is written, a caption left with no
   * words is taken away, and a caption aligned anew keeps its place on the
   * bench. The font is written only when it is not the bench's own.
   * @param typed - What the editor hands back.
   * @returns Whether the editor may close: always.
   */
  keepTyped: (typed: CaptionEditorResult) => boolean;
  /** Close the caption editor. */
  stopTyping: () => void;
}

/**
 * The tool in hand and the caption being typed on a bench.
 * @param options - The bench, its signals and what the site does around them.
 * @returns The functions the palette, the keys and the drawing call.
 */
export function createBenchTools<K extends string>(
  options: BenchToolOptions<K>,
): BenchTools {
  const { tool, typing, selection, taken, signals } = options;
  const setTool = (next: BenchToolId): void => {
    tool.value = next;
  };
  const startTyping = (next: BenchTyping): void => {
    signals.batch(() => {
      options.holdView?.();
      typing.value = next;
      if ('id' in next) selection.value = [next.id];
    });
  };
  return {
    setTool,
    chooseTool: (next) => {
      signals.batch(() => {
        setTool(next);
        options.releaseHand();
      });
    },
    startTyping,
    pressPage: (event) => {
      if (event.button !== 0 || typing.peek() !== null) return;
      const current = tool.peek();
      if (isPickTool(current)) {
        options.pickArea(event, current);
        return;
      }
      const at = svgPointAt(event.currentTarget, event.clientX, event.clientY);
      if (at === null) return;
      // The box about to open keeps the keys the press would take from it.
      event.preventDefault();
      startTyping({ at });
    },
    openCaption: (id) => {
      if (typing.peek() === null && taken.peek() === null) startTyping({ id });
    },
    keepTyped: (typed) => {
      const writing = typing.peek();
      if (writing === null) return true;
      keepCaption(options, writing, typed);
      return true;
    },
    stopTyping: () => {
      typing.value = null;
    },
  };
}

function keepCaption<K extends string>(
  options: BenchToolOptions<K>,
  writing: BenchTyping,
  typed: CaptionEditorResult,
): void {
  const { captionStyle, commit } = options;
  const bench = options.bench.peek();
  const family =
    typed.family === captionStyle.captionFamily ? undefined : typed.family;
  if ('at' in writing) {
    const added = addCaption(bench, writing.at, typed.text, {
      align: typed.align,
      family,
      chemical: typed.chemical,
    });
    if (added.id !== null) commit(added.bench, added.id);
    return;
  }
  const caption = captionById(bench, writing.id);
  if (caption === undefined) return;
  const anchor =
    (caption.align ?? 'center') === typed.align
      ? caption
      : realignedAnchor(caption, typed.align, captionStyle);
  const next = updateCaption(bench, writing.id, {
    text: typed.text,
    x: anchor.x,
    y: anchor.y,
    align: typed.align,
    family,
    chemical: typed.chemical,
  });
  // A caption opened and closed unchanged is not a step to undo.
  const after = captionById(next, writing.id);
  if (JSON.stringify(after) !== JSON.stringify(caption)) commit(next);
}
