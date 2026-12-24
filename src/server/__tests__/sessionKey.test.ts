import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, expect, test } from 'vitest';

import { sessionKey } from '../sessionKey.ts';

let directory: string;

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'session-key-'));
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

test('the key is drawn once, and only its owner reads the file', async () => {
  const file = join(directory, 'sqlite', 'session.key');
  const key = await sessionKey(file);

  expect(key).toMatch(/^[\da-f]{64}$/);
  expect(readFileSync(file, 'utf8')).toBe(key);
  expect(statSync(file).mode & 0o777).toBe(0o600);
  await expect(sessionKey(file)).resolves.toBe(key);
});

test('servers starting together keep one key, and leave no other file', async () => {
  const file = join(directory, 'session.key');
  const keys = await Promise.all([
    sessionKey(file),
    sessionKey(file),
    sessionKey(file),
  ]);

  expect(new Set(keys).size).toBe(1);
  expect(readdirSync(directory)).toStrictEqual(['session.key']);
});

test('an empty file is refused rather than signed with', async () => {
  const file = join(directory, 'session.key');
  writeFileSync(file, '\n');

  await expect(sessionKey(file)).rejects.toThrow(
    `${file} is empty: remove it, and a new key is drawn.`,
  );
});
