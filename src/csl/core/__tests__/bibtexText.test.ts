import { expect, test } from 'vitest';

import { bibtexText, bibtexTitle } from '../bibtexText.ts';
import { cslBibtexEntries, formatCslBibtex } from '../cslBibtex.ts';
import type { CslItem } from '../cslItems.ts';

test('the inline HTML of a title becomes LaTeX, its capitals protected', () => {
  const marked: CslItem = {
    id: 'marked',
    type: 'article-journal',
    title:
      'Reduction of CO<sub>2</sub> by <i>Escherichia coli</i>: a <span style="font-variant:small-caps;">nmr</span> study at <span class="nocase">pH</span> 7 of Fe<sup>3+</sup> and <b>Diels</b>–Alder <sc>adducts</sc>',
    author: [{ family: 'Smith', given: 'John' }],
    'container-title': 'Journal of <i>Molecular</i> Biology',
    issued: { 'date-parts': [[2020]] },
  };

  expect(formatCslBibtex([marked])).toBe(
    String.raw`@article{smith2020reduction,
  author = {Smith, John},
  title = {Reduction of {CO}\textsubscript{2} by \textit{{Escherichia} coli}: a \textsc{nmr} study at {pH} 7 of {Fe}\textsuperscript{3+} and \textbf{{Diels}}--{Alder} \textsc{adducts}},
  journal = {Journal of \textit{Molecular} Biology},
  year = {2020},
}
`,
  );
});

test('the characters LaTeX reads as commands are escaped', () => {
  const packages = new Set<string>();
  const special: CslItem = {
    id: 'special',
    type: 'article-journal',
    title: 'Yield of 95% for β-lactams with x_1 in R&D',
    author: [{ family: 'Smith', given: 'John' }],
    'container-title': 'Food & Function',
    page: '5-9, 12-14',
    DOI: 'https://doi.org/10.1039/C9FO00001A',
    URL: 'https://doi.org/10.1039/C9FO00001A',
    issued: { 'date-parts': [[2021]] },
  };
  const braces: CslItem = {
    id: 'braces',
    type: 'article-journal',
    title: 'Ligands {L} and {M}',
    author: [{ family: 'Smith', given: 'John' }],
    issued: { 'date-parts': [[2021]] },
  };

  expect(formatCslBibtex([special, braces], { packages })).toBe(
    String.raw`@article{smith2021yield,
  author = {Smith, John},
  title = {Yield of 95\% for \textbeta{}-lactams with x\_1 in {R\&D}},
  journal = {Food \& Function},
  year = {2021},
  pages = {5--9, 12--14},
  doi = {10.1039/C9FO00001A},
}

@article{smith2021ligands,
  author = {Smith, John},
  title = {Ligands \textbraceleft{}{L}\textbraceright{} and \textbraceleft{}{M}\textbraceright{}},
  year = {2021},
}
`,
  );
  expect(packages).toStrictEqual(new Set(['textgreek']));
});

test('the characters no LaTeX table covers are reported', () => {
  const unknown = new Set<string>();
  const entries = cslBibtexEntries(
    [{ id: 'unknown', type: 'article-journal', title: 'Reagent 中' }],
    { unknown },
  );

  expect(entries[0]?.text).toBe(
    `@article{reagent,
  title = {Reagent 中},
}`,
  );
  expect(unknown).toStrictEqual(new Set(['中']));
});

test('two pieces written apart never meet in a ligature', () => {
  expect(bibtexText('a-<span>-b</span>')).toBe('a-{}-b');
  expect(bibtexText('x,</u>,y')).toBe('x,{},y');
  expect(bibtexTitle('why ?`que')).toBe('why ?{}`que');
});

