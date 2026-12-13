/**
 * The pen outlines are drawn with, one line or curve after the other.
 */

import type { Contour, Segment } from './contour.ts';
import type { Point } from './types.ts';

/** Draws an outline one piece after the other. */
export class Pen {
  readonly #start: Point;
  readonly #segments: Segment[] = [];
  #at: Point;

  /**
   * Start an outline.
   * @param x - Where it starts.
   * @param y - Where it starts.
   */
  public constructor(x: number, y: number) {
    this.#start = { x, y };
    this.#at = this.#start;
  }

  /**
   * Where the pen is.
   * @returns The current point.
   */
  public get at(): Point {
    return this.#at;
  }

  /**
   * A straight line.
   * @param x - Where it ends.
   * @param y - Where it ends.
   * @returns The pen.
   */
  public line(x: number, y: number): this {
    this.#at = { x, y };
    this.#segments.push({ to: this.#at });
    return this;
  }

  /**
   * A cubic Bézier.
   * @param c1x - First control point.
   * @param c1y - First control point.
   * @param c2x - Second control point.
   * @param c2y - Second control point.
   * @param x - Where it ends.
   * @param y - Where it ends.
   * @returns The pen.
   */
  public curve(
    c1x: number,
    c1y: number,
    c2x: number,
    c2y: number,
    x: number,
    y: number,
  ): this {
    this.#at = { x, y };
    this.#segments.push({
      c1: { x: c1x, y: c1y },
      c2: { x: c2x, y: c2y },
      to: this.#at,
    });
    return this;
  }

  /**
   * A quadratic Bézier, written as the cubic it is.
   * @param cx - The control point.
   * @param cy - The control point.
   * @param x - Where it ends.
   * @param y - Where it ends.
   * @returns The pen.
   */
  public quad(cx: number, cy: number, x: number, y: number): this {
    const from = this.#at;
    return this.curve(
      from.x + ((cx - from.x) * 2) / 3,
      from.y + ((cy - from.y) * 2) / 3,
      x + ((cx - x) * 2) / 3,
      y + ((cy - y) * 2) / 3,
      x,
      y,
    );
  }

  /**
   * An arc of a circle, from one angle to another; the pen first goes to
   * where the arc starts. Angles grow clockwise, as y points down.
   * @param cx - The centre.
   * @param cy - The centre.
   * @param r - The radius.
   * @param from - The starting angle, in radians.
   * @param to - The ending angle; its sign against `from` says which way.
   * @returns The pen.
   */
  public arc(cx: number, cy: number, r: number, from: number, to: number) {
    return this.ellipseArc(cx, cy, r, r, from, to);
  }

  /**
   * An arc of an ellipse whose axes run along x and y, from one angle of its
   * parameter to another; the pen first goes to where the arc starts. Angles
   * grow clockwise, as y points down.
   * @param cx - The centre.
   * @param cy - The centre.
   * @param rx - The radius along x.
   * @param ry - The radius along y.
   * @param from - The starting angle, in radians.
   * @param to - The ending angle; its sign against `from` says which way.
   * @returns The pen.
   */
  public ellipseArc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    from: number,
    to: number,
  ): this {
    const start = { x: cx + rx * Math.cos(from), y: cy + ry * Math.sin(from) };
    if (Math.hypot(start.x - this.#at.x, start.y - this.#at.y) > 1e-9) {
      this.line(start.x, start.y);
    }
    const pieces = Math.max(1, Math.ceil(Math.abs(to - from) / (Math.PI / 2)));
    const step = (to - from) / pieces;
    const tangent = (4 / 3) * Math.tan(step / 4);
    const kx = tangent * rx;
    const ky = tangent * ry;
    for (let index = 0; index < pieces; index++) {
      const a = from + index * step;
      const b = a + step;
      this.curve(
        cx + rx * Math.cos(a) - kx * Math.sin(a),
        cy + ry * Math.sin(a) + ky * Math.cos(a),
        cx + rx * Math.cos(b) + kx * Math.sin(b),
        cy + ry * Math.sin(b) - ky * Math.cos(b),
        cx + rx * Math.cos(b),
        cy + ry * Math.sin(b),
      );
    }
    return this;
  }

  /**
   * Follow another outline, from wherever the pen is to its start.
   * @param contour - The outline to follow.
   * @returns The pen.
   */
  public follow(contour: Contour): this {
    const { start, segments } = contour;
    if (Math.hypot(start.x - this.#at.x, start.y - this.#at.y) > 1e-9) {
      this.line(start.x, start.y);
    }
    for (const segment of segments) {
      this.#segments.push(segment);
      this.#at = segment.to;
    }
    return this;
  }

  /**
   * The outline, joined back to its start.
   * @returns The closed contour.
   */
  public close(): Contour {
    return { start: this.#start, segments: this.#segments, closed: true };
  }

  /**
   * The outline, left open.
   * @returns The open contour.
   */
  public open(): Contour {
    return { start: this.#start, segments: this.#segments, closed: false };
  }
}
