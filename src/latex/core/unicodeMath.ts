/**
 * The characters written as math, each paired with its LaTeX, in the format
 * of the table `latexEntry` reads: a character, or its code point as
 * U+XXXX, then the LaTeX, written inside `\ensuremath{}`.
 */

/** What the LaTeX kernel writes in math: arrows, relations, operators. */
export const KERNEL_MATH = String.raw`
  → \rightarrow  ← \leftarrow  ↔ \leftrightarrow  ↑ \uparrow  ↓ \downarrow
  ↕ \updownarrow  ⇌ \rightleftharpoons  ⇀ \rightharpoonup  ⇁ \rightharpoondown
  ↼ \leftharpoonup  ↽ \leftharpoondown  ⇒ \Rightarrow  ⇐ \Leftarrow
  ⇔ \Leftrightarrow  ⇑ \Uparrow  ⇓ \Downarrow  ⇕ \Updownarrow  ↗ \nearrow
  ↘ \searrow  ↙ \swarrow  ↖ \nwarrow  ↦ \mapsto  ↩ \hookleftarrow
  ↪ \hookrightarrow  U+27F6 \longrightarrow  U+27F5 \longleftarrow
  U+27F7 \longleftrightarrow  U+27F9 \Longrightarrow  U+27F8 \Longleftarrow
  U+27FA \Longleftrightarrow  U+27FC \longmapsto
  ≤ \leq  ≥ \geq  ≠ \neq  ≈ \approx  U+223C \sim  ≃ \simeq  ≅ \cong  ≡ \equiv
  ∝ \propto  ≪ \ll  ≫ \gg  ≺ \prec  ≻ \succ  ≐ \doteq  ≉ \not\approx
  ≢ \not\equiv  ∈ \in  ∉ \notin  ∋ \ni  ∌ \not\ni  ⊂ \subset  ⊃ \supset
  ⊆ \subseteq  ⊇ \supseteq  ⊄ \not\subset  ⊅ \not\supset  ⊥ \perp
  U+27C2 \perp  ⊤ \top  U+2225 \parallel  U+2223 \mid  ⊢ \vdash  ⊣ \dashv
  ⊨ \models  ± \pm  ∓ \mp  × \times  ÷ \div  U+22C5 \cdot  U+2217 \ast
  U+2218 \circ  U+2219 \bullet  U+2212 -  √ \surd  ∑ \sum  ∏ \prod
  ∐ \coprod  ∫ \int  ∮ \oint  ∂ \partial  ∇ \nabla  U+2206 \Delta  ∞ \infty
  ∠ \angle  ∀ \forall  ∃ \exists  ¬ \neg  ∧ \wedge  ∨ \vee  ∩ \cap  ∪ \cup
  ⊕ \oplus  ⊖ \ominus  ⊗ \otimes  ⊘ \oslash  ⊙ \odot  U+2216 \setminus
  ⋆ \star  △ \triangle  U+0127 \hbar  U+210F \hbar  ℓ \ell  ℘ \wp  ℜ \Re
  ℑ \Im  ℵ \aleph  U+27E8 \langle  U+27E9 \rangle  ⌈ \lceil  ⌉ \rceil
  ⌊ \lfloor  ⌋ \rfloor  ⋯ \cdots  ⋮ \vdots  ⋱ \ddots  U+2032 '  U+2033 ''
  U+2034 '''  U+03D1 \vartheta  U+03D2 \Upsilon  U+03D5 \phi  U+03D6 \varpi
  U+03F1 \varrho  U+03F5 \epsilon
`;

/** What `amssymb` writes in math. */
export const AMSSYMB_MATH = String.raw`
  ⇄ \rightleftarrows  ⇆ \leftrightarrows  ⇋ \leftrightharpoons
  ⇉ \rightrightarrows  ⇇ \leftleftarrows  ↺ \circlearrowleft
  ↻ \circlearrowright  ↚ \nleftarrow  ↛ \nrightarrow  ↮ \nleftrightarrow
  ⇍ \nLeftarrow  ⇏ \nRightarrow  ⇎ \nLeftrightarrow  ≲ \lesssim  ≳ \gtrsim
  U+2A7D \leqslant  U+2A7E \geqslant  ≦ \leqq  ≧ \geqq  ≜ \triangleq
  ∴ \therefore  ∵ \because  ∤ \nmid  ∦ \nparallel  ∡ \measuredangle
  ∢ \sphericalangle  ∄ \nexists  ∅ \varnothing  ∁ \complement  ≬ \between
  ≮ \nless  ≯ \ngtr  ≰ \nleq  ≱ \ngeq  ≁ \nsim  ≇ \ncong  ⊈ \nsubseteq
  ⊉ \nsupseteq  ⊊ \subsetneq  ⊋ \supsetneq  □ \square  ■ \blacksquare
  ▲ \blacktriangle  ▼ \blacktriangledown  ▽ \triangledown  ◊ \lozenge
  ⧫ \blacklozenge  U+03F0 \varkappa  U+03DD \digamma  ℕ \mathbb{N}
  ℤ \mathbb{Z}  ℚ \mathbb{Q}  ℝ \mathbb{R}  ℂ \mathbb{C}  ℙ \mathbb{P}
`;

/** The script capitals, `𝒜` to `𝒵`, as `\mathcal` writes them. */
export const SCRIPT_CAPITALS = String.raw`
  U+1D49C \mathcal{A}  U+212C \mathcal{B}  U+1D49E \mathcal{C}
  U+1D49F \mathcal{D}  U+2130 \mathcal{E}  U+2131 \mathcal{F}
  U+1D4A2 \mathcal{G}  U+210B \mathcal{H}  U+2110 \mathcal{I}
  U+1D4A5 \mathcal{J}  U+1D4A6 \mathcal{K}  U+2112 \mathcal{L}
  U+2133 \mathcal{M}  U+1D4A9 \mathcal{N}  U+1D4AA \mathcal{O}
  U+1D4AB \mathcal{P}  U+1D4AC \mathcal{Q}  U+211B \mathcal{R}
  U+1D4AE \mathcal{S}  U+1D4AF \mathcal{T}  U+1D4B0 \mathcal{U}
  U+1D4B1 \mathcal{V}  U+1D4B2 \mathcal{W}  U+1D4B3 \mathcal{X}
  U+1D4B4 \mathcal{Y}  U+1D4B5 \mathcal{Z}
`;
