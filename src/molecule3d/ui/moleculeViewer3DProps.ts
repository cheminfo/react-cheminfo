import type { ReactNode } from 'react';

import type { ViewerCapability } from '../../orbital/ui/capability.ts';
import type { Molecule3DCamera } from '../core/camera.ts';
import type { Molecule3DFile } from '../core/file.ts';
import type { Molecule3DHighlight } from '../core/highlight.ts';
import type { AtomReference, Measurement } from '../core/measurement.ts';
import type { Molecule3DSettings } from '../core/settings.ts';
import type { Molecule3DTools } from '../core/tools.ts';

/** The scene on screen, rendered as a picture on request. */
export interface Molecule3DCapture {
  /**
   * Render the scene as a figure: an SVG document holding, as a JPEG, the part
   * of the scene with the molecule, brought to `FIGURE_LONGEST_SIDE` pixels on
   * its longer side as far as its whole frame may be enlarged: to
   * `FIGURE_FRAME_LIMIT` pixels, or to what the GPU renders when that is
   * less. A frame asked at that size or larger is never enlarged, nor one
   * painted in software. A molecule drawn by WebGL has no vector form.
   * @param scale - Multiple of the canvas on screen the frame is asked at,
   * before the figure is brought to `FIGURE_LONGEST_SIDE`.
   * @returns The SVG markup.
   */
  svg: (scale: number) => Promise<string>;
  /**
   * Render the scene as a PNG.
   * @param scale - Multiple of the canvas on screen it is rendered at.
   * @returns The PNG.
   */
  png: (scale: number) => Promise<Blob>;
}

/**
 * Props of `MoleculeViewer3D`.
 *
 * Settings, spin and measurements are each either owned by the site — pass
 * the value and its `on…Change` — or left to the component, which then starts
 * from the `default…` value.
 */
export interface MoleculeViewer3DProps {
  /** The molecule to draw, with 3D coordinates, or `null` for none. */
  molfile: Molecule3DFile | null;
  /**
   * How the camera meets a new molecule. `keep` glides to it along the current
   * direction, which suits conformers of one molecule; `front` jumps to it
   * looking down -z with y up, so unrelated molecules, each laid out in its
   * file the way it reads best, never swing in from the previous view.
   * @default 'keep'
   */
  frameNewMolecule?: 'keep' | 'front';
  /**
   * Which buttons the toolbar over the canvas shows; tools not named stay on.
   * @default every tool
   */
  tools?: Partial<Molecule3DTools>;
  /**
   * How the model is drawn, when the site owns it.
   * @default undefined
   */
  settings?: Molecule3DSettings;
  /**
   * Starting settings when the component owns them, and what the options'
   * reset button returns to either way.
   * @default DEFAULT_MOLECULE_3D_SETTINGS
   */
  defaultSettings?: Partial<Molecule3DSettings>;
  /**
   * Called with the new settings after any change from the toolbar.
   * @default undefined
   */
  onSettingsChange?: (settings: Molecule3DSettings) => void;
  /**
   * Whether the model turns on its own, when the site owns it.
   * @default undefined
   */
  spinning?: boolean;
  /**
   * Starting spin when the component owns it.
   * @default false
   */
  defaultSpinning?: boolean;
  /**
   * Called when the spin toggle is pressed.
   * @default undefined
   */
  onSpinningChange?: (spinning: boolean) => void;
  /**
   * Turn rate, in molstar's own spin unit.
   * @default 1 / 3
   */
  spinSpeed?: number;
  /**
   * Whether the frames of a file holding several are played in a loop. A file
   * of one model stays still whatever this says.
   * @default false
   */
  playing?: boolean;
  /**
   * How many frames are shown per second while playing, and in an animated
   * PNG; molstar plays between 5 and 60.
   * @default 25
   */
  framesPerSecond?: number;
  /**
   * The measurements drawn over the model, when the site owns them. They name
   * atoms by position, so they carry over to another conformer of the same
   * molecule; a site showing an unrelated molecule should clear them. Changing
   * them redraws the measurements and nothing else: the model, its highlights
   * and the camera are left as they are.
   * @default undefined
   */
  measurements?: readonly Measurement[];
  /**
   * Called with the whole list after a measurement is added, removed — the
   * reader points at one and presses Backspace or Delete — or cleared.
   * @default undefined
   */
  onMeasurementsChange?: (measurements: readonly Measurement[]) => void;
  /**
   * The parts of the model to emphasise in the site's accent colour, each a
   * bonded path of atoms named as measurements name them: two atoms are that
   * bond, three the two bonds of an angle, four the three bonds of a dihedral,
   * and one atom is that atom alone. Only the bonds between consecutive atoms
   * of one path are emphasised, never another bond between two highlighted
   * atoms, and an atom the structure lacks is skipped. Changing them repaints
   * the model and nothing else: the camera, the measurements and the hover are
   * left as they are.
   * @default [] — nothing is emphasised
   */
  highlights?: readonly Molecule3DHighlight[];
  /**
   * Called with the atom the pointer comes to rest on, addressed as
   * `highlights` address atoms, and with `null` once it leaves the atoms — so
   * a table read beside the model can light the row of that atom.
   * @default undefined
   */
  onAtomHover?: (atom: AtomReference | null) => void;
  /**
   * Where the camera stands when the first molecule is framed — what a shared
   * link carries. The camera belongs to whoever is dragging it afterwards, so
   * this is read once and a later change is ignored; the viewer reports every
   * move through `onCameraChange` instead.
   * @default null — the molecule is framed as `frameNewMolecule` says
   */
  initialCamera?: Molecule3DCamera | null;
  /**
   * Called once the camera has come to rest, with where it stands. Not called
   * while the model is spinning: a spinning camera has no orientation to keep.
   * @default undefined
   */
  onCameraChange?: (camera: Molecule3DCamera) => void;
  /**
   * How long the camera must be still before `onCameraChange` is called,
   * milliseconds, so one drag is one report rather than one per frame.
   * @default 400
   */
  cameraSettleDelay?: number;
  /**
   * Name of an exported image, without its extension.
   * @default 'molecule'
   */
  fileName?: string;
  /**
   * Handed the means to render the scene on screen once the viewer exists, and
   * `null` when it goes — for a page that hands the picture on, to a host
   * framing it. Keep it stable: a new function is handed the means again.
   * @default undefined
   */
  onCapture?: (capture: Molecule3DCapture | null) => void;
  /**
   * Scene background, as `#rrggbb`.
   * @default '#ffffff'
   */
  background?: string;
  /**
   * Smallest height of the canvas, pixels.
   * @default 320
   */
  minHeight?: number;
  /**
   * What to show while molstar is downloading.
   * @default 'Loading the 3D viewer…'
   */
  fallback?: ReactNode;
  /**
   * What to show when the machine cannot render at all.
   * @default undefined — `capability.message` is written
   */
  renderUnsupported?: (capability: ViewerCapability) => ReactNode;
}
