import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from 'vitest';

const DRAWING = readFileSync(
  join(import.meta.dirname, '../../../../styles/drawing.css'),
  'utf8',
);

// A site shipping the icon font draws the glyph in an icon's place until the
// SVG comes in: taking the glyph away empties the place, and the row holding
// it moves by a pixel when the icon arrives.
test('an icon still loading keeps its place, blank', () => {
  expect(DRAWING).toContain(`span.bp6-icon:empty::before {
  visibility: hidden;
}`);
  expect(DRAWING).not.toMatch(
    /span\.bp6-icon:empty::before \{\s*content: none;/u,
  );
});
