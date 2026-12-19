import { expect, test } from 'vitest';

import { bibtexText, bibtexTitle } from '../bibtexText.ts';

test('a word and the MathML beside it are set apart, a formula carried on is not', () => {
  expect(
    bibtexText('Phase of the<mml:math><mml:mi>x</mml:mi></mml:math>state'),
  ).toBe('Phase of the x state');
  expect(
    bibtexText(
      '<mml:math><mml:mi>a</mml:mi></mml:math><mml:math><mml:mi>b</mml:mi></mml:math>',
    ),
  ).toBe('a b');
  expect(
    bibtexText('<i>in situ</i><mml:math><mml:mi>x</mml:mi></mml:math>'),
  ).toBe(String.raw`\textit{in situ} x`);
  expect(
    bibtexText(
      'SiO<mml:math><mml:msub><mml:mrow/><mml:mn>2</mml:mn></mml:msub></mml:math>films',
    ),
  ).toBe(String.raw`SiO\textsubscript{2} films`);
  expect(
    bibtexText(
      'Th<mml:math><mml:msup><mml:mrow/><mml:mrow><mml:mn>39</mml:mn><mml:mo>+</mml:mo></mml:mrow></mml:msup></mml:math> ions',
    ),
  ).toBe(String.raw`Th\textsuperscript{39+} ions`);
  expect(
    bibtexText(
      'In<mml:math><mml:msup><mml:mrow/><mml:mn>20</mml:mn></mml:msup></mml:math>Ne',
    ),
  ).toBe(String.raw`In \textsuperscript{20}Ne`);
  expect(
    bibtexText('Layers of 2<mml:math><mml:mi>D</mml:mi></mml:math> materials'),
  ).toBe('Layers of 2D materials');
});

test('the line breaks of a deposit go beside brackets, hyphens and scripts', () => {
  expect(
    bibtexText(
      'Spin-\n<mml:math>\n<mml:mfrac><mml:mn>1</mml:mn><mml:mn>2</mml:mn></mml:mfrac>\n</mml:math>\n chains',
    ),
  ).toBe('Spin-1/2 chains');
  expect(
    bibtexText(
      '(\n<mml:math><mml:mi>PT</mml:mi></mml:math>\n)-symmetric and non-\n<mml:math><mml:mi>PT</mml:mi></mml:math>\n-symmetric',
    ),
  ).toBe('(PT)-symmetric and non-PT-symmetric');
  expect(
    bibtexText(
      'Films of SiO\n<mml:math><mml:msub><mml:mrow/><mml:mn>2</mml:mn></mml:msub></mml:math>\n',
    ),
  ).toBe(String.raw`Films of SiO\textsubscript{2}`);
});

test('an accent over or under one character is that character’s accent', () => {
  const packages = new Set<string>();

  expect(
    bibtexText(
      '<mml:math><mml:mi>t</mml:mi><mml:mover><mml:mi>t</mml:mi><mml:mo>¯</mml:mo></mml:mover></mml:math> pairs',
    ),
  ).toBe(String.raw`t\={t} pairs`);
  expect(
    bibtexTitle(
      '<mml:math><mml:mi>T</mml:mi><mml:mover><mml:mi>T</mml:mi><mml:mo>‾</mml:mo></mml:mover></mml:math> pairs',
    ),
  ).toBe(String.raw`T{{\={T}}} pairs`);
  expect(
    bibtexText(
      '<mml:math><mml:mover accent="true"><mml:mi>e</mml:mi><mml:mo>→</mml:mo></mml:mover></mml:math>',
    ),
  ).toBe(String.raw`\ensuremath{\vec{\mbox{e}}}`);
  expect(
    bibtexText(
      '<mml:math><mml:mover><mml:mi mathvariant="normal">Λ</mml:mi><mml:mo>¯</mml:mo></mml:mover></mml:math>',
      { packages },
    ),
  ).toBe(String.raw`\ensuremath{\bar{\mbox{\textLambda{}}}}`);
  expect(packages).toStrictEqual(new Set(['textgreek']));
  expect(
    bibtexText(
      '<mml:math><mml:munder><mml:mi>x</mml:mi><mml:mo>_</mml:mo></mml:munder></mml:math>',
    ),
  ).toBe(String.raw`\b{x}`);
  expect(
    bibtexText(
      '<mml:math><mml:mover><mml:mi>x</mml:mi><mml:mi>y</mml:mi></mml:mover></mml:math>',
    ),
  ).toBe('xy');
});

test('a space, the fences of mfenced and a slash through a letter are kept', () => {
  const packages = new Set<string>();

  expect(
    bibtexText(
      '<mml:math><mml:mn>4</mml:mn><mml:msup><mml:mi>f</mml:mi><mml:mn>7</mml:mn></mml:msup><mml:mspace width="0.16em"/><mml:mmultiscripts><mml:mi>S</mml:mi><mml:mprescripts/><mml:none/><mml:mn>8</mml:mn></mml:mmultiscripts></mml:math> state',
    ),
  ).toBe(String.raw`4f\textsuperscript{7}\,\textsuperscript{8}S state`);
  expect(
    bibtexText(
      '<mml:math><mml:mi>f</mml:mi><mml:mfenced><mml:mi>T</mml:mi><mml:mi>B</mml:mi></mml:mfenced></mml:math>',
    ),
  ).toBe('f(T,B)');
  expect(
    bibtexText(
      '<mml:math><mml:mfenced open="[" close="]" separators=";,"><mml:mi>a</mml:mi><mml:mi>b</mml:mi><mml:mi>c</mml:mi><mml:mi>d</mml:mi></mml:mfenced></mml:math>',
    ),
  ).toBe('[a;b,c,d]');
  expect(
    bibtexText(
      '<mml:math><mml:mfenced open="" separators=""><mml:mi>a</mml:mi><mml:mi>b</mml:mi></mml:mfenced></mml:math>',
    ),
  ).toBe('ab)');
  expect(
    bibtexText(
      '<mml:math><mml:msub><mml:menclose notation="updiagonalstrike"><mml:mi>p</mml:mi></mml:menclose><mml:mi mathvariant="normal">T</mml:mi></mml:msub></mml:math>',
      { packages },
    ),
  ).toBe(String.raw`\cancel{p}\textsubscript{T}`);
  expect(packages).toStrictEqual(new Set(['cancel']));
  expect(
    bibtexText(
      '<mml:math><mml:menclose notation="box"><mml:mi>p</mml:mi></mml:menclose></mml:math>',
    ),
  ).toBe('p');
});
