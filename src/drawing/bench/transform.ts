/**
 * Several items of a bench moved, scaled or turned as one: a selection
 * dragged, or the handles of its frame. Here is what is the same on every
 * bench: items moved together by one shift, the settings a kind marks as
 * lengths scaled within their bounds, captions scaled and turned as the family
 * turns them, and, for a bench where nothing snaps, a whole selection scaled
 * and turned in one call. Where a piece goes when a selection is scaled or
 * turned on a bench whose model places it is the site's.
 */

import type { DrawText } from '../core/captions.ts';
import { roundCoordinate } from '../core/geometry.ts';
import type { Similarity } from '../core/transform.ts';
import { pointMap, transformCaption } from '../core/transform.ts';
import type { Point } from '../core/types.ts';

import { keptValue, normalizeBenchAngle } from './bench.ts';
import type { Bench, KindScaling, Piece } from './types.ts';

/** A turn about a point. */
export interface Turn {
  /** The point that stays where it is. */
  pivot: Point;
  /** How far everything turns, clockwise, in degrees. */
  rotation: number;
}

/**
 * Move several items together, pieces and captions alike.
 * @param bench - The bench.
 * @param ids - The items.
 * @param shift - How far they move, in points.
 * @returns The bench, the same one for no shift.
 */
export function moveItems<K extends string>(
  bench: Bench<K>,
  ids: Iterable<string>,
  shift: Point,
): Bench<K> {
  if (shift.x === 0 && shift.y === 0) return bench;
  const moving = new Set(ids);
  const pieces: Array<Piece<K>> = [];
  for (const piece of bench.pieces) {
    pieces.push(moving.has(piece.id) ? shifted(piece, shift) : piece);
  }
  const next: Bench<K> = { ...bench, pieces };
  if (bench.texts !== undefined) {
    const texts: DrawText[] = [];
    for (const text of bench.texts) {
      texts.push(moving.has(text.id) ? shifted(text, shift) : text);
    }
    next.texts = texts;
  }
  return next;
}

/**
 * The settings of a piece scaled with a selection: every one its kind marks
 * as a length takes the scale, to the thousandth and within its bounds; the
 * others stay as they are.
 * @param piece - The piece.
 * @param catalog - What each kind declares.
 * @param scale - How much larger the selection becomes.
 * @returns The settings, the same object when the scale is 1.
 */
export function scaledValues<K extends string>(
  piece: Piece<K>,
  catalog: KindScaling<K>,
  scale: number,
): Record<string, number> {
  if (scale === 1) return piece.values;
  const values = { ...piece.values };
  for (const parameter of catalog[piece.kind].parameters) {
    const value = values[parameter.key];
    if (!parameter.scaled || value === undefined) continue;
    values[parameter.key] = keptValue(
      parameter,
      Math.round(value * scale * 1000) / 1000,
    );
  }
  return values;
}

/**
 * Scale and turn the captions among some items about a pivot, as the handles
 * of the selection's frame ask: each anchor follows, each size scales and each
 * turn adds up. The pieces are left as they are.
 * @param bench - The bench.
 * @param ids - The items.
 * @param transform - The scale and the turn.
 * @param captionSize - The size a caption without its own is drawn at.
 * @returns The bench, the same one when it holds no caption.
 */
export function transformCaptions<K extends string>(
  bench: Bench<K>,
  ids: Iterable<string>,
  transform: Similarity,
  captionSize: number,
): Bench<K> {
  if (bench.texts === undefined) return bench;
  const moving = new Set(ids);
  const texts: DrawText[] = [];
  for (const text of bench.texts) {
    texts.push(
      moving.has(text.id)
        ? transformCaption(text, transform, captionSize)
        : text,
    );
  }
  return { ...bench, texts };
}

/**
 * Scale and turn several items together about a pivot, as the handles of the
 * selection's frame ask, on a bench where nothing snaps: a piece's centre
 * follows, its turn adds to its own and every setting its kind marks as a
 * length takes the scale, so a whole system scaled is the same system, larger.
 * @param bench - The bench.
 * @param catalog - What each kind declares, to know which settings are lengths.
 * @param ids - The items.
 * @param transform - The scale and the turn.
 * @param captionSize - The size a caption without its own is drawn at.
 * @returns The bench.
 */
export function transformItems<K extends string>(
  bench: Bench<K>,
  catalog: KindScaling<K>,
  ids: Iterable<string>,
  transform: Similarity,
  captionSize: number,
): Bench<K> {
  const moving = new Set(ids);
  const map = pointMap(transform);
  const pieces: Array<Piece<K>> = [];
  for (const piece of bench.pieces) {
    if (!moving.has(piece.id)) {
      pieces.push(piece);
      continue;
    }
    const at = map(piece);
    pieces.push({
      ...piece,
      x: at.x,
      y: at.y,
      angle: normalizeBenchAngle(piece.angle + transform.rotation),
      values: scaledValues(piece, catalog, transform.scale),
    });
  }
  const next: Bench<K> = { ...bench, pieces };
  if (bench.texts !== undefined) {
    const texts: DrawText[] = [];
    for (const text of bench.texts) {
      texts.push(
        moving.has(text.id)
          ? transformCaption(text, transform, captionSize)
          : text,
      );
    }
    next.texts = texts;
  }
  return next;
}

/**
 * Turn several items together about a point: each piece's place follows and
 * the turn adds to its own, its settings kept; a text box's anchor follows and
 * its words stay upright.
 * @param bench - The bench.
 * @param ids - The items.
 * @param turn - The point they turn about, and how far.
 * @returns The bench, the same one for no turn.
 */
export function turnItems<K extends string>(
  bench: Bench<K>,
  ids: Iterable<string>,
  turn: Turn,
): Bench<K> {
  if (normalizeBenchAngle(turn.rotation) === 0) return bench;
  const moving = new Set(ids);
  const map = pointMap({
    pivot: turn.pivot,
    scale: 1,
    rotation: turn.rotation,
  });
  const pieces: Array<Piece<K>> = [];
  for (const piece of bench.pieces) {
    if (!moving.has(piece.id)) {
      pieces.push(piece);
      continue;
    }
    const at = map(piece);
    pieces.push({
      ...piece,
      x: at.x,
      y: at.y,
      angle: normalizeBenchAngle(piece.angle + turn.rotation),
    });
  }
  const next: Bench<K> = { ...bench, pieces };
  if (bench.texts !== undefined) {
    const texts: DrawText[] = [];
    for (const text of bench.texts) {
      texts.push(moving.has(text.id) ? { ...text, ...map(text) } : text);
    }
    next.texts = texts;
  }
  return next;
}

function shifted<T extends Point>(item: T, shift: Point): T {
  return {
    ...item,
    x: roundCoordinate(item.x + shift.x),
    y: roundCoordinate(item.y + shift.y),
  };
}
