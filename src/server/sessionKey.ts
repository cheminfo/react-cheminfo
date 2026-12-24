import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { uint8ArrayToHex } from 'uint8array-extras';

/**
 * Read the key sessions are signed with, and draw it the first time.
 *
 * - Only the user of the server may read the file.
 * - Two servers that start together keep the same key.
 * - Without the file, a new key is drawn, and everybody signs in again.
 * @param file - The file the key is kept in.
 * @returns The key.
 * @throws {Error} When the file is empty, or cannot be read or written.
 */
export async function sessionKey(file: string): Promise<string> {
  const kept = await readKey(file);
  if (kept !== undefined) return kept;

  await mkdir(dirname(file), { recursive: true });
  const drawn = `${file}.${crypto.randomUUID()}`;
  const key = uint8ArrayToHex(crypto.getRandomValues(new Uint8Array(32)));
  await writeFile(drawn, key, { mode: 0o600 });
  try {
    // Unlike a rename, a link never replaces the key another server drew.
    await link(drawn, file);
  } catch (error) {
    if (!isCode(error, 'EEXIST')) throw error;
  } finally {
    await rm(drawn);
  }
  return (await readKey(file)) ?? key;
}

async function readKey(file: string): Promise<string | undefined> {
  let text: string;
  try {
    text = await readFile(file, 'utf8');
  } catch (error) {
    if (isCode(error, 'ENOENT')) return undefined;
    throw error;
  }
  const key = text.trim();
  if (key === '') {
    throw new Error(`${file} is empty: remove it, and a new key is drawn.`);
  }
  return key;
}

function isCode(error: unknown, code: string): boolean {
  return (error as NodeJS.ErrnoException).code === code;
}
