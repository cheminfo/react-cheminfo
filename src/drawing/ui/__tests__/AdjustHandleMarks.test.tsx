/**
 * The diamonds a box graphic's values are dragged by, and the squares and
 * ring that stretch and turn its box.
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { adjustHandles } from '../../core/adjustHandles.ts';
import type { DrawBoxGraphic } from '../../core/graphics.ts';
import { pictureHandles } from '../../core/pictureHandles.ts';
import { pictureToDrawing } from '../../core/pictures.ts';
import { AdjustHandleMarks } from '../AdjustHandleMarks.tsx';
import { BoxHandleMarks } from '../BoxHandleMarks.tsx';
import { HandleMark } from '../DashedOutline.tsx';

const ROUNDED: DrawBoxGraphic = {
  type: 'graphic',
  id: 'r1',
  kind: 'rectangle',
  x: 0,
  y: 0,
  width: 40,
  height: 20,
  radius: 5,
};

const STAR: DrawBoxGraphic = {
  type: 'graphic',
  id: 's1',
  kind: 'shape',
  shape: 'star',
  x: 10,
  y: 20,
  width: 100,
  height: 60,
  rotation: 30,
};

test("a rounded rectangle's radius is a diamond inside its top edge, larger under the pointer", () => {
  // The radius sits 5 points along the top, drawn half the box's height in:
  // the inset of an edge handle never passes the middle.
  expect(
    renderToStaticMarkup(<AdjustHandleMarks graphic={ROUNDED} pixel={1} />),
  ).toBe(
    '<polygon class="draw-handle draw-handle--adjust" data-adjust="radius" points="5,5.5 9.5,10 5,14.5 0.5,10" stroke-width="1.5"></polygon>',
  );
  expect(
    renderToStaticMarkup(
      <AdjustHandleMarks graphic={ROUNDED} pixel={1} hovered="radius" />,
    ),
  ).toBe(
    '<polygon class="draw-handle draw-handle--adjust" data-adjust="radius" points="5,4.5 10.5,10 5,15.5 -0.5,10" stroke-width="1.5"></polygon>',
  );
});

test('a shape has a diamond on each handle, turned with it, and square corners have none', () => {
  const html = renderToStaticMarkup(
    <AdjustHandleMarks graphic={STAR} pixel={0.5} />,
  );
  const [inner] = adjustHandles(STAR, 0.5);
  const { x, y } = inner?.point ?? { x: Number.NaN, y: Number.NaN };

  expect(adjustHandles(STAR, 0.5)).toHaveLength(1);
  expect(html).toBe(
    `<polygon class="draw-handle draw-handle--adjust" data-adjust="0" points="${x},${y - 2.25} ${x + 2.25},${y} ${x},${y + 2.25} ${x - 2.25},${y}" stroke-width="0.75" transform="rotate(30 ${x} ${y})"></polygon>`,
  );
  expect(
    renderToStaticMarkup(
      <AdjustHandleMarks
        graphic={{ ...ROUNDED, radius: undefined }}
        pixel={1}
      />,
    ),
  ).toBe('');
});

test('a box graphic selected on its own is stretched and turned by the handles of a picture', () => {
  const stem = pictureToDrawing(STAR, { x: 0, y: -30 });

  expect(renderToStaticMarkup(<BoxHandleMarks box={STAR} pixel={1} />)).toBe(
    renderToStaticMarkup(
      <>
        {pictureHandles(STAR, 1).map(({ handle, point }) => (
          <HandleMark
            key={handle}
            handle={handle}
            point={point}
            pixel={1}
            rotation={30}
            stem={stem}
          />
        ))}
      </>,
    ),
  );
  expect(pictureHandles(STAR, 1)).toHaveLength(9);
});
