/**
 * What a move out of this browser says when some documents stay behind: their
 * names, that nothing was written for them, and what to do instead.
 */

import { expect, test } from 'vitest';

import { CHROME_CATALOG } from '../../../i18n/core/chromeCatalog.ts';
import { listFormatters } from '../../../i18n/core/listFormatters.ts';
import { catalogTranslate } from '../../../i18n/core/translate.ts';
import { moveMessage } from '../placeMessages.ts';

const t = catalogTranslate(CHROME_CATALOG, 'en');
const lists = listFormatters('en');

test('a document left in the browser is named, with what to do', () => {
  expect(
    moveMessage(
      { kind: 'refused', count: 0, folder: ['Course'], names: ['Pulley'] },
      t,
      lists,
    ),
  ).toStrictEqual({
    text: 'Pulley stays in this browser: its picture would not open it here again, so no file was written. Open it, then save it on this computer.',
    intent: 'danger',
  });
});

test('the documents moved are counted before the ones left behind', () => {
  expect(
    moveMessage(
      {
        kind: 'refused',
        count: 2,
        folder: ['Course', 'Week 3'],
        names: ['Pulley', 'Pendulum', 'Spring'],
      },
      t,
      lists,
    ),
  ).toStrictEqual({
    text: 'Moved to Course › Week 3 on this computer: 2. Pulley, Pendulum, and Spring stay in this browser: their pictures would not open them here again, so no file was written. Open each, then save it on this computer.',
    intent: 'danger',
  });
});

test('a move that wrote every document says where', () => {
  expect(
    moveMessage(
      { kind: 'moved', count: 3, folder: ['Course', 'Week 3'] },
      t,
      lists,
    ),
  ).toStrictEqual({
    text: 'Moved to Course › Week 3 on this computer: 3.',
    intent: 'success',
  });
});

test('a move that failed names the documents it left behind before it', () => {
  expect(
    moveMessage(
      {
        kind: 'failed',
        count: 0,
        name: 'Spring',
        message: 'disk full',
        refused: ['Pulley'],
      },
      t,
      lists,
    ),
  ).toStrictEqual({
    text: 'Spring could not be written (disk full), so it stays in this browser. Pulley stays in this browser: its picture would not open it here again, so no file was written. Open it, then save it on this computer.',
    intent: 'danger',
  });
});
