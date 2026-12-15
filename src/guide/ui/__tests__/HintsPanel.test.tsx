import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import type { HintsPlace } from '../HintsPanel.tsx';
import { HintsPanel } from '../HintsPanel.tsx';
import { shownPlace } from '../shownPlace.ts';

const EMPTY: HintsPlace = {
  id: 'empty',
  title: 'Empty space',
  rows: [{ keys: ['Wheel'], label: 'Zoom' }],
};

const ATOM: HintsPlace = {
  id: 'atom',
  title: 'An atom',
  rows: [{ keys: ['Delete'], label: 'Remove it' }],
};

test('a panel opens on its first place, with no tool and no way to the help', () => {
  const html = renderToStaticMarkup(
    <HintsPanel place={null} initial={EMPTY} />,
  );

  expect(html).toContain('<p class="hint-card__label">Under the pointer</p>');
  expect(html).toContain('<strong>Empty space</strong>');
  expect(html).toContain('<kbd>Wheel</kbd>');
  expect(html).toContain('<dd>Zoom</dd>');
  expect(html.match(/<section class="hint-card/g)).toHaveLength(1);
  expect(html).not.toContain('Every key, tool and command');
});

test('the tool card names the tool, its keys and how it is used', () => {
  const html = renderToStaticMarkup(
    <HintsPanel
      place={ATOM}
      initial={ATOM}
      tool={{
        title: 'Single bond',
        icon: <svg data-glyph="bond" />,
        keys: ['1'],
        hint: 'Click an atom to add a bond.',
        rows: [{ keys: ['Drag'], label: 'Aim it' }],
      }}
      onOpenHelp={() => undefined}
    />,
  );

  expect(html).toContain('<section class="hint-card hint-card--live">');
  expect(html).toContain('<strong>An atom</strong>');
  expect(html).toContain('<p class="hint-card__label">Tool in hand</p>');
  expect(html).toContain(
    '<h3 class="hint-card__title"><svg data-glyph="bond"></svg><strong>Single bond</strong><span class="shortcut-keys"><kbd>1</kbd></span></h3>',
  );
  expect(html).toContain(
    '<p class="hint-card__hint">Click an atom to add a bond.</p>',
  );
  expect(html).toContain('Every key, tool and command');
});

test('the place shown is the one rested on, with what it offers now', () => {
  const atomNow: HintsPlace = { ...ATOM, rows: [] };

  expect(shownPlace(atomNow, ATOM)).toBe(atomNow);
  expect(shownPlace(EMPTY, ATOM)).toBe(ATOM);
  expect(shownPlace(null, ATOM)).toBe(ATOM);
});
