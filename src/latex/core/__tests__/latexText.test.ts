import { expect, test } from 'vitest';

import { latexText, latexUrl } from '../latexText.ts';

test('the ten specials and < > | " are escaped', () => {
  expect(latexText(String.raw`# $ % & _ { } ~ ^ \ < > | "`)).toBe(
    String.raw`\# \$ \% \& \_ \{ \} \textasciitilde{} \textasciicircum{} \textbackslash{} \textless{} \textgreater{} \textbar{} \textquotedbl{}`,
  );
});

test('a ligature nobody typed is kept apart', () => {
  expect(latexText("a--b---c ,,d !`e ?`f ''g ``h")).toBe(
    "a-{}-b-{}-{}-c ,{},d !{}`e ?{}`f '{}'g `{}`h",
  );
});

test('a ligature is kept apart across mapped characters', () => {
  expect(latexText("a-\u2013-b \u2010- !\u2018 \u2019\u2019 \u201D'")).toBe(
    "a-{}--{}-b -{}- !{}` '{}' ''{}'",
  );
});

test('the letters of Latin-1 and Latin Extended-A stay UTF-8', () => {
  const text = 'Ångström, café, Dvořák, Łódź, Straße, Œuvre, ŋ';

  expect(latexText(text)).toBe(text);
});

test('the letters T1 cannot set are mapped or reported', () => {
  const unknown = new Set<string>();

  expect(latexText('× ÷ \u0149 \u0127 \u013F\u0140', { unknown })).toBe(
    String.raw`\ensuremath{\times} \ensuremath{\div} {'}n \ensuremath{\hbar} L\textperiodcentered{}l\textperiodcentered{}`,
  );
  expect(latexText('\u0138\u0126\u0166\u0167\u017F', { unknown })).toBe(
    '\u0138\u0126\u0166\u0167\u017F',
  );
  expect(unknown).toStrictEqual(
    new Set(['\u0138', '\u0126', '\u0166', '\u0167', '\u017F']),
  );
});

test('Greek letters take textgreek', () => {
  const packages = new Set<string>();
  const capitals = characters(0x391, 0x3a1) + characters(0x3a3, 0x3a9);

  expect(latexText(characters(0x3b1, 0x3c9), { packages })).toBe(
    String.raw`\textalpha{}\textbeta{}\textgamma{}\textdelta{}\textepsilon{}\textzeta{}\texteta{}\texttheta{}\textiota{}\textkappa{}\textlambda{}\textmugreek{}\textnu{}\textxi{}\textomikron{}\textpi{}\textrho{}\textvarsigma{}\textsigma{}\texttau{}\textupsilon{}\textphi{}\textchi{}\textpsi{}\textomega{}`,
  );
  expect(latexText(capitals, { packages })).toBe(
    String.raw`\textAlpha{}\textBeta{}\textGamma{}\textDelta{}\textEpsilon{}\textZeta{}\textEta{}\textTheta{}\textIota{}\textKappa{}\textLambda{}\textMu{}\textNu{}\textXi{}\textOmikron{}\textPi{}\textRho{}\textSigma{}\textTau{}\textUpsilon{}\textPhi{}\textChi{}\textPsi{}\textOmega{}`,
  );
  expect(packages).toStrictEqual(new Set(['textgreek']));
});

test('the micro sign is a text symbol, not a Greek letter', () => {
  const packages = new Set<string>();

  expect(latexText('5\u00A0\u00B5m', { packages })).toBe(
    String.raw`5~\textmu{}m`,
  );
  expect(packages).toStrictEqual(new Set());
});

test('a run of superscripts or subscripts shares one command', () => {
  expect(latexText('H₂O, SO₄²⁻, m², 10⁻³ s, x⁽ⁿ⁾, aᵢⱼ, ¹⁴C')).toBe(
    String.raw`H\textsubscript{2}O, SO\textsubscript{4}\textsuperscript{2\textminus{}}, m\textsuperscript{2}, 10\textsuperscript{\textminus{}3} s, x\textsuperscript{(n)}, a\textsubscript{ij}, \textsuperscript{14}C`,
  );
});

test('every superscript and subscript of the table', () => {
  expect(latexText('⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁱⁿ')).toBe(
    String.raw`\textsuperscript{0123456789+\textminus{}=()in}`,
  );
  expect(latexText('₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢᵣᵤᵥⱼ')).toBe(
    String.raw`\textsubscript{0123456789+\textminus{}=()aeoxhklmnpstiruvj}`,
  );
});

