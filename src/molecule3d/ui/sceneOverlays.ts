/**
 * What a molstar canvas draws over its model: the partial bonds, the surface
 * and the symmetry elements. Each hangs off the structure, so another molecule
 * takes it away with it.
 */

import type { MolstarPlugin } from '../../molstar/core/index.ts';
import type { SymmetryReport } from '../core/symmetryScene.ts';

import { renderPartialBonds } from './renderPartialBonds.ts';
import { clearSurface, renderSurface } from './renderSurface.ts';
import {
  clearSymmetry,
  renderSymmetry,
  watchSymmetryReport,
} from './renderSymmetry.ts';
import { SceneWatches } from './sceneWatches.ts';
import type {
  PartialBondStyle,
  SurfaceStyle,
  SymmetryStyle,
} from './viewerTypes.ts';

/**
 * The overlays of a viewer, and what it reports while the reader moves around
 * its scene. Every method resolves to nothing once the canvas is gone.
 */
export class SceneOverlays extends SceneWatches {
  readonly #plugin: MolstarPlugin;

  /**
   * Draw over the scene of one canvas.
   * @param plugin - The canvas.
   */
  constructor(plugin: MolstarPlugin) {
    super(plugin);
    this.#plugin = plugin;
  }

  /**
   * Draw the partial bonds of the current molecule, dashed: pairs a little too
   * far apart to be bonded. Another molecule takes them away with it.
   * @param style - See {@link PartialBondStyle}.
   * @returns Nothing; resolves once they are on screen.
   */
  showPartialBonds(style?: PartialBondStyle): Promise<void> {
    return this.#plugin.run((plugin) => renderPartialBonds(plugin, style));
  }

  /**
   * Add or restyle the molecular surface over the current molecule.
   * @param style - See {@link SurfaceStyle}.
   * @returns Nothing; resolves once the surface is on screen.
   */
  showSurface(style?: SurfaceStyle): Promise<void> {
    return this.#plugin.run((plugin) => renderSurface(plugin, style));
  }

  /**
   * Remove the molecular surface, leaving the model in place.
   * @returns Nothing; resolves once the surface is gone.
   */
  hideSurface(): Promise<void> {
    return this.#plugin.run((plugin) => clearSurface(plugin));
  }

  /**
   * Draw the elements of the point group of the current molecule, or restyle
   * them. Another molecule, or another frame, is searched again.
   * @param style - See {@link SymmetryStyle}.
   * @returns Nothing; resolves once they are on screen.
   */
  showSymmetry(style?: SymmetryStyle): Promise<void> {
    return this.#plugin.run((plugin) => renderSymmetry(plugin, style));
  }

  /**
   * Take the symmetry elements away, leaving the model in place.
   * @returns Nothing; resolves once they are gone.
   */
  hideSymmetry(): Promise<void> {
    return this.#plugin.run((plugin) => clearSymmetry(plugin));
  }

  /**
   * Follow what the symmetry elements were drawn from: the group found, at
   * what tolerance, and whether it closes.
   * @param listener - Called each time they are drawn or redrawn, and with
   * `null` once they are taken away.
   * @returns A function that stops calling the listener; safe to call before
   * the canvas exists.
   */
  watchSymmetry(listener: (report: SymmetryReport | null) => void): () => void {
    return this.#plugin.subscribe((plugin) =>
      watchSymmetryReport(plugin, listener),
    );
  }
}
