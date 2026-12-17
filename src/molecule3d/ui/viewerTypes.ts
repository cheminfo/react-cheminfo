/**
 * The option objects the molstar viewer takes. Plain data, so the renderers
 * and the React canvas can share them without importing each other.
 */

import type { Measurement } from '../core/measurement.ts';
import type { RepresentationId } from '../core/settings.ts';

/** Settings fixed for the life of a viewer. */
export interface Molecule3DViewerOptions {
  /**
   * Scene background, as `#rrggbb`. A WebGL clear colour: the renderer cannot
   * read a CSS custom property.
   * @default '#ffffff'
   */
  background?: string;
  /**
   * Called with each measurement once its atoms have been clicked.
   * @default undefined
   */
  onMeasure?: (measurement: Measurement) => void;
  /**
   * Called with how many frames the file on screen holds, each time a file is
   * drawn, and with 0 once the scene is emptied.
   * @default undefined
   */
  onFrameCountChange?: (frameCount: number) => void;
}

/** How to draw the partial bonds, sized after the model they are drawn over. */
export interface PartialBondStyle {
  /**
   * The representation of the model.
   * @default 'ball-and-stick'
   */
  representation?: RepresentationId;
  /**
   * The model's radius multiplier.
   * @default 1
   */
  sizeFactor?: number;
  /**
   * The model's bond multiplier, which ball and stick sizes its bonds by.
   * @default 1
   */
  bondSizeFactor?: number;
  /**
   * Whether each is labelled with its length.
   * @default true
   */
  lengths?: boolean;
}

/** Which symmetry elements are drawn over the model, and how they are found. */
export interface SymmetryStyle {
  /**
   * Whether the proper rotation axes are drawn.
   * @default true
   */
  axes?: boolean;
  /**
   * Whether the mirror planes are drawn.
   * @default true
   */
  mirrors?: boolean;
  /**
   * Whether the inversion centre is drawn.
   * @default true
   */
  inversion?: boolean;
  /**
   * Whether the improper axes are drawn.
   * @default false
   */
  improper?: boolean;
  /**
   * Whether each element is written with its name.
   * @default true
   */
  labels?: boolean;
  /**
   * How far an atom may land from the atom it maps onto, 2 Å from the
   * centre, ångström.
   * @default 0.1
   */
  tolerance?: number;
}

export {
  type MoleculeStyle,
  type SurfaceStyle,
} from '../../molstar/core/representation.ts';
