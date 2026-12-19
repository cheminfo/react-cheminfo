import type { ImageSize } from '../../download/core/croppedMarkup.ts';
import { rasterSvgMarkup } from '../../download/core/croppedMarkup.ts';
import { dataUrlBytes } from '../../download/core/dataUrl.ts';
import { downloadBlob } from '../../download/core/downloadBlob.ts';
import type { FigureFormat } from '../../download/core/downloadFigure.ts';
import { figureDpi } from '../../download/core/figureDpi.ts';
import { figureFileName } from '../../download/core/figureFileName.ts';
import { FIGURE_PNG_TYPE } from '../../download/core/figurePng.ts';
import { figurePixels } from '../../download/core/figureScale.ts';
import { FIGURE_SVG_TYPE } from '../../download/core/figureSvg.ts';
import { withPageFigureSource } from '../../download/core/pageFigureSource.ts';
import { withPngDpi } from '../../download/core/pngDpi.ts';
import { sanitizeFileName } from '../../download/core/sanitizeFileName.ts';
import { encodeAnimatedPng } from '../core/animatedPng.ts';
import type { RenderedFigure } from '../core/figureFrame.ts';
import { FIGURE_LONGEST_SIDE } from '../core/figureFrame.ts';

/** What an export asks of a viewer: a picture of its scene. */
export interface SceneCapture {
  /** Render the scene at that pixel size, as a `data:` URI. */
  captureImage: (size: ImageSize) => Promise<string | undefined>;
  /**
   * Render the part of the scene holding the molecule, from a frame asked at
   * that pixel size, brought to `longest` on its longer side as far as its
   * whole frame may be enlarged, encoded as `FIGURE_IMAGE_TYPE`.
   */
  captureFigure: (
    size: ImageSize,
    longest: number,
  ) => Promise<RenderedFigure | undefined>;
  /**
   * The frames of the scene, each rendered at that pixel size, for an animated
   * PNG.
   * @default undefined — the viewer has a single frame to give
   */
  frames?: {
    capture: (size: ImageSize) => Promise<ImageData[] | undefined>;
  };
}

/** What {@link exportMoleculeImage} writes. */
export interface MoleculeImageRequest {
  format: FigureFormat;
  /** Multiple of the canvas on screen the picture is rendered at. */
  scale: number;
  /** Size of the canvas on screen, CSS pixels. */
  size: ImageSize;
  /** File name without its extension. */
  fileName: string;
  /**
   * Every frame of the scene as one animated PNG, played at this many frames a
   * second, rather than the frame on screen. Ignored for an SVG.
   * @default undefined — the frame on screen
   */
  framesPerSecond?: number;
}

/**
 * Render the scene as a PNG, for the clipboard.
 * @param viewer - The viewer holding the scene.
 * @param scale - Multiple of the canvas on screen it is rendered at.
 * @param size - Size of the canvas on screen, CSS pixels.
 * @returns The PNG.
 * @throws {Error} When the viewer has nothing to render.
 */
export async function captureMoleculePng(
  viewer: SceneCapture,
  scale: number,
  size: ImageSize,
): Promise<Blob> {
  const dataUri = await viewer.captureImage(figurePixels(size, scale));
  if (dataUri === undefined) {
    throw new Error('There is no picture to copy yet.');
  }
  return new Blob([stampedPng(dataUri, scale)], { type: FIGURE_PNG_TYPE });
}

/**
 * Render the scene as a figure: an SVG holding, as a JPEG, the part of the
 * scene with the molecule, brought to `FIGURE_LONGEST_SIDE` pixels on its
 * longer side as far as its whole frame may be enlarged: to
 * `FIGURE_FRAME_LIMIT` pixels, or to what the GPU renders when that is less.
 * A frame asked at that size or larger is never enlarged, nor one painted in
 * software. It is what a page hands on and what a site saves, so it prints
 * sharp from a small viewer and stays light from a large one.
 * @param viewer - The viewer holding the scene.
 * @param scale - Multiple of the canvas on screen the frame is asked at,
 * before the figure is brought to `FIGURE_LONGEST_SIDE`.
 * @param size - Size of the canvas on screen, CSS pixels.
 * @returns The SVG markup.
 * @throws {Error} When the viewer has nothing to render.
 */
export async function captureMoleculeSvg(
  viewer: SceneCapture,
  scale: number,
  size: ImageSize,
): Promise<string> {
  const figure = await viewer.captureFigure(
    figurePixels(size, scale),
    FIGURE_LONGEST_SIDE,
  );
  if (figure === undefined) {
    throw new Error('There is no picture to copy yet.');
  }
  return rasterSvgMarkup(figure.dataUri, figure);
}

/**
 * Render the scene and hand it to the browser as a file.
 * @param viewer - The viewer holding the scene.
 * @param request - See {@link MoleculeImageRequest}.
 * @returns Nothing; resolves once the download has been started.
 */
export async function exportMoleculeImage(
  viewer: SceneCapture,
  request: MoleculeImageRequest,
): Promise<void> {
  const file = await moleculeImageFile(viewer, request);
  if (file !== undefined) downloadBlob(file, file.name);
}

/**
 * Render the scene as the file {@link exportMoleculeImage} saves, for a
 * caller that hands it elsewhere, such as the share sheet.
 * @param viewer - The viewer holding the scene.
 * @param request - See {@link MoleculeImageRequest}.
 * @returns The file, or `undefined` when the viewer has nothing to render.
 */
export async function moleculeImageFile(
  viewer: SceneCapture,
  request: MoleculeImageRequest,
): Promise<File | undefined> {
  const { format, scale, size, fileName, framesPerSecond } = request;
  const pixels = figurePixels(size, scale);
  const base = sanitizeFileName(fileName, 'molecule');
  if (format === 'png' && framesPerSecond !== undefined) {
    if (viewer.frames === undefined) {
      throw new Error('This viewer has no frames to animate.');
    }
    const frames = await viewer.frames.capture(pixels);
    if (frames === undefined) return undefined;
    const bytes = await encodeAnimatedPng(frames, framesPerSecond);
    return new File([bytes], `${base}.png`, { type: FIGURE_PNG_TYPE });
  }
  const dataUri = await viewer.captureImage(pixels);
  if (dataUri === undefined) return undefined;
  if (format === 'png') {
    return new File([stampedPng(dataUri, scale)], `${base}.png`, {
      type: FIGURE_PNG_TYPE,
    });
  }
  // As every figure the page saves: it says which page drew it, and carries
  // what that page computed, so it opens again as it was.
  const markup = await withPageFigureSource(rasterSvgMarkup(dataUri, pixels));
  return new File([markup], figureFileName(base, markup), {
    type: FIGURE_SVG_TYPE,
  });
}

/**
 * The PNG a capture holds, stating its resolution, so a document places it at
 * its size on screen.
 * @param dataUri - The capture, as a PNG data URI.
 * @param scale - Multiple of the canvas on screen it was rendered at.
 * @returns The PNG bytes.
 */
function stampedPng(dataUri: string, scale: number): Uint8Array<ArrayBuffer> {
  return withPngDpi(dataUrlBytes(dataUri), figureDpi(scale));
}
