/**
 * The characters a text of the family can need and a keyboard does not show:
 * Greek letters, the signs of a measure and the arrows of a scheme. Each has
 * the name LaTeX gives it, so typing `\alpha` writes α.
 */

/** A character, its name, and the command that types it. */
export interface TypedSymbol {
  /** What is typed. */
  symbol: string;
  /** Its name, for a screen reader. */
  name: string;
  /** The command, without its backslash: `alpha` for `\alpha`. */
  command: string;
}

/** A row of characters of one kind. */
export interface SymbolGroup {
  /** The kind, as the chrome catalog keys it. */
  id: 'greek' | 'greekCapitals' | 'signs' | 'arrows';
  /** The characters. */
  symbols: readonly TypedSymbol[];
}

/**
 * The characters, a kind to a row: Greek letters, the capitals that differ
 * from Latin ones, signs, then arrows. Each is drawn by the fonts a caption is
 * set in, and by the font a drawing's PDF embeds; ⇌ and ⊕ are not, so a PDF
 * would print them as an empty box.
 */
export const SYMBOL_GROUPS: readonly SymbolGroup[] = [
  {
    id: 'greek',
    symbols: [
      { symbol: 'α', name: 'alpha', command: 'alpha' },
      { symbol: 'β', name: 'beta', command: 'beta' },
      { symbol: 'γ', name: 'gamma', command: 'gamma' },
      { symbol: 'δ', name: 'delta', command: 'delta' },
      { symbol: 'ε', name: 'epsilon', command: 'epsilon' },
      { symbol: 'ζ', name: 'zeta', command: 'zeta' },
      { symbol: 'η', name: 'eta', command: 'eta' },
      { symbol: 'θ', name: 'theta', command: 'theta' },
      { symbol: 'ι', name: 'iota', command: 'iota' },
      { symbol: 'κ', name: 'kappa', command: 'kappa' },
      { symbol: 'λ', name: 'lambda', command: 'lambda' },
      { symbol: 'μ', name: 'mu', command: 'mu' },
      { symbol: 'ν', name: 'nu', command: 'nu' },
      { symbol: 'ξ', name: 'xi', command: 'xi' },
      { symbol: 'π', name: 'pi', command: 'pi' },
      { symbol: 'ρ', name: 'rho', command: 'rho' },
      { symbol: 'σ', name: 'sigma', command: 'sigma' },
      { symbol: 'τ', name: 'tau', command: 'tau' },
      { symbol: 'υ', name: 'upsilon', command: 'upsilon' },
      { symbol: 'φ', name: 'phi', command: 'phi' },
      { symbol: 'χ', name: 'chi', command: 'chi' },
      { symbol: 'ψ', name: 'psi', command: 'psi' },
      { symbol: 'ω', name: 'omega', command: 'omega' },
    ],
  },
  {
    id: 'greekCapitals',
    symbols: [
      { symbol: 'Γ', name: 'capital gamma', command: 'Gamma' },
      { symbol: 'Δ', name: 'capital delta', command: 'Delta' },
      { symbol: 'Θ', name: 'capital theta', command: 'Theta' },
      { symbol: 'Λ', name: 'capital lambda', command: 'Lambda' },
      { symbol: 'Ξ', name: 'capital xi', command: 'Xi' },
      { symbol: 'Π', name: 'capital pi', command: 'Pi' },
      { symbol: 'Σ', name: 'capital sigma', command: 'Sigma' },
      { symbol: 'Φ', name: 'capital phi', command: 'Phi' },
      { symbol: 'Ψ', name: 'capital psi', command: 'Psi' },
      { symbol: 'Ω', name: 'capital omega', command: 'Omega' },
    ],
  },
  {
    id: 'signs',
    symbols: [
      { symbol: '°', name: 'degree', command: 'degree' },
      { symbol: '±', name: 'plus or minus', command: 'pm' },
      { symbol: '×', name: 'times', command: 'times' },
      { symbol: '·', name: 'middle dot', command: 'cdot' },
      { symbol: '−', name: 'minus', command: 'minus' },
      { symbol: '≈', name: 'approximately', command: 'approx' },
      { symbol: '≠', name: 'not equal', command: 'neq' },
      { symbol: '≤', name: 'less or equal', command: 'leq' },
      { symbol: '≥', name: 'greater or equal', command: 'geq' },
      { symbol: '∞', name: 'infinity', command: 'infty' },
      { symbol: '‰', name: 'per mille', command: 'permil' },
      { symbol: 'Å', name: 'ångström', command: 'AA' },
      { symbol: '′', name: 'prime', command: 'prime' },
      { symbol: '″', name: 'double prime', command: 'dprime' },
      { symbol: '‡', name: 'double dagger', command: 'ddagger' },
      { symbol: '•', name: 'bullet', command: 'bullet' },
      { symbol: '∂', name: 'partial', command: 'partial' },
      { symbol: '√', name: 'square root', command: 'sqrt' },
    ],
  },
  {
    id: 'arrows',
    symbols: [
      { symbol: '→', name: 'right arrow', command: 'rightarrow' },
      { symbol: '←', name: 'left arrow', command: 'leftarrow' },
      { symbol: '↑', name: 'up arrow', command: 'uparrow' },
      { symbol: '↓', name: 'down arrow', command: 'downarrow' },
      { symbol: '↔', name: 'left right arrow', command: 'leftrightarrow' },
    ],
  },
];

/**
 * A command being typed, as the text before the caret ends with it: a
 * backslash, then letters. Its group `command` holds the letters.
 */
export const SYMBOL_COMMAND = /\\(?<command>[A-Za-z]+)$/;

const SYMBOL_OF_COMMAND = commandTable();

/**
 * The character a command types: α for `alpha`, ± for `pm`. The case counts:
 * `Delta` is Δ, `delta` is δ.
 * @param command - The command, without its backslash.
 * @returns The character, or `undefined` for a command the list does not hold.
 */
export function symbolOfCommand(command: string): string | undefined {
  return SYMBOL_OF_COMMAND.get(command);
}

function commandTable(): Map<string, string> {
  const table = new Map<string, string>();
  for (const group of SYMBOL_GROUPS) {
    for (const { symbol, command } of group.symbols) {
      table.set(command, symbol);
    }
  }
  return table;
}
