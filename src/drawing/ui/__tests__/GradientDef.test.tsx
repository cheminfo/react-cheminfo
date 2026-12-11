/**
 * One gradient drawn live, under the id the fill of its shape names.
 */

import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { LinearPaint, RadialPaint } from '../../render/gradients.ts';
import { gradientFill } from '../../render/gradients.ts';
import { GradientDef } from '../GradientDefs.tsx';

test('a linear gradient runs between its two points, under the id its fill names', () => {
  const paint: LinearPaint = {
    kind: 'linear',
    from: { x: 0, y: 5 },
    to: { x: 20, y: 5 },
    stops: [
      { offset: 0, color: '#56b4e9' },
      { offset: 1, color: '#000000' },
    ],
  };

  expect(renderToStaticMarkup(<GradientDef paint={paint} />)).toBe(
    '<linearGradient id="cd-linear_0_5_20_5_056b4e9_1000000" gradientUnits="userSpaceOnUse" x1="0" y1="5" x2="20" y2="5"><stop offset="0" stop-color="#56b4e9"></stop><stop offset="1" stop-color="#000000"></stop></linearGradient>',
  );
  expect(gradientFill(paint)).toBe('url(#cd-linear_0_5_20_5_056b4e9_1000000)');
});

test('a radial gradient is the unit circle carried onto its turned ellipse', () => {
  const paint: RadialPaint = {
    kind: 'radial',
    centre: { x: 10, y: 10 },
    radii: { x: 4, y: 2 },
    rotation: 30,
    stops: [
      { offset: 0, color: '#ffffff' },
      { offset: 1, color: '#0072b2' },
    ],
  };

  expect(renderToStaticMarkup(<GradientDef paint={paint} />)).toBe(
    '<radialGradient id="cd-radial_10_10_4_2_30_0ffffff_10072b2" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(10 10) rotate(30) scale(4 2)"><stop offset="0" stop-color="#ffffff"></stop><stop offset="1" stop-color="#0072b2"></stop></radialGradient>',
  );
});
