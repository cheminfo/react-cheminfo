/**
 * The captions of a bench: words written on the figure, the family's
 * `DrawText`, typed in its caption editor and drawn by its caption code. A
 * caption is an annotation: it stands where it is put — no model places it,
 * no grid snaps it — and no simulation reads it.
 */

import type { DrawText, TextLayout, TextPatch } from '../core/captions.ts';
import { addText, updateText } from '../core/captions.ts';
import { roundCoordinate } from '../core/geometry.ts';
import type { Point } from '../core/types.ts';

import type { Bench } from './types.ts';

/**
 * The captions of a bench, in the order they were written.
 * @param bench - The bench.
 * @returns Its captions, none when it holds none.
 */
export function captionsOf(bench: Bench): readonly DrawText[] {
  return bench.texts ?? [];
}

/**
 * A caption of the bench by its identifier.
 * @param bench - The bench.
 * @param id - The identifier.
 * @returns The caption, or undefined.
 */
export function captionById(bench: Bench, id: string): DrawText | undefined {
  for (const caption of captionsOf(bench)) {
    if (caption.id === id) return caption;
  }
  return undefined;
}

/**
 * Write a caption on a bench.
 * @param bench - The bench.
 * @param at - Its anchor, in points.
 * @param text - Its words, with the marks of a caption.
 * @param layout - Its alignment, font and formatting, when not the defaults.
 * @default layout {} — the defaults
 * @returns The bench with the caption and its identifier; the same bench and
 * `null` for words that are empty or too long.
 */
export function addCaption<K extends string>(
  bench: Bench<K>,
  at: Point,
  text: string,
  layout: TextLayout = {},
): { bench: Bench<K>; id: string | null } {
  const captions = [...captionsOf(bench)];
  // The pieces are read too, so the new name is one nothing on the bench
  // carries.
  const written = addText(
    { pieces: bench.pieces, objects: captions },
    at,
    text,
    layout,
  );
  const caption = written.objects.at(-1);
  if (written.objects === captions || caption === undefined) {
    return { bench, id: null };
  }
  return { bench: withCaptions(bench, written.objects), id: caption.id };
}

/**
 * Change a caption. One left with no words is taken away.
 * @param bench - The bench.
 * @param id - The caption.
 * @param patch - What changes.
 * @returns The bench, the same one when the change is refused.
 */
export function updateCaption<K extends string>(
  bench: Bench<K>,
  id: string,
  patch: TextPatch,
): Bench<K> {
  const document = { objects: [...captionsOf(bench)] };
  const updated = updateText(document, id, patch);
  return updated === document ? bench : withCaptions(bench, updated.objects);
}

/**
 * Move a caption so its anchor stands at a point.
 * @param bench - The bench.
 * @param id - The caption.
 * @param to - Where its anchor goes, in points.
 * @returns The bench.
 */
export function moveCaption<K extends string>(
  bench: Bench<K>,
  id: string,
  to: Point,
): Bench<K> {
  return updateCaption(bench, id, {
    x: roundCoordinate(to.x),
    y: roundCoordinate(to.y),
  });
}

/**
 * Take a caption off a bench.
 * @param bench - The bench.
 * @param id - The caption.
 * @returns The bench, the same one when it holds no such caption.
 */
export function removeCaption<K extends string>(
  bench: Bench<K>,
  id: string,
): Bench<K> {
  const captions = captionsOf(bench);
  const kept: DrawText[] = [];
  for (const caption of captions) {
    if (caption.id !== id) kept.push(caption);
  }
  return kept.length === captions.length ? bench : withCaptions(bench, kept);
}

// A bench with no caption carries no list of them, as one written before
// captions were; it keeps its paper.
function withCaptions<K extends string>(
  bench: Bench<K>,
  captions: DrawText[],
): Bench<K> {
  if (captions.length > 0) return { ...bench, texts: captions };
  const { texts: _texts, ...rest } = bench;
  return rest;
}
