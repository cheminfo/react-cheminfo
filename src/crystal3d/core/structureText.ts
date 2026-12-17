/**
 * The atoms as a file molstar can read.
 *
 * XYZ, and only XYZ: the page has already applied every operation, so the
 * viewer needs a format that carries elements and Cartesian coordinates and
 * nothing else. Handing molstar a CIF would invite it to expand the symmetry a
 * second time, which is the one thing a crystal view must not let it do. A page
 * handed such a file, as a link from another site, reads it back with
 * {@link readXyzText}.
 */

import type { ViewerAtom } from './types.ts';

/**
 * Write the atoms as XYZ.
 * @param atoms - The whole scene, Cartesian ångström.
 * @param comment - The second line of the file, which molstar keeps as the
 *   model's comment.
 * @returns The file text, ending in a newline.
 * @throws {Error} When there are no atoms: molstar reads a count of zero as the end of
 *   the file and returns a model with no atoms rather than an error.
 */
export function toXyzText(
  atoms: readonly ViewerAtom[],
  comment = 'crystal',
): string {
  if (atoms.length === 0) {
    throw new Error('an XYZ file needs at least one atom.');
  }
  const lines: string[] = [String(atoms.length), comment];
  for (const atom of atoms) {
    const [x, y, z] = atom.position;
    lines.push(`${atom.element} ${format(x)} ${format(y)} ${format(z)}`);
  }
  return `${lines.join('\n')}\n`;
}

/** What the first frame of an XYZ file holds. */
export interface XyzFile {
  /** The second line, where a writer puts the name. */
  readonly comment: string;
  /** The atoms, in the file's order, Cartesian ångström. */
  readonly atoms: ViewerAtom[];
}

/**
 * Read an XYZ file: a count, a comment line, then one atom per line, its
 * element and three coordinates. Columns after those, and the frames after the
 * first, are left unread.
 * @param text - The file text.
 * @returns The comment and the atoms, each symbol written properly (`CL` reads
 *   as `Cl`).
 * @throws {Error} When the count is not a positive whole number, when the file
 *   holds fewer atoms than it counts, or when a line is not an element followed
 *   by three numbers.
 */
export function readXyzText(text: string): XyzFile {
  const lines = text.split(/\r?\n/);
  const count = Number((lines[0] ?? '').trim());
  if (!Number.isInteger(count) || count < 1) {
    throw new Error('an XYZ file starts with the number of its atoms.');
  }
  if (lines.length < count + 2) {
    throw new Error(
      `the file counts ${count} atoms and holds ${Math.max(0, lines.length - 2)}.`,
    );
  }
  const atoms: ViewerAtom[] = new Array(count);
  for (let index = 0; index < count; index++) {
    atoms[index] = readAtomLine(lines[index + 2] ?? '', index + 3);
  }
  return { comment: (lines[1] ?? '').trim(), atoms };
}

/**
 * One atom line: an element, then three coordinates.
 * @param line - The line.
 * @param number - Its number in the file, from one, for the message.
 * @returns The atom.
 */
function readAtomLine(line: string, number: number): ViewerAtom {
  const [symbol = '', x = '', y = '', z = ''] = line.trim().split(/\s+/);
  const position: [number, number, number] = [Number(x), Number(y), Number(z)];
  if (
    !/^[a-z]{1,3}$/i.test(symbol) ||
    z === '' ||
    !Number.isFinite(position[0]) ||
    !Number.isFinite(position[1]) ||
    !Number.isFinite(position[2])
  ) {
    throw new Error(
      `line ${number} is not an element followed by three coordinates.`,
    );
  }
  const element =
    symbol.charAt(0).toUpperCase() + symbol.slice(1).toLowerCase();
  return { element, position };
}

/**
 * Six decimals is a thousandth of the shortest bond, and reads as a number.
 * @param value - A coordinate, ångström.
 * @returns It with six decimals, never `-0.000000`.
 */
function format(value: number): string {
  return (value === 0 ? 0 : value).toFixed(6);
}