test('arrows are math', () => {
  const packages = new Set<string>();

  expect(latexText('A → B ⇌ C ← ↔ ↑ ↓ ⇒ \u27F6', { packages })).toBe(
    String.raw`A \ensuremath{\rightarrow} B \ensuremath{\rightleftharpoons} C \ensuremath{\leftarrow} \ensuremath{\leftrightarrow} \ensuremath{\uparrow} \ensuremath{\downarrow} \ensuremath{\Rightarrow} \ensuremath{\longrightarrow}`,
  );
  expect(packages).toStrictEqual(new Set());
  expect(latexText('A ⇄ B', { packages })).toBe(
    String.raw`A \ensuremath{\rightleftarrows} B`,
  );
  expect(packages).toStrictEqual(new Set(['amssymb']));
});

test('relations, operators and units', () => {
  const text =
    '≤ ≥ ≠ ≈ \u223C ≡ ∝ ∞ ± ∓ × ÷ \u00B7 \u22C5 \u2212 √ \u2211 ∫ ∂ ∇ \u2206 ∈ ∉ ⊂ ⊥ \u2225 ∠ \u00B0 \u2032 \u2033 ‰ ℃ \u212B ℓ \u0127';
  const packages = new Set<string>();

  expect(latexText(text, { packages })).toBe(
    String.raw`\ensuremath{\leq} \ensuremath{\geq} \ensuremath{\neq} \ensuremath{\approx} \ensuremath{\sim} \ensuremath{\equiv} \ensuremath{\propto} \ensuremath{\infty} \ensuremath{\pm} \ensuremath{\mp} \ensuremath{\times} \ensuremath{\div} \textperiodcentered{} \ensuremath{\cdot} \ensuremath{-} \ensuremath{\surd} \ensuremath{\sum} \ensuremath{\int} \ensuremath{\partial} \ensuremath{\nabla} \ensuremath{\Delta} \ensuremath{\in} \ensuremath{\notin} \ensuremath{\subset} \ensuremath{\perp} \ensuremath{\parallel} \ensuremath{\angle} \textdegree{} \ensuremath{'} \ensuremath{''} \textperthousand{} \textcelsius{} \AA{} \ensuremath{\ell} \ensuremath{\hbar}`,
  );
  expect(packages).toStrictEqual(new Set());
});

test('symbols of amssymb and amsmath name their package', () => {
  const packages = new Set<string>();

  expect(latexText('\u2205 ∴ \u2A7D ℝ ≲ ∬', { packages })).toBe(
    String.raw`\ensuremath{\varnothing} \ensuremath{\therefore} \ensuremath{\leqslant} \ensuremath{\mathbb{R}} \ensuremath{\lesssim} \ensuremath{\iint}`,
  );
  expect(packages).toStrictEqual(new Set(['amsmath', 'amssymb']));
});

test('spaces become their LaTeX, and zero-width characters go', () => {
  const text = '10\u00A0mg 1\u2009000 5\u202FK a\u2002b a\u2003b co\u00ADop';

  expect(latexText(text)).toBe(
    String.raw`10~mg 1\,000 5\,K a\enskip{}b a\quad{}b co\-op`,
  );
  expect(latexText('a\u200Bb\u2060c\uFEFFd\u200De\u200Ff')).toBe('abcdef');
  expect(latexText('f\u200Ci')).toBe('f{}i');
});

test('dashes, quotes and text symbols', () => {
  expect(latexText('1\u20132 a\u2014b \u2018a\u2019 \u201Cb\u201D')).toBe(
    "1--2 a---b `a' ``b''",
  );
  expect(latexText('x\u2011y')).toBe(String.raw`x\mbox{-}y`);
  expect(latexText('\u201Ec\u201D')).toBe(String.raw`\quotedblbase{}c''`);
  expect(latexText('«d» … \u2022 † ‡ § ¶ © ® ™')).toBe(
    String.raw`\guillemetleft{}d\guillemetright{} \ldots{} \textbullet{} \textdagger{} \textdaggerdbl{} \S{} \P{} \textcopyright{} \textregistered{} \texttrademark{}`,
  );
  expect(latexText('€ £ ¥ ¢')).toBe(
    String.raw`\texteuro{} \pounds{} \textyen{} \textcent{}`,
  );
});

test('vulgar fractions', () => {
  expect(latexText('½ ¼ ¾ ⅓ ⅞')).toBe(
    String.raw`\textonehalf{} \textonequarter{} \textthreequarters{} \textsuperscript{1}\textfractionsolidus\textsubscript{3} \textsuperscript{7}\textfractionsolidus\textsubscript{8}`,
  );
});

test('check marks and dings take amssymb or pifont', () => {
  const packages = new Set<string>();

  expect(latexText('\u2713 \u2717 \u2714 \u25CF', { packages })).toBe(
    String.raw`\checkmark{} \ding{55} \ding{52} \ding{108}`,
  );
  expect(packages).toStrictEqual(new Set(['amssymb', 'pifont']));
});

