import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { OverlayTogether } from '../OverlayTogether.tsx';

test('controls kept together wrap as one, spaced as the bar spaces its controls', () => {
  expect(
    renderToStaticMarkup(
      <OverlayTogether>
        <b>Showing</b>
        <i>pin</i>
      </OverlayTogether>,
    ),
  ).toBe(
    '<span style="display:inline-flex;flex-wrap:nowrap;align-items:center;gap:8px"><b>Showing</b><i>pin</i></span>',
  );
});
