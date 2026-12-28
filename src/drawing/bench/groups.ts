/**
 * Groups of a bench, as draw.cheminfo.org groups: pieces and captions
 * selected, moved, scaled and turned as one, and groups of groups. The model
 * is react-cheminfo's; this module says which items a bench holds, and keeps
 * its groups in step with them when some are taken away.
 */

import type { DrawText } from '../core/captions.ts';
import { parseGroups } from '../core/groupFiles.ts';
import type { DrawGroup } from '../core/groups.ts';
import { reconcileGroups, withGroup, withoutGroups } from '../core/groups.ts';

import { freeId } from './bench.ts';
import type { Bench, Piece } from './types.ts';

/**
 * Every item of a bench, by name: the ones a selection can hold.
 * @param bench - The bench.
 * @returns Their names, pieces first and captions last.
 */
export function itemIds(bench: Bench): string[] {
  const ids: string[] = [];
  for (const piece of bench.pieces) ids.push(piece.id);
  for (const caption of bench.texts ?? []) ids.push(caption.id);
  return ids;
}

/**
 * Group the outermost things some items belong to.
 * @param bench - The bench.
 * @param ids - The items.
 * @returns The bench with the new group, or undefined when the items belong
 * to fewer than two things.
 */
export function groupItems<K extends string>(
  bench: Bench<K>,
  ids: readonly string[],
): Bench<K> | undefined {
  const groups = withGroup(bench.groups, ids, freeId(bench, 'group'));
  return groups ? { ...bench, groups } : undefined;
}

/**
 * Take apart, one level, the outermost groups some items belong to.
 * @param bench - The bench.
 * @param ids - The items.
 * @returns The bench without those groups, or undefined when the items
 * belong to none.
 */
export function ungroupItems<K extends string>(
  bench: Bench<K>,
  ids: readonly string[],
): Bench<K> | undefined {
  const groups = withoutGroups(bench.groups, ids);
  return groups ? withGroups(bench, groups) : undefined;
}

/**
 * Take items off a bench, pieces and captions alike; a group left with one
 * member dissolves.
 * @param bench - The bench.
 * @param ids - The items.
 * @returns The bench, the same one when it holds none of them.
 */
export function removeItems<K extends string>(
  bench: Bench<K>,
  ids: Iterable<string>,
): Bench<K> {
  const gone = new Set(ids);
  const pieces: Array<Piece<K>> = [];
  for (const piece of bench.pieces) {
    if (!gone.has(piece.id)) pieces.push(piece);
  }
  const texts: DrawText[] = [];
  for (const text of bench.texts ?? []) {
    if (!gone.has(text.id)) texts.push(text);
  }
  const removed =
    pieces.length !== bench.pieces.length ||
    texts.length !== (bench.texts?.length ?? 0);
  if (!removed) return bench;
  const { texts: _texts, ...rest } = bench;
  const next: Bench<K> =
    texts.length > 0 ? { ...rest, pieces, texts } : { ...rest, pieces };
  return reconciledGroups(next);
}

/**
 * The bench with its groups in step with the items it still holds: a member
 * taken away leaves its group, and a group left with one member dissolves.
 * @param bench - The bench.
 * @returns The same bench when its groups already fit.
 */
export function reconciledGroups<K extends string>(bench: Bench<K>): Bench<K> {
  if (bench.groups === undefined) return bench;
  const groups = reconcileGroups(bench.groups, new Set(itemIds(bench)));
  return groups === bench.groups ? bench : withGroups(bench, groups);
}

/**
 * The groups a figure carries, read and kept to the items the bench holds.
 * @param bench - The bench read, without its groups.
 * @param value - The groups as the figure carries them.
 * @returns The bench with its groups.
 */
export function withReadGroups<K extends string>(
  bench: Bench<K>,
  value: unknown,
): Bench<K> {
  const groups = parseGroups(value);
  return groups ? reconciledGroups({ ...bench, groups }) : bench;
}

// A bench with no group carries no list of them, as one written before groups
// were.
function withGroups<K extends string>(
  bench: Bench<K>,
  groups: readonly DrawGroup[],
): Bench<K> {
  const { groups: _groups, ...rest } = bench;
  return groups.length > 0 ? { ...rest, groups: [...groups] } : rest;
}
