/**
 * The text boxes of a bench, each change a pure one: write one, change its
 * words, move it, take it away. A text box is the family's caption, so it
 * reads and sets its words as draw.cheminfo.org does. Where a site's text
 * boxes are written as a whole, with no caption editor's checks on the words,
 * this is the API; a site that types its captions into the caption editor
 * uses the caption functions.
 */

import type { DrawText } from '../core/captions.ts';
import { roundCoordinate } from '../core/geometry.ts';

import { freeId } from './bench.ts';
import type { Bench } from './types.ts';

/** What a new text box is given beside its words. */
export type NewTextBox = Omit<DrawText, 'type' | 'id'>;

/**
 * A text box of a bench by its identifier.
 * @param bench - The bench.
 * @param id - The identifier.
 * @returns The text box, or undefined.
 */
export function textBoxById(bench: Bench, id: string): DrawText | undefined {
  for (const text of bench.texts ?? []) {
    if (text.id === id) return text;
  }
  return undefined;
}

/**
 * Write a new text box on a bench.
 * @param bench - The bench.
 * @param text - Its words, where it stands and how it is set.
 * @returns The bench with it, and its identifier.
 */
export function addTextBox<K extends string>(
  bench: Bench<K>,
  text: NewTextBox,
): { bench: Bench<K>; id: string } {
  const id = freeId(bench, 'text');
  const added: DrawText = {
    ...text,
    type: 'text',
    id,
    x: roundCoordinate(text.x),
    y: roundCoordinate(text.y),
  };
  return { bench: { ...bench, texts: [...(bench.texts ?? []), added] }, id };
}

/**
 * Change a text box of a bench.
 * @param bench - The bench.
 * @param id - The text box.
 * @param change - What it becomes.
 * @returns The bench, the same one when nothing changed.
 */
export function updateTextBox<K extends string>(
  bench: Bench<K>,
  id: string,
  change: (text: DrawText) => DrawText,
): Bench<K> {
  const texts = bench.texts ?? [];
  const next = new Array<DrawText>(texts.length);
  let changed = false;
  for (let index = 0; index < texts.length; index++) {
    const text = texts[index] as DrawText;
    const changedText = text.id === id ? change(text) : text;
    if (changedText !== text) changed = true;
    next[index] = changedText;
  }
  return changed ? { ...bench, texts: next } : bench;
}

/**
 * Move a text box so its anchor stands at a point.
 * @param bench - The bench.
 * @param id - The text box.
 * @param to - Where its anchor goes, in points.
 * @param to.x - From the left of the canvas.
 * @param to.y - From the top of the canvas.
 * @returns The bench.
 */
export function moveTextBox<K extends string>(
  bench: Bench<K>,
  id: string,
  to: { x: number; y: number },
): Bench<K> {
  const x = roundCoordinate(to.x);
  const y = roundCoordinate(to.y);
  return updateTextBox(bench, id, (text) =>
    text.x === x && text.y === y ? text : { ...text, x, y },
  );
}

/**
 * Take a text box off a bench.
 * @param bench - The bench.
 * @param id - The text box.
 * @returns The bench.
 */
export function removeTextBox<K extends string>(
  bench: Bench<K>,
  id: string,
): Bench<K> {
  const texts = bench.texts ?? [];
  const kept: DrawText[] = [];
  for (const text of texts) {
    if (text.id !== id) kept.push(text);
  }
  return kept.length === texts.length ? bench : { ...bench, texts: kept };
}
