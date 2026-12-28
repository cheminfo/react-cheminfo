/**
 * What can be done to a bench, each as a pure change: put a piece down, move
 * it, turn it, set one of its values, take it away.
 */

import { roundCoordinate } from '../core/geometry.ts';

import type {
  Bench,
  KindBounds,
  ParameterBounds,
  ParameterSpec,
  Piece,
} from './types.ts';

/** A bench with nothing on it. */
export const EMPTY_BENCH: Bench<never> = { pieces: [] };

/**
 * Whether nothing stands on a bench, and nothing is written on it.
 * @param bench - The bench.
 * @returns Whether it is empty.
 */
export function isEmptyBench(bench: Bench): boolean {
  return bench.pieces.length === 0 && (bench.texts?.length ?? 0) === 0;
}

/**
 * A piece of the bench by its identifier.
 * @param bench - The bench.
 * @param id - The identifier.
 * @returns The piece, or undefined.
 */
export function pieceById<K extends string>(
  bench: Bench<K>,
  id: string,
): Piece<K> | undefined {
  for (const piece of bench.pieces) {
    if (piece.id === id) return piece;
  }
  return undefined;
}

/**
 * Put a new piece on a bench, with the values its kind starts from.
 * @param bench - The bench.
 * @param kind - What it is.
 * @param spec - What its kind declares.
 * @param spec.parameters - Its settings, each with the value it starts from.
 * @param at - Where its centre stands, and how it is turned.
 * @param at.x - From the left of the canvas, in points.
 * @param at.y - From the top of the canvas, in points.
 * @param at.angle - Clockwise, in degrees.
 * @returns The bench with the piece, and its identifier.
 */
export function addPiece<K extends string>(
  bench: Bench<K>,
  kind: K,
  spec: { parameters: readonly ParameterBounds[] },
  at: { x: number; y: number; angle?: number },
): { bench: Bench<K>; id: string } {
  const id = freeId(bench, kind);
  const values: Record<string, number> = {};
  for (const parameter of spec.parameters) {
    values[parameter.key] = parameter.initial;
  }
  const piece: Piece<K> = {
    id,
    kind,
    x: roundCoordinate(at.x),
    y: roundCoordinate(at.y),
    angle: normalizeBenchAngle(at.angle ?? 0),
    values,
  };
  return { bench: { ...bench, pieces: [...bench.pieces, piece] }, id };
}

/**
 * Change one piece of a bench.
 * @param bench - The bench.
 * @param id - The piece.
 * @param change - What it becomes.
 * @returns The bench, the same one when nothing changed.
 */
export function updatePiece<K extends string>(
  bench: Bench<K>,
  id: string,
  change: (piece: Piece<K>) => Piece<K>,
): Bench<K> {
  const pieces = new Array<Piece<K>>(bench.pieces.length);
  let changed = false;
  for (let index = 0; index < bench.pieces.length; index++) {
    const piece = bench.pieces[index] as Piece<K>;
    const next = piece.id === id ? change(piece) : piece;
    if (next !== piece) changed = true;
    pieces[index] = next;
  }
  return changed ? { ...bench, pieces } : bench;
}

/**
 * Move a piece so its centre stands at a point.
 * @param bench - The bench.
 * @param id - The piece.
 * @param to - Where its centre goes.
 * @param to.x - From the left of the canvas, in points.
 * @param to.y - From the top of the canvas, in points.
 * @returns The bench.
 */
export function movePiece<K extends string>(
  bench: Bench<K>,
  id: string,
  to: { x: number; y: number },
): Bench<K> {
  return updatePiece(bench, id, (piece) => {
    const x = roundCoordinate(to.x);
    const y = roundCoordinate(to.y);
    return x === piece.x && y === piece.y ? piece : { ...piece, x, y };
  });
}

/**
 * Turn a piece to an angle.
 * @param bench - The bench.
 * @param id - The piece.
 * @param angle - Clockwise, in degrees.
 * @returns The bench.
 */
export function turnPiece<K extends string>(
  bench: Bench<K>,
  id: string,
  angle: number,
): Bench<K> {
  const turned = normalizeBenchAngle(angle);
  return updatePiece(bench, id, (piece) =>
    piece.angle === turned ? piece : { ...piece, angle: turned },
  );
}

/**
 * Set one value of a piece, kept within what its kind allows; a value bounded
 * by the one set is brought back within its new bound.
 * @param bench - The bench.
 * @param catalog - What each kind declares.
 * @param id - The piece.
 * @param key - The value's key.
 * @param value - What it is set to.
 * @returns The bench.
 */
