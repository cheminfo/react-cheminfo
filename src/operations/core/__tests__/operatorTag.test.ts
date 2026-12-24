import { expect, test } from 'vitest';

import { operatorApi, operatorTag } from '../operatorTag.ts';

/**
 * A page whose head holds one tag, or none.
 * @param content - What the tag says, or `null` for no tag.
 * @returns The page.
 */
function pageWith(content: string | null): Pick<Document, 'querySelector'> {
  return {
    querySelector: (selector: string) =>
      content !== null && selector === 'meta[name="cheminfo:operator"]'
        ? ({ getAttribute: () => content } as unknown as Element)
        : null,
  };
}

test('a page a server handed out says where the operator signs in', () => {
  expect(operatorTag('/v1/admin')).toBe(
    '<meta name="cheminfo:operator" content="/v1/admin" />',
  );
  expect(operatorApi(pageWith('/v1/admin'))).toBe('/v1/admin');
});

test('a page of a static host has no operator, and neither has Node', () => {
  expect(operatorApi(pageWith(null))).toBeUndefined();
  expect(operatorApi()).toBeUndefined();
});
