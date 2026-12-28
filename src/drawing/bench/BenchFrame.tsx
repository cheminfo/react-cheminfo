/**
 * The bench as it is drawn: a canvas with no edge, the grid of sheets the
 * paper divides it into, the figure over it, and the marks and the piece a
 * click would put down over all of it, outside the figure. The wheel zooms
 * about the pointer and a drag with the right or the middle button pans, as on
 * every canvas of the family. What the figure holds is the site's: it is
 * handed in as children, inside the group a saved figure is cropped to
 * (`data-export-content`) when the site marks one. The classes are the site's
 * to style: `bench-frame`, `bench-figure__sheets`, `bench-figure__svg`,
 * `bench-figure__marks` and `bench-figure__preview`.
 */

import type { PointerEvent, ReactElement, ReactNode, Ref } from 'react';
import { useRef } from 'react';

import type { ElementSize } from '../../hooks/ui/useResizeObserver.ts';
import { useResizeObserver } from '../../hooks/ui/useResizeObserver.ts';
import type { Camera } from '../core/camera.ts';
import { visibleBox } from '../core/camera.ts';
import type { Box } from '../core/types.ts';
import { PageGrid } from '../ui/PageGrid.tsx';
import { useCanvasNavigation } from '../ui/useCanvasNavigation.ts';

/** What the view shows of the canvas, as the site draws around the figure. */
export interface BenchFrameView {
  /** The part of the canvas the view shows, in points. */
  box: Box;
  /** The same box as the `viewBox` of an SVG laid over the figure. */
  viewBox: string;
  /** Points per screen pixel. */
  pixel: number;
}

/** Props of {@link BenchFrame}. */
export interface BenchFrameProps {
  /** Where the view looks; null until the view is measured. */
  camera: Camera | null;
  /** What the view frames until it is measured, in points. */
  fit: Box;
  /** The sheets that print, when their grid is drawn. */
  sheets: readonly Box[] | null;
  /** The size of the view, in pixels. */
  size: ElementSize;
  /** Called with the size of the view, as it changes. */
  onSize: (size: ElementSize) => void;
  /** Where the view moves to, as the wheel or a drag moves it. */
  onCamera: (camera: Camera) => void;
  /**
   * The drawing, so a drag reads the pointer in its points: a ref object or a
   * callback ref.
   */
  svgRef: Ref<SVGSVGElement>;
  /** What the drawing is called to a screen reader. */
  label: string;
  /** The bench itself pressed, or anything the tool in hand takes. */
  onPressPage: (event: PointerEvent<SVGSVGElement>) => void;
  /**
   * A press heard before any piece hears it: the handles of the selection's
   * frame take it.
   * @default undefined — nothing
   */
  onPressCapture?: (event: PointerEvent<SVGSVGElement>) => void;
  /**
   * The pointer moving over the bench, with no button held.
   * @default undefined — nothing
   */
  onHover?: (event: PointerEvent<SVGSVGElement>) => void;
  /**
   * What the drawing is to assistive technology: a picture, or a group whose
   * pieces are each reached.
   * @default 'img'
   */
  role?: 'img' | 'group';
  /**
   * The drawing's place in the tab order; a group of pieces the keyboard
   * reaches takes 0.
   * @default undefined — not reached by Tab
   */
  tabIndex?: number;
  /**
   * What is drawn over the bench and kept out of the figure: the marks of the
   * selection, its frame and handles, the box or the loop being dragged out.
   * @default undefined — nothing
   */
  marks?: ReactNode;
  /**
   * What is drawn over the bench and kept out of the figure: the piece a click
   * would put down.
   * @default undefined — nothing
   */
  preview?: ReactNode;
  /**
   * What is drawn between the sheets and the figure, given the part of the
   * canvas in view: the grid a wire tool snaps to.
   * @default undefined — nothing
   */
  under?: (view: BenchFrameView) => ReactNode;
  /**
   * What is drawn last in the frame, over the preview, given the part of the
   * canvas in view: the rings of what is wrong with how the bench is built.
   * @default undefined — nothing
   */
  over?: (view: BenchFrameView) => ReactNode;
  /**
   * More classes of the frame, as the tool in hand sets them.
   * @default undefined — none
   */
  className?: string;
  /** The figure: what the bench holds, drawn in the canvas's points. */
  children: ReactNode;
}

/**
 * The bench's canvas, with its sheets, its figure and what is drawn over it.
 * @param props - See {@link BenchFrameProps}.
 * @returns The canvas.
 */
export function BenchFrame(props: BenchFrameProps): ReactElement {
  const { camera, fit, sheets, size, onSize, onCamera, svgRef, children } =
    props;
  const { label, role = 'img', tabIndex, className } = props;
  const { onPressPage, onPressCapture, onHover } = props;
  const { marks, preview, under, over } = props;
  const frame = useRef<HTMLDivElement>(null);
  useResizeObserver(frame, onSize);
  const box =
    camera === null ? fit : visibleBox(camera, size.width, size.height);
  const view: BenchFrameView = {
    box,
    viewBox: `${box.x} ${box.y} ${box.width} ${box.height}`,
    pixel: camera === null ? 1 : 1 / camera.zoom,
  };
  const { panning } = useCanvasNavigation(frame, { camera, onCamera });
  const classes = ['bench-frame'];
  if (panning) classes.push('is-panning');
  if (className) classes.push(className);

  return (
    <div ref={frame} className={classes.join(' ')}>
      {sheets ? (
        // Under the bench and outside it, so a copied or saved figure never
        // carries the lines of the paper.
        <svg
          className="bench-figure__sheets"
          data-figure="chrome"
          aria-hidden="true"
          viewBox={view.viewBox}
        >
          <PageGrid sheets={sheets} visible={box} pixel={view.pixel} />
        </svg>
      ) : null}
      {under?.(view)}
      <svg
        ref={svgRef}
        className="bench-figure__svg"
        viewBox={view.viewBox}
        role={role}
        aria-label={label}
        tabIndex={tabIndex}
        onPointerDown={onPressPage}
        onPointerDownCapture={onPressCapture}
        onPointerMove={onHover}
      >
        {children}
      </svg>
      {marks ? (
        // Over the bench and outside it, so a copied or saved figure never
        // carries them; the handles are found by where they are drawn.
        <svg
          className="bench-figure__marks no-print"
          data-figure="chrome"
          aria-hidden="true"
          viewBox={view.viewBox}
        >
          {marks}
        </svg>
      ) : null}
      {preview ? (
        // Over the bench and outside it, so a copied or saved figure never
        // carries it.
        <svg
          className="bench-figure__preview"
          data-figure="chrome"
          aria-hidden="true"
          viewBox={view.viewBox}
        >
          {preview}
        </svg>
      ) : null}
      {over?.(view)}
    </div>
  );
}
