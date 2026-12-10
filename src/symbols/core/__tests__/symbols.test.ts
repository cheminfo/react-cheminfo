import { expect, test } from 'vitest';

import { SYMBOL_COMMAND, SYMBOL_GROUPS, symbolOfCommand } from '../symbols.ts';

test('each character is offered once, under a command of its own', () => {
  const symbols = new Set<string>();
  const commands = new Set<string>();
  for (const group of SYMBOL_GROUPS) {
    for (const { symbol, command } of group.symbols) {
      symbols.add(symbol);
      commands.add(command);
    }
  }

  expect(symbols.size).toBe(56);
  expect(commands.size).toBe(56);
});

test('no command starts another, so each is turned on its last letter', () => {
  const commands: string[] = [];
  for (const group of SYMBOL_GROUPS) {
    for (const { command } of group.symbols) commands.push(command);
  }
  const prefixes: string[] = [];
  for (const command of commands) {
    for (const other of commands) {
      if (other !== command && other.startsWith(command)) {
        prefixes.push(`${command} < ${other}`);
      }
    }
  }

  expect(prefixes).toStrictEqual([]);
});

test('a command types its character, in its case', () => {
  expect(symbolOfCommand('alpha')).toBe('α');
  expect(symbolOfCommand('delta')).toBe('δ');
  expect(symbolOfCommand('Delta')).toBe('Δ');
  expect(symbolOfCommand('pm')).toBe('±');
  expect(symbolOfCommand('rightarrow')).toBe('→');
  expect(symbolOfCommand('Alpha')).toBeUndefined();
  expect(symbolOfCommand('alph')).toBeUndefined();
});

test('a command is read from its backslash to the caret', () => {
  expect(SYMBOL_COMMAND.exec(String.raw`the \alpha`)?.groups?.command).toBe(
    'alpha',
  );
  // `\theta` ends with `eta`, a command of its own: the whole name is read.
  expect(SYMBOL_COMMAND.exec(String.raw`\theta`)?.groups?.command).toBe(
    'theta',
  );
  expect(SYMBOL_COMMAND.exec(String.raw`\alpha `)).toBeNull();
  expect(SYMBOL_COMMAND.exec('alpha')).toBeNull();
});
