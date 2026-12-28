import { expect, test } from 'vitest';

import { saveMessage } from '../saveMessages.ts';

function say(key: string, values?: Record<string, string>): string {
  const pairs = Object.entries(values ?? {}).map(
    ([name, value]) => `${name}=${value}`,
  );
  return `${key}(${pairs.join(',')})`;
}

test('a save says where it went, and a note on what it left out comes after', () => {
  expect(
    saveMessage({ kind: 'saved', target: 'file', name: 'a.cdx' }, say),
  ).toStrictEqual({ text: 'saving.saved(name=a.cdx)', intent: 'success' });
  expect(
    saveMessage(
      {
        kind: 'saved',
        target: 'download',
        name: 'a.cdx',
        note: 'ChemDraw cannot hold the arrows.',
      },
      say,
    ),
  ).toStrictEqual({
    text: 'saving.withNote(saved=saving.downloaded(name=a.cdx),note=ChemDraw cannot hold the arrows.)',
    intent: 'success',
  });
});

test('a name another document took is said before the note', () => {
  expect(
    saveMessage(
      {
        kind: 'saved',
        target: 'folder',
        name: 'a (2).cdx',
        wanted: 'a.cdx',
        note: 'Left out: arrows.',
      },
      say,
    )?.text,
  ).toBe(
    'saving.withNote(saved=saving.savedRenamed(name=a (2).cdx,wanted=a.cdx),note=Left out: arrows.)',
  );
});

test('a blank note says nothing more than the save does', () => {
  expect(
    saveMessage(
      { kind: 'saved', target: 'file', name: 'a.cdx', note: '' },
      say,
    ),
  ).toStrictEqual({ text: 'saving.saved(name=a.cdx)', intent: 'success' });
  expect(
    saveMessage(
      { kind: 'saved', target: 'file', name: 'a.cdx', note: '  ' },
      say,
    )?.text,
  ).toBe('saving.saved(name=a.cdx)');
});
