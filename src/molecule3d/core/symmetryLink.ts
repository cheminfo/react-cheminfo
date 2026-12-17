/**
 * The address of the page that studies a molecule's symmetry further: the
 * atoms on screen handed to SymmeTry, with the tolerance they were read at.
 */

import { toXyzText } from '../../crystal3d/core/structureText.ts';
import type { ViewerAtom } from '../../crystal3d/core/types.ts';
import { siteById } from '../../ecosystem/core/lookup.ts';
import { siteUrl } from '../../ecosystem/core/sites.ts';
import { packLinkValueIfFits } from '../../share/core/linkValue.ts';

/**
 * The SymmeTry address opening these atoms at this tolerance.
 * @param atoms - The atoms on screen, Cartesian ångström.
 * @param options - What else the address carries.
 * @param options.tolerance - The tolerance the group was read at, ångström.
 * @param options.name - What the molecule is called there.
 * @param options.language - The language the visitor reads in.
 * @returns The address, or `undefined` when the atoms are too many for a link.
 */
export async function symmetryPageUrl(
  atoms: readonly ViewerAtom[],
  options: { tolerance: number; name: string; language?: string },
): Promise<string | undefined> {
  if (atoms.length === 0) return undefined;
  const token = await packLinkValueIfFits(toXyzText(atoms, options.name));
  if (token === undefined) return undefined;
  const url = new URL(
    siteUrl(siteById('symmetry'), { language: options.language }),
  );
  url.searchParams.set('xyz', token);
  url.searchParams.set('tolerance', String(options.tolerance));
  return url.href;
}
