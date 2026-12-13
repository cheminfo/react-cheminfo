/**
 * The pictures of the shape menu: each entry drawn the way the tool icons
 * are, on a 16-unit square, in the colour of the text around it. A shape of
 * the catalogue is its own outline at its defaults, fitted into the square the
 * tool icons leave inside their margin, so the two kinds sit side by side.
 */

import type { ReactElement } from 'react';

import type { Contour } from '../core/contour.ts';
import { contourBounds } from '../core/contour.ts';
import { mapContour } from '../core/outlines.ts';
import type { ShapeId, ShapePickerId } from '../core/shapeCatalog.ts';
import { SHAPES, isShapeId } from '../core/shapeCatalog.ts';
import { shapeOutline } from '../core/shapeGeometry.ts';
import type { Point } from '../core/types.ts';
import { pathData } from '../render/markup.ts';

import { EditorToolIcon, ToolGlyphFrame } from './EditorToolIcon.tsx';

/** The side of the square an outline is fitted into, in the frame's units. */
const GLYPH_SPAN = 12;

/** The centre of the frame, in its units. */
const GLYPH_CENTRE = 8;

/** Each shape's path data, built on the first glyph drawn of it. */
const GLYPH_PATHS = new Map<ShapeId, string>();

/** Props of {@link ShapeGlyph}. */
export interface ShapeGlyphProps {
  /** The entry of the shape menu. */
  id: ShapePickerId;
  /**
   * Its width and height, in pixels.
   * @default 16
   */
  size?: number;
  /**
   * The class of the `<svg>`.
   * @default 'tool-icon'
   */
  className?: string;
}

/**
 * The picture of an entry of the shape menu: a drawing tool's own icon, or a
 * shape of the catalogue drawn at its defaults.
 * @param props - See {@link ShapeGlyphProps}.
 * @returns The icon.
 */
export function ShapeGlyph(props: ShapeGlyphProps): ReactElement {
  const { id, size, className } = props;
  if (!isShapeId(id)) {
    return <EditorToolIcon tool={id} size={size} className={className} />;
  }
  return (
    <ToolGlyphFrame size={size} className={className}>
      <ShapeStrokes id={id} />
    </ToolGlyphFrame>
  );
}

/** Props of {@link ShapeStrokes}. */
export interface ShapeStrokesProps {
  /** The shape. */
  id: ShapeId;
}

/**
 * The strokes of a shape of the catalogue on a 16-unit square, for an icon set
 * that draws its own frame around them, such as `ToolGlyphFrame`.
 * @param props - See {@link ShapeStrokesProps}.
 * @returns One path: the outline, then its holes.
 */
export function ShapeStrokes(props: ShapeStrokesProps): ReactElement {
  return <path d={glyphPath(props.id)} />;
}

function glyphPath(id: ShapeId): string {
  const kept = GLYPH_PATHS.get(id);
  if (kept !== undefined) return kept;
  const { contours, holes = [] } = shapeOutline(id, SHAPES[id].size);
  const bounds = contourBounds(contours);
  if (!bounds) return '';
  const scale = GLYPH_SPAN / Math.max(bounds.width, bounds.height);
  const middle = {
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
  };
  const toFrame = (point: Point): Point => ({
    x: GLYPH_CENTRE + (point.x - middle.x) * scale,
    y: GLYPH_CENTRE + (point.y - middle.y) * scale,
  });
  const parts: string[] = [];
  appendPaths(parts, contours, toFrame);
  appendPaths(parts, holes, toFrame);
  const data = parts.join(' ');
  GLYPH_PATHS.set(id, data);
  return data;
}

function appendPaths(
  parts: string[],
  contours: readonly Contour[],
  toFrame: (point: Point) => Point,
): void {
  for (const contour of contours) {
    parts.push(pathData(mapContour(contour, toFrame)));
  }
}