test('a character the table does not cover is kept and reported', () => {
  const unknown = new Set<string>();
  const text = '\u2605 \u4E2D \u{1D4B6} \u0411';

  expect(latexText(text, { unknown })).toBe(text);
  expect(unknown).toStrictEqual(
    new Set(['\u2605', '\u4E2D', '\u{1D4B6}', '\u0411']),
  );
});

test('a combining mark is composed, or written as an accent', () => {
  const unknown = new Set<string>();
  const text = 'e\u0301 s\u0326 \u01CE \u1EA5 \u01D0 q\u0307 \u1EA3';

  expect(latexText(text, { unknown })).toBe(
    String.raw`é \textcommabelow{s} \v{a} \'{\^{a}} \v{\i} \.{q} ả`,
  );
  expect(unknown).toStrictEqual(new Set(['\u1EA3']));
  expect(latexText('1\u0301')).toBe(String.raw`\ensuremath{\acute{\mbox{1}}}`);
});

test('a combining mark with nothing before it is kept and reported', () => {
  const unknown = new Set<string>();

  expect(latexText('\u0301a', { unknown })).toBe('\u0301a');
  expect(unknown).toStrictEqual(new Set(['\u0301']));
});

test('an i or a j under a mark set below keeps its dot, and a mark composes a symbol', () => {
  expect(latexText('i\u0323 j\u0328 =\u0338')).toBe(
    String.raw`\d{i} \k{j} \ensuremath{\neq}`,
  );
});

test('a character canonically equal to one the table covers is written as that one', () => {
  const unknown = new Set<string>();
  const text = 'a\u2000b\u2001c\u037E d\u0387e \u1FFD';

  expect(latexText(text, { unknown })).toBe(
    String.raw`a\enskip{}b\quad{}c; d\textperiodcentered{}e \textasciiacute{}`,
  );
  expect(unknown).toStrictEqual(new Set());
  expect(latexText('10\u00A0\u2126')).toBe(String.raw`10~\textohm{}`);
});

test('controls, joiners, variation selectors and lone surrogates are dropped', () => {
  expect(latexText('a\u0007b\u0000c\u0085d\u200De')).toBe('abc\nde');
  expect(latexText('\u2714\uFE0F')).toBe(String.raw`\ding{52}`);
  expect(latexText('a\uD800b\uDC00')).toBe('ab');
});

test('line ends become line feeds, and tabs stay', () => {
  expect(latexText('a\r\nb\rc\nd\te')).toBe('a\nb\nc\nd\te');
  expect(latexText('a\u2028b\u2029c\vd\fe\u0085f')).toBe('a\nb\nc\nd\ne\nf');
});

test('a URL is escaped for hyperref, inside any argument', () => {
  expect(latexUrl('https://example.org/a b?x=1&y=%20#top')).toBe(
    String.raw`https://example.org/a\%20b?x=1&y=\%20\#top`,
  );
  expect(latexUrl(String.raw`https://example.org/{a}\b^c~d_e`)).toBe(
    String.raw`https://example.org/\%7Ba\%7D\%5Cb\%5Ec~d_e`,
  );
  expect(latexUrl('https://example.org/café')).toBe(
    String.raw`https://example.org/caf\%C3\%A9`,
  );
  expect(latexUrl('a\tb\u{1F600}c\uD800d')).toBe(
    String.raw`a\%09b\%F0\%9F\%98\%80cd`,
  );
});

const UNIT =
  'SO₄²⁻ in H₂O at 25\u00A0\u00B0C: \u0394G = \u22123.2 kJ, α → β ≤ 50 % & x_1 \u2014 it\u2019s café \u2605 ';
const UNIT_LATEX = String.raw`SO\textsubscript{4}\textsuperscript{2\textminus{}} in H\textsubscript{2}O at 25~\textdegree{}C: \textDelta{}G = \ensuremath{-}3.2 kJ, \textalpha{} \ensuremath{\rightarrow} \textbeta{} \ensuremath{\leq} 50 \% \& x\_1 --- it's café ★ `;

test('a text of 200 kB is escaped in well under a second', () => {
  const text = UNIT.repeat(3000);
  const packages = new Set<string>();
  const unknown = new Set<string>();
  const start = performance.now();

  const latex = latexText(text, { packages, unknown });

  expect(performance.now() - start).toBeLessThan(1000);
  expect(text).toHaveLength(210_000);
  expect(latex).toBe(UNIT_LATEX.repeat(3000));
  expect(packages).toStrictEqual(new Set(['textgreek']));
  expect(unknown).toStrictEqual(new Set(['\u2605']));
});

function characters(first: number, last: number): string {
  let text = '';
  for (let codePoint = first; codePoint <= last; codePoint++) {
    text += String.fromCodePoint(codePoint);
  }
  return text;
}
