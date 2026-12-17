/**
 * What the symmetry elements of a viewer were drawn from, for the corner of
 * the canvas that names the group.
 */

import type { RefObject } from 'react';
import { useEffect, useState } from 'react';

import type { SymmetryReport } from '../core/symmetryScene.ts';

import type { Molecule3DViewer } from './viewer.ts';

/**
 * Follow the report of the symmetry elements for as long as the viewer lives.
 * The watch starts with the viewer rather than with the elements, so the
 * report taken away with them is never shown again when they come back.
 * @param container - The element the viewer draws in; a new one is a new viewer.
 * @param viewerRef - The viewer, `null` while there is none.
 * @param watching - Whether the viewer offers the elements at all.
 * @returns The report, or `null` while no elements are drawn.
 */
export function useSymmetryReport(
  container: HTMLElement | null,
  viewerRef: RefObject<Molecule3DViewer | null>,
  watching: boolean,
): SymmetryReport | null {
  const [report, setReport] = useState<SymmetryReport | null>(null);
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!watching || viewer === null) return;
    return viewer.watchSymmetry(setReport);
  }, [container, viewerRef, watching]);
  return watching ? report : null;
}
