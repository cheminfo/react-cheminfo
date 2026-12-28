/**
 * A bench read back from parsed JSON — a file, a draft, a figure — keeping
 * what fits the site's catalog and dropping the rest, so a figure written by
 * an older version, or edited by hand, still opens. Captions, groups and the
 * paper are read as the family reads them, and the settings of the whole bench
 * as the site declares them.
 */

import { isFiniteNumber, isRecord } from '../../values/core/values.ts';
import type { DrawText } from '../core/captions.ts';
import { parseText } from '../core/captions.ts';
import { parsePage } from '../core/pages.ts';

import { keptValue, normalizeBenchAngle } from './bench.ts';
import { withReadGroups } from './groups.ts';
import type {
  Bench,
  KindBounds,
  ParameterBounds,
  PartRatings,
  Piece,
  PiecePart,
} from './types.ts';

/**
 * A bench from parsed JSON.
 * @param value - What was parsed.
 * @param catalog - What each kind declares.
 * @param settings - The settings of the whole bench the site declares.
 * @default settings [] — the bench carries none
 * @returns The bench, or undefined when the value holds no list of pieces.
 */
export function readBench<K extends string>(
  value: unknown,
  catalog: KindBounds<K>,
  settings: readonly ParameterBounds[] = [],
): Bench<K> | undefined {
  if (!isRecord(value) || !Array.isArray(value.pieces)) return undefined;
  const pieces: Array<Piece<K>> = [];
  const seen = new Set<string>();
  for (const item of value.pieces) {
    const piece = readPiece(item, catalog);
    if (piece === undefined || seen.has(piece.id)) continue;
    seen.add(piece.id);
    pieces.push(piece);
  }
  const bench: Bench<K> = { pieces };
  const captions = readCaptions(value.texts, seen);
  if (captions.length > 0) bench.texts = captions;
  const page = parsePage(value.page);
  if (page) bench.page = page;
  const kept = readSettings(value.settings, settings);
  if (kept) bench.settings = kept;
  return withReadGroups(bench, value.groups);
}

/**
 * The real part a piece stands for, from parsed JSON.
 * @param value - What was parsed.
 * @returns The part, or undefined when the value names none.
 */
export function readPart(value: unknown): PiecePart | undefined {
  if (!isRecord(value)) return undefined;
  const reference = shortText(value.reference);
  if (reference === undefined) return undefined;
  const part: PiecePart = { reference };
  const maker = shortText(value.maker);
  if (maker !== undefined) part.maker = maker;
  const casing = shortText(value.package);
  if (casing !== undefined) part.package = casing;
  const ratings: PartRatings = {};
  const stored = isRecord(value.ratings) ? value.ratings : {};
  for (const key of RATING_KEYS) {
    const rating = stored[key];
    if (isFiniteNumber(rating) && rating > 0) ratings[key] = rating;
  }
  if (Object.keys(ratings).length > 0) part.ratings = ratings;
  return part;
}

const RATING_KEYS = ['voltage', 'current', 'power'] as const;

// A caption whose name a piece or another caption already carries is dropped.
function readCaptions(value: unknown, seen: Set<string>): DrawText[] {
  const captions: DrawText[] = [];
  if (!Array.isArray(value)) return captions;
  for (const item of value) {
    const caption = parseText(item);
    if (caption === undefined || seen.has(caption.id)) continue;
    seen.add(caption.id);
    captions.push(caption);
  }
  return captions;
}

// The settings that are declared and hold a number; none when none does.
function readSettings(
  value: unknown,
  specs: readonly ParameterBounds[],
): Record<string, number> | undefined {
  if (!isRecord(value)) return undefined;
  const kept: Record<string, number> = {};
  let found = false;
  for (const spec of specs) {
    const read = value[spec.key];
    if (!isFiniteNumber(read)) continue;
    kept[spec.key] = keptValue(spec, read);
    found = true;
  }
  return found ? kept : undefined;
}

function readPiece<K extends string>(
  value: unknown,
  catalog: KindBounds<K>,
): Piece<K> | undefined {
  if (!isRecord(value)) return undefined;
  const { id, kind, x, y, angle } = value;
  if (typeof id !== 'string' || id === '' || id.length > 64) return undefined;
  if (typeof kind !== 'string' || !Object.hasOwn(catalog, kind)) {
    return undefined;
  }
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) return undefined;
  const { parameters } = catalog[kind as K];
  const stored = isRecord(value.values) ? value.values : {};
  const values: Record<string, number> = {};
  const missing = new Set<string>();
  for (const parameter of parameters) {
    const read = stored[parameter.key];
    if (isFiniteNumber(read)) {
      values[parameter.key] = read;
    } else {
      values[parameter.key] = parameter.whenMissing ?? parameter.initial;
      missing.add(parameter.key);
    }
  }
  // Kept once every value is read, so a bound one setting sets on another
  // reads the setting as it was saved.
  for (const parameter of parameters) {
    if (missing.has(parameter.key) && parameter.maxOf === undefined) continue;
    const read = values[parameter.key] ?? parameter.initial;
    values[parameter.key] = keptValue(parameter, read, values);
  }
  const piece: Piece<K> = {
    id,
    kind: kind as K,
    x,
    y,
    angle: isFiniteNumber(angle) ? normalizeBenchAngle(angle) : 0,
    values,
  };
  const part = readPart(value.part);
  if (part) piece.part = part;
  return piece;
}

function shortText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim();
  return text === '' || text.length > 80 ? undefined : text;
}
