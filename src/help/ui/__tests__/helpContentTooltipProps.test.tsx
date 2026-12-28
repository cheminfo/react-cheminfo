import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';

import { HelpBody } from '../HelpBody.tsx';
import { helpContentTooltipProps } from '../helpContentTooltipProps.tsx';

test('help without a link opens as the family card and closes with the pointer', () => {
  const props = helpContentTooltipProps({ title: 'Save', body: 'Keeps it.' });

  expect({ ...props, content: undefined }).toStrictEqual({
    popoverClassName: 'help-tooltip',
    hoverOpenDelay: 250,
    compact: false,
    intent: 'none',
    content: undefined,
    hoverCloseDelay: 0,
    interactionKind: 'hover-target',
  });
  expect(renderToStaticMarkup(props.content)).toBe(
    renderToStaticMarkup(
      <HelpBody content={{ title: 'Save', body: 'Keeps it.' }} />,
    ),
  );
});

test('help with a link stays open for the pointer to reach it', () => {
  const props = helpContentTooltipProps({
    title: 'Zoom',
    link: 'https://example.org',
  });

  expect(props.hoverCloseDelay).toBe(300);
  expect(props.interactionKind).toBe('hover');
});

test('the width caps the body', () => {
  const props = helpContentTooltipProps({ title: 'Zoom' }, { width: 200 });

  expect(renderToStaticMarkup(props.content)).toContain('max-width:200px');
});