export function setPieceValue<K extends string>(
  bench: Bench<K>,
  catalog: KindBounds<K>,
  id: string,
  key: string,
  value: number,
): Bench<K> {
  return updatePiece(bench, id, (piece) => {
    const { parameters } = catalog[piece.kind];
    let parameter: ParameterBounds | undefined;
    for (const spec of parameters) {
      if (spec.key !== key) continue;
      parameter = spec;
      break;
    }
    if (!parameter || !Number.isFinite(value)) return piece;
    const kept = keptValue(parameter, value, piece.values);
    if (piece.values[key] === kept) return piece;
    const values = { ...piece.values, [key]: kept };
    for (const bounded of parameters) {
      const current = values[bounded.key];
      if (bounded.maxOf === undefined || current === undefined) continue;
      values[bounded.key] = keptValue(bounded, current, values);
    }
    return { ...piece, values };
  });
}

/**
 * Take a piece off a bench.
 * @param bench - The bench.
 * @param id - The piece.
 * @returns The bench.
 */
export function removePiece<K extends string>(
  bench: Bench<K>,
  id: string,
): Bench<K> {
  const pieces: Array<Piece<K>> = [];
  for (const piece of bench.pieces) {
    if (piece.id !== id) pieces.push(piece);
  }
  return pieces.length === bench.pieces.length ? bench : { ...bench, pieces };
}

/**
 * A value as a setting keeps it: within its bounds — those the other settings
 * of its piece set too — and whole when it counts; one picked from a list is
 * the nearest of its values.
 * @param parameter - The setting.
 * @param value - What it is set to.
 * @param values - The other settings of its piece, for a bound they set.
 * @default values undefined — the setting's own largest value applies
 * @returns The value kept.
 */
export function keptValue(
  parameter: ParameterBounds,
  value: number,
  values?: Readonly<Record<string, number>>,
): number {
  const { choices, integer, min, maxOf } = parameter;
  if (choices && choices.length > 0) return nearestChoice(choices, value);
  const max =
    maxOf === undefined || values === undefined
      ? parameter.max
      : Math.min(parameter.max, maxOf(values));
  const whole = integer ? Math.round(value) : value;
  return Math.min(max, Math.max(min, whole));
}

/**
 * Whether a setting is listed for a piece: one that only applies under some
 * values of another — an FM deviation, under a modulation set to FM — or one
 * the site hides for the values at hand is left out.
 * @param parameter - The setting.
 * @param values - The piece's values.
 * @returns Whether the panel lists it.
 */
export function isParameterShown(
  parameter: Pick<ParameterSpec, 'shown' | 'shownWhen'>,
  values: Readonly<Record<string, number>>,
): boolean {
  const { shown, shownWhen } = parameter;
  if (shown !== undefined && !shown(values)) return false;
  if (shownWhen === undefined) return true;
  const value = values[shownWhen.key];
  return value !== undefined && shownWhen.values.includes(value);
}

/**
 * An identifier nothing on the bench carries yet, piece, caption or group: the
 * kind, then a number.
 * @param bench - The bench.
 * @param kind - What the new piece is.
 * @returns The identifier.
 */
export function freeId(bench: Bench, kind: string): string {
  const taken = new Set<string>();
  for (const piece of bench.pieces) taken.add(piece.id);
  for (const caption of bench.texts ?? []) taken.add(caption.id);
  for (const group of bench.groups ?? []) taken.add(group.id);
  let index = 1;
  while (taken.has(`${kind}${index}`)) index++;
  return `${kind}${index}`;
}

/**
 * An angle in degrees brought between 0 and 360, to the tenth.
 * @param angle - In degrees.
 * @returns The same direction.
 */
export function normalizeBenchAngle(angle: number): number {
  const turned = ((angle % 360) + 360) % 360;
  const rounded = Math.round(turned * 10) / 10;
  return rounded === 360 ? 0 : rounded;
}

// The value of a list nearest a value, so a value written by hand, or by an
// older version with a longer list, still names one of them.
function nearestChoice(
  choices: ReadonlyArray<{ value: number }>,
  value: number,
): number {
  let best = choices[0]?.value ?? value;
  for (const choice of choices) {
    if (Math.abs(choice.value - value) < Math.abs(best - value)) {
      best = choice.value;
    }
  }
  return best;
}
