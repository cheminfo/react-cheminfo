import { isKeptLetter } from './codePoints.ts';
import { AMSSYMB_MATH, KERNEL_MATH, SCRIPT_CAPITALS } from './unicodeMath.ts';

/** How the table writes one character. */
export interface LatexEntry {
  /** The LaTeX written, or what a superscript or subscript run holds. */
  latex: string;
  /**
   * The package the LaTeX needs.
   * @default undefined — the LaTeX kernel defines it
   */
  package?: string;
  /**
   * The script it is set in: consecutive characters of one script share one
   * `\textsuperscript{}` or `\textsubscript{}`.
   * @default undefined — written where it stands
   */
  script?: LatexScript;
}

/** A character raised or lowered. */
export type LatexScript = 'superscript' | 'subscript';

/**
 * How the table writes a character, for pdflatex with `[T1]{fontenc}`.
 * @param codePoint - The character's code point.
 * @returns Its entry, or `undefined` when the table does not cover it.
 */
export function latexEntry(codePoint: number): LatexEntry | undefined {
  entries ??= buildEntries();
  return entries.get(codePoint);
}

/**
 * The LaTeX accent command a combining mark is written with.
 * @param codePoint - The mark's code point.
 * @returns The command, `\'` for U+0301, or `undefined` when LaTeX has none.
 */
export function accentCommand(codePoint: number): string | undefined {
  accents ??= new Map(readPairs(ACCENTS));
  return accents.get(codePoint);
}

// Each group pairs a character with its LaTeX. A character that reads like
// another, or not at all, is written as its code point, U+XXXX, and a token
// such as 1/7 is a vulgar fraction.
const KERNEL_TEXT = String.raw`
  U+00A0 ~  U+2009 \,  U+202F \,  U+2006 \,  U+2002 \enskip  U+2003 \quad
  U+3000 \quad  U+2004 \hspace{0.333em}  U+2005 \hspace{0.25em}
  U+200A \hspace{0.1em}  U+205F \hspace{0.222em}  U+2007 \phantom{0}
  U+2008 \phantom{.}  U+00AD \-  U+200C {}
  U+2010 -  U+2011 \mbox{-}  U+2012 --  U+2013 --  U+2014 ---  U+2015 ---
  U+2019 '  U+201D ''  U+02BC '  U+201A \quotesinglbase  U+201E \quotedblbase
  « \guillemetleft  » \guillemetright  ‹ \guilsinglleft  › \guilsinglright
  ¡ \textexclamdown  ¿ \textquestiondown  … \ldots  U+2022 \textbullet
  ◦ \textopenbullet  † \textdagger  ‡ \textdaggerdbl  § \S  ¶ \P
  © \textcopyright  ® \textregistered  ™ \texttrademark  ℠ \textservicemark
  ℗ \textcircledP  ¦ \textbrokenbar  U+2016 \textbardbl  ‽ \textinterrobang
  ※ \textreferencemark  № \textnumero  ℮ \textestimated  ℞ \textrecipe
  ◯ \textbigcircle  ♪ \textmusicalnote  U+2329 \textlangle  U+232A \textrangle
  U+3008 \textlangle  U+3009 \textrangle
  U+00AA \textordfeminine  U+00BA \textordmasculine  U+00A8 \textasciidieresis
  U+00AF \textasciimacron  U+00B4 \textasciiacute  U+02C7 \textasciicaron
  U+02D8 \textasciibreve  U+02DD \textacutedbl  U+02C6 \textasciicircum
  U+02DC \textasciitilde  U+00B8 \c{}  U+00B0 \textdegree  ℃ \textcelsius
  U+2109 \textdegree{}F  ‰ \textperthousand  ‱ \textpertenthousand
  U+00B5 \textmu  U+2126 \textohm  ℧ \textmho  U+212B \AA  U+212A K
  U+00B7 \textperiodcentered  U+2044 \textfractionsolidus  U+2215 /
  ½ \textonehalf  ¼ \textonequarter  ¾ \textthreequarters  ⅐ 1/7  ⅑ 1/9
  ⅒ 1/10  ⅓ 1/3  ⅔ 2/3  ⅕ 1/5  ⅖ 2/5  ⅗ 3/5  ⅘ 4/5  ⅙ 1/6  ⅚ 5/6  ⅛ 1/8
  ⅜ 3/8  ⅝ 5/8  ⅞ 7/8  € \texteuro  £ \pounds  ¥ \textyen  ¢ \textcent
  ¤ \textcurrency  ƒ \textflorin  ₩ \textwon  ₫ \textdong  ₱ \textpeso
  U+20A4 \textlira  ₦ \textnaira  ₡ \textcolonmonetary  ฿ \textbaht
  ₲ \textguarani  U+0149 {'}n  U+013F L\textperiodcentered
  U+0140 l\textperiodcentered  U+0237 \j  U+1E9E \SS  U+FB00 ff  U+FB01 fi
  U+FB02 fl  U+FB03 ffi  U+FB04 ffl  U+FB06 st
`;

