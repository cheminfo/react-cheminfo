// @vitest-environment jsdom
/**
 * Save as offers the formats that can be written now: a format that says it
 * is not available is left out while the dialog is open, and offered again
 * the next time it opens once it is.
 */

import type { ReactElement } from 'react';
import { act } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { mountRoot, root, unmountRoot } from '../../../__tests__/root.ts';
import { createDocumentSaver } from '../../core/createDocumentSaver.ts';
import type { Cell, DocumentFile } from '../../core/documentFile.ts';
import type {
  DocumentSaver,
  SaveFormat,
} from '../../core/documentSaverTypes.ts';
import { useDocumentSaver } from '../useDocumentSaver.tsx';

const PICKER = { description: 'Picture', accept: { 'text/plain': ['.pic'] } };

const layout = { pagesShown: false };

const FORMATS: [SaveFormat<string>, ...Array<SaveFormat<string>>] = [
  {
    id: 'whole',
    label: 'Whole',
    extension: '.pic',
    picker: PICKER,
    write: (text) => text,
  },
  {
    id: 'by-page',
    label: 'By page',
    extension: '.pic',
    picker: PICKER,
    available: () => layout.pagesShown,
    write: (text) => text,
  },
  {
    id: 'chemdraw',
    label: 'ChemDraw',
    extension: '.cdx',
    picker: PICKER,
    write: (text) => text,
  },
];

function makeSaver(): DocumentSaver<string> {
  const holder: Cell<DocumentFile<string> | null> = {
    value: null,
    peek: () => holder.value,
  };
  return createDocumentSaver<string>({
    site: 'test',
    formats: FORMATS,
    document: () => 'Aspirin',
    stem: () => 'figure',
    file: holder,
  });
}

function Page(props: { saver: DocumentSaver<string> }): ReactElement {
  const { dialog } = useDocumentSaver(props.saver, { notify: vi.fn() });
  return dialog;
}

beforeEach(() => {
  layout.pagesShown = false;
  const entries = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
    removeItem: (key: string) => entries.delete(key),
  });
  mountRoot();
});

afterEach(() => {
  unmountRoot();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

async function pressSaveAs(): Promise<void> {
  await act(async () => {
    globalThis.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true,
        shiftKey: true,
      }),
    );
    await Promise.resolve();
  });
}

function formatsOffered(): string[] {
  return [
    ...document.querySelectorAll('.save-document-dialog input[type="radio"]'),
  ]
    .map((radio) => radio.closest('label')?.textContent ?? '')
    .filter((label) => label.includes('.pic') || label.includes('.cdx'));
}

test('a format that cannot be written now is left out of Save as, and offered once it can', async () => {
  act(() => {
    root.render(<Page saver={makeSaver()} />);
  });

  await pressSaveAs();

  expect(formatsOffered()).toStrictEqual(['Whole .pic', 'ChemDraw .cdx']);

  unmountRoot();
  document.body.innerHTML = '';
  mountRoot();
  layout.pagesShown = true;
  act(() => {
    root.render(<Page saver={makeSaver()} />);
  });
  await pressSaveAs();

  expect(formatsOffered()).toStrictEqual([
    'Whole .pic',
    'By page .pic',
    'ChemDraw .cdx',
  ]);
});