test('only the tags CSL JSON carries are read as tags, any other < as text', () => {
  expect(bibtexTitle('T<Tc and T>Tc')).toBe(
    String.raw`{T\textless{}Tc} and {T\textgreater{}Tc}`,
  );
  expect(
    bibtexText(
      '<u>Under</u> <tt>code</tt>, <font face="Arial">face</font> <ovl>x</ovl>',
    ),
  ).toBe('Under code, face x');
  expect(
    bibtexText(
      '<jats:italic>in vivo</jats:italic> <mml:math><mml:mi>x</mml:mi></mml:math>',
    ),
  ).toBe('in vivo x');
  expect(bibtexText('a <x> b <b title=bold>c')).toBe(
    String.raw`a \textless{}x\textgreater{} b \textless{}b title=bold\textgreater{}c`,
  );
});

test('MathML keeps its scripts, its fractions and its roots', () => {
  expect(
    bibtexTitle(
      'Spin-<mml:math><mml:mfrac><mml:mn>1</mml:mn><mml:mn>2</mml:mn></mml:mfrac></mml:math> chains',
    ),
  ).toBe('Spin-1/2 chains');
  expect(
    bibtexText(
      '<mml:math><mml:msub><mml:mi>Sr</mml:mi><mml:mn>2</mml:mn></mml:msub><mml:msub><mml:mi>RuO</mml:mi><mml:mn>4</mml:mn></mml:msub></mml:math>',
    ),
  ).toBe(String.raw`Sr\textsubscript{2}RuO\textsubscript{4}`);
  expect(
    bibtexTitle(
      'Magnons in the antiferromagnet <mml:math><mml:msub><mml:mi>RbFeS</mml:mi><mml:mn>2</mml:mn></mml:msub></mml:math>',
    ),
  ).toBe(String.raw`Magnons in the antiferromagnet {RbFeS}\textsubscript{2}`);
  expect(
    bibtexText(
      '<mml:math><mml:msqrt><mml:mi>s</mml:mi></mml:msqrt><mml:mo>=</mml:mo><mml:mn>8</mml:mn></mml:math>',
    ),
  ).toBe(String.raw`\ensuremath{\surd}s=8`);
  expect(
    bibtexText(
      '<mml:math><mml:msqrt><mml:mi>a</mml:mi><mml:mo>+</mml:mo><mml:mi>b</mml:mi></mml:msqrt><mml:mroot><mml:mi>x</mml:mi><mml:mn>3</mml:mn></mml:mroot></mml:math>',
    ),
  ).toBe(
    String.raw`\ensuremath{\surd}(a+b)\textsuperscript{3}\ensuremath{\surd}x`,
  );
  expect(
    bibtexText(
      '<mml:math><mml:mfrac><mml:mrow><mml:mi>a</mml:mi><mml:mo>+</mml:mo><mml:mi>b</mml:mi></mml:mrow><mml:mi>c</mml:mi></mml:mfrac></mml:math>',
    ),
  ).toBe('(a+b)/c');
});

test('MathML drops its layout, its annotations and its empty scripts', () => {
  expect(
    bibtexText(
      '<mml:math>\n  <mml:msup>\n    <mml:mi> Yb </mml:mi>\n    <mml:mn>171</mml:mn>\n  </mml:msup>\n</mml:math>',
    ),
  ).toBe(String.raw`Yb\textsuperscript{171}`);
  expect(
    bibtexText(
      '<mml:math><mml:semantics><mml:msub><mml:mi>T</mml:mi><mml:mi>c</mml:mi></mml:msub><mml:annotation encoding="application/x-tex">T_c</mml:annotation></mml:semantics></mml:math>',
    ),
  ).toBe(String.raw`T\textsubscript{c}`);
  expect(
    bibtexText(
      '<mml:math><mml:mmultiscripts><mml:mi>O</mml:mi><mml:mprescripts/><mml:none/><mml:mn>17</mml:mn></mml:mmultiscripts></mml:math>',
    ),
  ).toBe(String.raw`\textsuperscript{17}O`);
  expect(
    bibtexText(
      '<mml:math><mml:msubsup><mml:mrow/><mml:mn>2</mml:mn><mml:mn>3</mml:mn></mml:msubsup></mml:math>',
    ),
  ).toBe(String.raw`\textsubscript{2}\textsuperscript{3}`);
});
