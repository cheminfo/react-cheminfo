import type { Page } from '@playwright/test';
import { afterEach, expect, test, vi } from 'vitest';

import {
  addFakePicture,
  fakeFilePickers,
  fakeFileText,
  fakeFileWrites,
  fakePickerAsks,
  renameFakeFile,
} from '../filePickers.ts';

/** The test's own window, where the init script defines the pickers. */
const testWindow = globalThis as unknown as Record<string, unknown>;

const DEFINED = [
  'fakeFiles',
  'fakeWrites',
  'fakeAsked',
  'showSaveFilePicker',
  'showOpenFilePicker',
];

interface FakeHandle {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<{
    write: (chunk: string) => Promise<void>;
    close: () => Promise<void>;
  }>;
}

afterEach(() => {
  vi.unstubAllGlobals();
  for (const name of DEFINED) Reflect.deleteProperty(testWindow, name);
});

/**
 * A page that runs its init script and its evaluations at once, in the
 * test's own window.
 * @returns The page.
 */
function page(): Page {
  return {
    addInitScript: async (script: () => void) => {
      script();
    },
    evaluate: async (
      script: (argument?: unknown) => unknown,
      argument?: unknown,
    ) => script(argument),
  } as unknown as Page;
}

/**
 * Save a file through the save picker, as the page does.
 * @param name - The name the page offers.
 * @param text - What it writes.
 */
async function save(name: string, text: string): Promise<void> {
  const picker = testWindow.showSaveFilePicker as (options: {
    suggestedName: string;
  }) => Promise<FakeHandle>;
  const handle = await picker({ suggestedName: name });
  const writable = await handle.createWritable();
  await writable.write(text);
  await writable.close();
}

/**
 * Open a file through the open picker, as the page does.
 * @returns The files it picked.
 */
function open(): Promise<FakeHandle[]> {
  return (testWindow.showOpenFilePicker as () => Promise<FakeHandle[]>)();
}

test('a file saved through the picker is kept, counted and read back', async () => {
  const fake = page();
  await fakeFilePickers(fake);

  await save('figure.draw.svg', '<svg/>');

  await expect(fakeFileText(fake, 'figure.draw.svg')).resolves.toBe('<svg/>');
  await expect(fakeFileWrites(fake, 'figure.draw.svg')).resolves.toBe(1);
  await expect(fakePickerAsks(fake)).resolves.toBe(1);
  await expect(fakeFileText(fake, 'other.draw.svg')).resolves.toBeUndefined();
  await expect(fakeFileWrites(fake, 'other.draw.svg')).resolves.toBe(0);
});

test('a file written twice counts two writes and two asks', async () => {
  const fake = page();
  await fakeFilePickers(fake);

  await save('figure.draw.svg', 'one');
  await save('figure.draw.svg', 'two');

  await expect(fakeFileText(fake, 'figure.draw.svg')).resolves.toBe('two');
  await expect(fakeFileWrites(fake, 'figure.draw.svg')).resolves.toBe(2);
  await expect(fakePickerAsks(fake)).resolves.toBe(2);
});

test('the open picker hands back the first file written', async () => {
  const fake = page();
  await fakeFilePickers(fake);
  await save('first.draw.svg', 'one');
  await save('second.draw.svg', 'two');

  const [handle] = await open();
  const file = await handle?.getFile();

  expect(handle?.name).toBe('first.draw.svg');
  await expect(file?.text()).resolves.toBe('one');
});

test('the open picker names a file that holds nothing when none was written', async () => {
  const fake = page();
  await fakeFilePickers(fake);

  const [handle] = await open();
  const file = await handle?.getFile();

  expect(handle?.name).toBe('none.svg');
  await expect(file?.text()).resolves.toBe('');
});

test('a renamed file keeps its content under the new name and counts no write', async () => {
  const fake = page();
  await fakeFilePickers(fake);
  await save('a.draw.svg', 'body');

  await renameFakeFile(fake, 'a.draw.svg', 'b.draw.svg');

  await expect(fakeFileText(fake, 'a.draw.svg')).resolves.toBeUndefined();
  await expect(fakeFileText(fake, 'b.draw.svg')).resolves.toBe('body');
  await expect(fakeFileWrites(fake, 'b.draw.svg')).resolves.toBe(0);
  await expect(fakeFileWrites(fake, 'a.draw.svg')).resolves.toBe(1);
});

test('renaming a file nothing wrote says so', async () => {
  const fake = page();
  await fakeFilePickers(fake);

  await expect(
    renameFakeFile(fake, 'x.draw.svg', 'y.draw.svg'),
  ).rejects.toThrow('No file named x.draw.svg.');
});

test('a picture is added among the files', async () => {
  vi.stubGlobal('document', {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ fillRect: vi.fn() }),
      toBlob: (callback: (blob: Blob | null) => void, type: string) => {
        callback(new Blob(['png'], { type }));
      },
    }),
  });
  const fake = page();
  await fakeFilePickers(fake);

  await addFakePicture(fake, 'photo.png');

  await expect(fakeFileText(fake, 'photo.png')).resolves.toBe('png');
  await expect(fakeFileWrites(fake, 'photo.png')).resolves.toBe(0);
});

test('a canvas that gives no PNG fails', async () => {
  vi.stubGlobal('document', {
    createElement: () => ({
      getContext: () => ({ fillRect: vi.fn() }),
      toBlob: (callback: (blob: Blob | null) => void) => {
        callback(null);
      },
    }),
  });
  const fake = page();
  await fakeFilePickers(fake);

  await expect(addFakePicture(fake, 'photo.png')).rejects.toThrow(
    'The canvas gave no PNG.',
  );
});
