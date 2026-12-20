/**
 * What a click on the table asks for: one element, or a whole run of them.
 */

import type { ElementBlock } from './elements.ts';

/**
 * A whole run of the table: one group, one period, or one block.
 *
 * Narrow on `kind` before reading `value`: a group or a period is numbered, a
 * block is lettered.
 */
export type ElementRange = NumberedRange | BlockRange;

/** One group or one period. */
export interface NumberedRange {
  /** Whether the run is a group or a period. */
  kind: 'group' | 'period';
  /** Its number: a group from 1 to 18, a period from 1 to 7. */
  value: number;
  /**
   * Whether the click asked for this run on top of what was already chosen —
   * Cmd on a Mac, Ctrl elsewhere — rather than in place of it. A reader
   * comparing two periods holds it down for the second one.
   */
  additive: boolean;
}

/** One block: the elements whose last electron enters the same subshell. */
export interface BlockRange {
  /** A block. */
  kind: 'block';
  /** Its letter. */
  value: ElementBlock;
  /** As for {@link NumberedRange.additive}. */
  additive: boolean;
}

/** One element, and what the click that picked it asked for. */
export interface ElementPick {
  /**
   * Whether the click asked for this element on top of what was already
   * chosen — Cmd on a Mac, Ctrl elsewhere — rather than in place of it. A tool
   * whose plain click already means something of its own — reading one element
   * into a card — tells the two apart by it, so one table both reads an
   * element and builds a set of them.
   */
  additive: boolean;
}
