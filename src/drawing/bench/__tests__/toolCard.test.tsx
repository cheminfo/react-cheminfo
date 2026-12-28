import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { BENCH_TOOL_ICONS, benchToolCard } from '../toolCard.tsx';
import type { BenchTool } from '../tools.ts';

const TOOLS: Record<'select' | 'wire', BenchTool> = {
  select: {
    title: 'Select',
    description: 'Pick pieces up.',
    key: 'escape',
    keyLabel: 'Esc',
    gestures: [
      { title: 'Group', shortcuts: ['Ctrl', 'G'] },
      { title: 'Ungroup', shortcuts: ['Ctrl', 'G'] },
    ],
  },
  wire: { title: 'Wire', description: 'Join two pins.', key: 'w' },
};

test('the tool in hand is shown with its name, its key, what it does and its gestures', () => {
  const card = benchToolCard(TOOLS, 'select');

  expect(card).toStrictEqual({
    title: 'Select',
    icon: BENCH_TOOL_ICONS.select,
    keys: ['Esc'],
    hint: 'Pick pieces up.',
    rows: [{ keys: ['Ctrl', 'G'], label: 'Group; ungroup' }],
  });
});

test('a tool the bench adds takes the icon it is given', () => {
  const icon = <svg data-icon="wire" />;
  const card = benchToolCard(TOOLS, 'wire', icon);

  expect(card.icon).toBe(icon);
  expect(card.keys).toStrictEqual(['W']);
  expect(card.rows).toStrictEqual([]);
});

test('the icons are the palette\u2019s: Blueprint\u2019s select, the family\u2019s lasso, eraser and text', () => {
  expect(renderToStaticMarkup(BENCH_TOOL_ICONS.lasso)).toContain(
    'class="tool-icon"',
  );
  expect(renderToStaticMarkup(BENCH_TOOL_ICONS.erase)).toContain(
    'class="tool-icon"',
  );
  expect(renderToStaticMarkup(BENCH_TOOL_ICONS.text)).toContain('<svg');
});
