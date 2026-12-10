import { undoInputRule } from 'prosemirror-inputrules';
import { EditorState, TextSelection } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import { expect, test } from 'vitest';

import { captionKeys } from '../captionCommands.ts';
import { captionDocument } from '../captionSchema.ts';

// A caption with the caret at the end of its text, which starts at 1, and
// the plugins every host of a caption opens it with.
function opened(text: string): EditorState {
  const doc = captionDocument(text);
  const end = doc.firstChild?.content.size ?? 0;
  const selection = TextSelection.create(doc, end + 1);
  return EditorState.create({ doc, selection, plugins: captionKeys(10) });
}

// Types the text a key at a time, as the view would: the input rules see
// each key first, and a key they leave is inserted as it is.
function typed(state: EditorState, text: string): EditorState {
  const rules = state.plugins.find((plugin) => plugin.spec.isInputRules);
  if (rules === undefined) throw new Error('No input rules in the caption.');
  const editor = { state };
  const view = {
    get state() {
      return editor.state;
    },
    composing: false,
    dispatch: (tr: EditorState['tr']) => {
      editor.state = editor.state.apply(tr);
    },
  } as unknown as EditorView;
  for (const key of text) {
    const { from, to } = editor.state.selection;
    const insert = editor.state.tr.insertText(key, from, to);
    const handled = rules.props.handleTextInput?.call(
      rules,
      view,
      from,
      to,
      key,
      () => insert,
    );
    if (handled !== true) editor.state = editor.state.apply(insert);
  }
  return editor.state;
}

test('a command becomes its symbol as its last letter is typed', () => {
  const state = typed(opened('T = 25 '), String.raw`\degree`);

  expect(state.doc.textContent).toBe('T = 25 °');
});

test('what is typed next follows the symbol, a space included', () => {
  const state = typed(
    opened(''),
    String.raw`\DeltaG, \beta-sheet, \beta sheet`,
  );

  expect(state.doc.textContent).toBe('ΔG, β-sheet, β sheet');
});

test('a command the list does not hold stays as typed', () => {
  const state = typed(opened(''), String.raw`\hbar and \alph`);

  expect(state.doc.textContent).toBe(String.raw`\hbar and \alph`);
});

test('Backspace right after the change gives the command back', () => {
  const state = typed(opened('the '), String.raw`\alpha`);

  expect(state.doc.textContent).toBe('the α');

  let undone = state;
  const done = undoInputRule(state, (tr) => {
    undone = state.apply(tr);
  });

  expect(done).toBe(true);
  expect(undone.doc.textContent).toBe(String.raw`the \alpha`);
});
