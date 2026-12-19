/**
 * How large a rendered molecule is handed on as a figure — to a page that
 * frames the viewer, or into the file a site saves — and how it is encoded.
 *
 * The viewer fills its pane, so most of what it renders is background. A
 * figure keeps only the part holding the molecule, and brings it to the size
 * print needs: 1920 pixels is 300 dpi across the 16 cm of a page's text, and
 * several times that at the few centimetres a drawing gives it. A part larger
 * than that is rendered smaller, so the figure stays light. A smaller one — a
 * molecule in a card, a narrow pane, a framed page — is rendered larger than
 * on screen, until the whole frame reaches `FIGURE_FRAME_LIMIT` pixels or what
 * the GPU renders: a molecule filling little of its frame stops short of print
 * size, and a frame asked at that limit or past it is never enlarged.
 */

import type { ImageSize } from '../../download/core/croppedMarkup.ts';
import { clamp } from '../../format/core/clamp.ts';

/** The longest side a figure's image is brought to, in pixels. */
export const FIGURE_LONGEST_SIDE = 1920;

/**
 * The longest side a figure's whole frame may be enlarged to, in pixels. The
 * frame is rendered whole, background included, so this is what a small
 * viewer may cost the GPU; a frame asked at this size or larger is never
 * enlarged.
 */
export const FIGURE_FRAME_LIMIT = 4096;

/**
 * How a figure's image is encoded. A rendered molecule is smooth shading on
 * an opaque background, which JPEG keeps at a sixth of PNG's weight with no
 * difference to see.
 */
export const FIGURE_IMAGE_TYPE = 'image/jpeg';

/** The JPEG quality of a figure's image. */
export const FIGURE_IMAGE_QUALITY = 0.9;

/** A figure's image, rendered and encoded. */
export interface RenderedFigure {
  /** The image, as a `data:` URI. */
  dataUri: string;
  /** Its width, in pixels. */
  width: number;
  /** Its height, in pixels. */
  height: number;
}

/** Part of a frame, each side a fraction of the frame's, from its top left. */
export interface RelativeCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A part of a frame, in pixels, from its top left. */
export interface PixelBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The frame a figure is rendered in, and the part of it the figure keeps. */
export interface FigureFrame {
  /** The width of the whole frame, in pixels. */
  width: number;
  /** The height of the whole frame, in pixels. */
  height: number;
  /** The part kept. */
  viewport: PixelBox;
}

/**
 * The frame to render a figure in, so that the part of it holding the molecule
 * comes out `longest` pixels on its longer side, as far as `limit` allows. The
 * frame keeps the viewer's shape, so the molecule is drawn exactly as it stands
 * on screen. A part larger than `longest` is made smaller; a smaller one is
 * made larger, until the whole frame reaches `limit` on its longer side. A
 * frame asked at `limit` or beyond is never enlarged, and `limit` never makes a
 * frame smaller.
 * @param size - The frame asked for, in pixels.
 * @param crop - The part holding the molecule, as fractions of the frame. A
 * crop with no area keeps the whole frame.
 * @param longest - The longest side the kept part is brought to, in pixels.
 * @param limit - The longest side the whole frame may be enlarged to, in
 * pixels.
 * @returns The frame and the part of it kept.
 * @default limit FIGURE_FRAME_LIMIT
 */
export function figureFrame(
  size: ImageSize,
  crop: RelativeCrop,
  longest: number,
  limit = FIGURE_FRAME_LIMIT,
): FigureFrame {
  const part = hasArea(crop) ? crop : { x: 0, y: 0, width: 1, height: 1 };
  const kept = Math.max(part.width * size.width, part.height * size.height);
  const room = Math.max(1, limit / Math.max(size.width, size.height));
  // A frame of no pixels is left as asked, rather than scaled by 1 / 0.
  const factor = kept > 0 ? Math.min(longest / kept, room) : 1;
  const width = Math.max(1, Math.round(size.width * factor));
  const height = Math.max(1, Math.round(size.height * factor));
  const x = clamp(Math.floor(part.x * width), 0, width - 1);
  const y = clamp(Math.floor(part.y * height), 0, height - 1);
  return {
    width,
    height,
    viewport: {
      x,
      y,
      width: clamp(Math.round(part.width * width), 1, width - x),
      height: clamp(Math.round(part.height * height), 1, height - y),
    },
  };
}

function hasArea(crop: RelativeCrop): boolean {
  return (
    Number.isFinite(crop.x) &&
    Number.isFinite(crop.y) &&
    crop.width > 0 &&
    crop.height > 0
  );
}
