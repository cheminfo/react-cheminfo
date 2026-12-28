import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';

import type { FigureSvg } from '../core/figureSvg.ts';
import { figureSvg } from '../core/figureSvg.ts';

/** What {@link drawOffScreen} draws the figure on. */
export interface DrawOffScreenOptions {
  /**
   * The colour the figure is painted on, when the ground of the page it is
   * drawn from is not the one it is read on.
   * @default undefined — the box takes the ground of the page
   */
  ground?: string;
}

/**
 * Draw a figure the page does not show — a document saved in this browser,
 * moved to this computer while another is on the page — in a box out of sight,
 * then read it as the page's own figure is read: cropped to the group it marks
 * as what it is of, on the page's ground and in its type. The box and its
 * React root are gone when it returns.
 * @param figure - What draws it: an `<svg>` that sizes itself.
 * @param options - See {@link DrawOffScreenOptions}.
 * @returns The figure, as the SVG that leaves the page.
 * @throws {Error} When it draws nothing to save.
 */
export function drawOffScreen(
  figure: ReactElement,
  options: DrawOffScreenOptions = {},
): FigureSvg {
  const box = document.createElement('div');
  box.style.position = 'fixed';
  box.style.left = '-100000px';
  box.style.top = '0';
  if (options.ground !== undefined) box.style.background = options.ground;
  box.setAttribute('aria-hidden', 'true');
  document.body.append(box);
  const root = createRoot(box);
  try {
    flushSync(() => {
      root.render(figure);
    });
    return figureSvg(box);
  } finally {
    root.unmount();
    box.remove();
  }
}