const GREEK = String.raw`
  α \textalpha  β \textbeta  γ \textgamma  δ \textdelta  ε \textepsilon
  ζ \textzeta  η \texteta  θ \texttheta  ι \textiota  κ \textkappa
  λ \textlambda  μ \textmugreek  ν \textnu  ξ \textxi  ο \textomikron
  π \textpi  ρ \textrho  ς \textvarsigma  σ \textsigma  τ \texttau
  υ \textupsilon  φ \textphi  χ \textchi  ψ \textpsi  ω \textomega
  U+0391 \textAlpha  U+0392 \textBeta  U+0393 \textGamma  U+0394 \textDelta
  U+0395 \textEpsilon  U+0396 \textZeta  U+0397 \textEta  U+0398 \textTheta
  U+0399 \textIota  U+039A \textKappa  U+039B \textLambda  U+039C \textMu
  U+039D \textNu  U+039E \textXi  U+039F \textOmikron  U+03A0 \textPi
  U+03A1 \textRho  U+03A3 \textSigma  U+03A4 \textTau  U+03A5 \textUpsilon
  U+03A6 \textPhi  U+03A7 \textChi  U+03A8 \textPsi  U+03A9 \textOmega
`;

const SUPERSCRIPTS = String.raw`
  ⁰ 0  ¹ 1  ² 2  ³ 3  ⁴ 4  ⁵ 5  ⁶ 6  ⁷ 7  ⁸ 8  ⁹ 9  ⁺ +  ⁻ \textminus  ⁼ =
  ⁽ (  ⁾ )  ⁱ i  ⁿ n
`;

const SUBSCRIPTS = String.raw`
  ₀ 0  ₁ 1  ₂ 2  ₃ 3  ₄ 4  ₅ 5  ₆ 6  ₇ 7  ₈ 8  ₉ 9  ₊ +  ₋ \textminus  ₌ =
  ₍ (  ₎ )  ₐ a  ₑ e  ₒ o  ₓ x  ₕ h  ₖ k  ₗ l  ₘ m  ₙ n  ₚ p  ₛ s  ₜ t
  ᵢ i  ᵣ r  ᵤ u  ᵥ v  ⱼ j
`;

const PIFONT_TEXT = String.raw`
  U+2714 \ding{52}  U+2715 \ding{53}  U+2716 \ding{54}  U+2717 \ding{55}
  U+2718 \ding{56}  ● \ding{108}  ◆ \ding{117}
`;

interface LatexGroup {
  /** Pairs of a character and the LaTeX it is written as. */
  pairs: string;
  /**
   * Whether the LaTeX is math, written inside `\ensuremath{}`.
   * @default false
   */
  math?: boolean;
  /**
   * The package the group's LaTeX needs.
   * @default undefined — the LaTeX kernel defines it
   */
  package?: string;
  /**
   * The script the group's characters are set in.
   * @default undefined — written where they stand
   */
  script?: LatexScript;
}

const GROUPS: readonly LatexGroup[] = [
  { pairs: KERNEL_TEXT },
  { pairs: 'U+2018 ` U+201C ``' },
  { pairs: KERNEL_MATH, math: true },
  { pairs: SCRIPT_CAPITALS, math: true },
  { pairs: AMSSYMB_MATH, math: true, package: 'amssymb' },
  { pairs: String.raw`U+2713 \checkmark`, package: 'amssymb' },
  { pairs: String.raw`∬ \iint  ∭ \iiint`, math: true, package: 'amsmath' },
  { pairs: PIFONT_TEXT, package: 'pifont' },
  { pairs: GREEK, package: 'textgreek' },
  { pairs: SUPERSCRIPTS, script: 'superscript' },
  { pairs: SUBSCRIPTS, script: 'subscript' },
];

const ACCENTS = String.raw`
  U+0300 \`  U+0301 \'  U+0302 \^  U+0303 \~  U+0304 \=  U+0306 \u  U+0307 \.
  U+0308 \"  U+030A \r  U+030B \H  U+030C \v  U+0323 \d  U+0326 \textcommabelow
  U+0327 \c  U+0328 \k  U+0331 \b
`;

const FRACTION = /^(?<numerator>\d+)\/(?<denominator>\d+)$/;
const FRACTION_LATEX = String.raw`\textsuperscript{$<numerator>}\textfractionsolidus\textsubscript{$<denominator>}`;

let entries: Map<number, LatexEntry> | undefined;
let accents: Map<number, string> | undefined;

function buildEntries(): Map<number, LatexEntry> {
  const table = new Map<number, LatexEntry>();
  for (const group of GROUPS) {
    for (const [codePoint, token] of readPairs(group.pairs)) {
      // A look-alike typed for the character meant must not slip in.
      if (
        Number.isNaN(codePoint) ||
        codePoint < 0x80 ||
        isKeptLetter(codePoint) ||
        table.has(codePoint)
      ) {
        throw new Error(`Misplaced LaTeX entry U+${codePoint.toString(16)}`);
      }
      const latex = token.replace(FRACTION, FRACTION_LATEX);
      table.set(codePoint, {
        latex: group.math
          ? String.raw`\ensuremath{${latex}}`
          : closeControlWord(latex),
        package: group.package,
        script: group.script,
      });
    }
  }
  return table;
}

function readPairs(pairs: string): Array<[number, string]> {
  const tokens = pairs.trim().split(/\s+/);
  if (tokens.length % 2 !== 0) throw new Error(`Unpaired LaTeX: ${pairs}`);
  const read: Array<[number, string]> = [];
  for (let index = 0; index < tokens.length; index += 2) {
    read.push([codePointOf(tokens[index] ?? ''), tokens[index + 1] ?? '']);
  }
  return read;
}

function codePointOf(token: string): number {
  if (token.startsWith('U+')) return Number.parseInt(token.slice(2), 16);
  const codePoint = token.codePointAt(0) ?? 0;
  if (String.fromCodePoint(codePoint) !== token) {
    throw new Error(`Not one character: ${token}`);
  }
  return codePoint;
}

// A control word read in front of a letter would swallow it.
function closeControlWord(latex: string): string {
  return /\\[a-z]+$/i.test(latex) ? `${latex}{}` : latex;
}
