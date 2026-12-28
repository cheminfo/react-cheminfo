/**
 * The file pickers of a browser, for a browser suite: Chrome's file dialogs
 * cannot be driven, so the page is given pickers that answer at once and keep
 * what is written into them, which a spec then reads back.
 */

import type { Page } from '@playwright/test';

/** What the fake pickers keep on the page, for the readers below. */
interface FakeFiles {
  fakeFiles: Map<string, Blob>;
  fakeWrites: Map<string, number>;
  fakeAsked: () => number;
}

/**
 * Give the page pickers that answer at once, as a browser with the File System
 * Access API would once the visitor has chosen: Save as names the file it was
 * offered, Open picks the first file written. Call it before the page is
 * opened, as in `test.beforeEach`.
 * @param page - The page under test.
 */
export async function fakeFilePickers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const files = new Map<string, Blob>();
    const writes = new Map<string, number>();
    let asked = 0;
    function handleFor(name: string) {
      return {
        name,
        getFile: () => Promise.resolve(new File([files.get(name) ?? ''], name)),
        createWritable: () => {
          const chunks: BlobPart[] = [];
          return Promise.resolve({
            write: (chunk: BlobPart) => {
              chunks.push(chunk);
              return Promise.resolve();
            },
            close: () => {
              files.set(name, new Blob(chunks));
              writes.set(name, (writes.get(name) ?? 0) + 1);
              return Promise.resolve();
            },
            abort: () => Promise.resolve(),
          });
        },
      };
    }
    Object.assign(globalThis, {
      fakeFiles: files,
      fakeWrites: writes,
      fakeAsked: () => asked,
      showSaveFilePicker: (options: { suggestedName: string }) => {
        asked += 1;
        return Promise.resolve(handleFor(options.suggestedName));
      },
      showOpenFilePicker: () =>
        Promise.resolve([handleFor([...files.keys()][0] ?? 'none.svg')]),
    });
  });
}

/**
 * How many times a save picker was asked for a file.
 * @param page - The page.
 * @returns The count.
 */
export function fakePickerAsks(page: Page): Promise<number> {
  return page.evaluate(() => (globalThis as unknown as FakeFiles).fakeAsked());
}

/**
 * What a file written through the pickers holds.
 * @param page - The page.
 * @param name - The file's name.
 * @returns Its text, or undefined when nothing was written under that name.
 */
export function fakeFileText(
  page: Page,
  name: string,
): Promise<string | undefined> {
  return page.evaluate(
    (key) => (globalThis as unknown as FakeFiles).fakeFiles.get(key)?.text(),
    name,
  );
}

/**
 * How many times a file was written over or created through the pickers.
 * @param page - The page.
 * @param name - The file's name.
 * @returns The count.
 */
export function fakeFileWrites(page: Page, name: string): Promise<number> {
  return page.evaluate(
    (key) => (globalThis as unknown as FakeFiles).fakeWrites.get(key) ?? 0,
    name,
  );
}

/**
 * Give a file written through the pickers another name, as its owner would in
 * the file manager: nothing is written, and the new name has never been.
 * @param page - The page.
 * @param from - The name it was written under.
 * @param to - The name it has now.
 */
export async function renameFakeFile(
  page: Page,
  from: string,
  to: string,
): Promise<void> {
  await page.evaluate(
    ({ source, target }) => {
      const { fakeFiles } = globalThis as unknown as FakeFiles;
      const content = fakeFiles.get(source);
      if (!content) throw new Error(`No file named ${source}.`);
      fakeFiles.delete(source);
      fakeFiles.set(target, content);
    },
    { source: from, target: to },
  );
}

/**
 * Put a small PNG among the files the pickers hold.
 * @param page - The page.
 * @param name - The name it goes by.
 */
export async function addFakePicture(page: Page, name: string): Promise<void> {
  await page.evaluate(async (key) => {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    canvas.getContext('2d')?.fillRect(0, 0, 4, 4);
    const picture = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('The canvas gave no PNG.'));
      }, 'image/png');
    });
    (globalThis as unknown as FakeFiles).fakeFiles.set(key, picture);
  }, name);
}
