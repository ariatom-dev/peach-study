// Math text for flashcards. No libraries.
//
// Cards are stored as plain text. Whatever can be a real Unicode symbol is converted when you type, import or save:
//   \alpha  \pi  \leq  \infty  \rightarrow        ->  α π ≤ ∞ →
//   x^2  x^{n+1}  a_1  H_2O  e^{-x}               ->  x² xⁿ⁺¹ a₁ H₂O e⁻ˣ
//   \sqrt{x}  \sqrt[3]{x}  <=  >=  !=  +-  ->     ->  √x ∛x ≤ ≥ ≠ ± →
// What cannot be plain Unicode (\frac{a}{b}, \sqrt{x+1} with a bar, big limits) stays as text and MathText draws it
// properly (stacked fractions, roots with a bar, real superscripts), so it reads well on screen and exports as LaTeX.

import { createElement as h } from 'react'

const GREEK = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ϵ', zeta: 'ζ', eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', omicron: 'ο', pi: 'π', varpi: 'ϖ', rho: 'ρ', varrho: 'ϱ', sigma: 'σ', varsigma: 'ς', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'ϕ', chi: 'χ', psi: 'ψ', omega: 'ω',
  Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ', Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω',
}
const SYM = {
  times: '×', div: '÷', pm: '±', mp: '∓', cdot: '·', ast: '∗', star: '⋆', circ: '∘', bullet: '•', oplus: '⊕', ominus: '⊖', otimes: '⊗', odot: '⊙',
  infty: '∞', partial: '∂', nabla: '∇', forall: '∀', exists: '∃', nexists: '∄', emptyset: '∅', varnothing: '∅',
  in: '∈', notin: '∉', ni: '∋', subset: '⊂', subseteq: '⊆', supset: '⊃', supseteq: '⊇', nsubseteq: '⊈', cup: '∪', cap: '∩', setminus: '∖', bigcup: '⋃', bigcap: '⋂',
  land: '∧', wedge: '∧', lor: '∨', vee: '∨', lnot: '¬', neg: '¬', implies: '⟹', Rightarrow: '⇒', Leftarrow: '⇐', rightarrow: '→', leftarrow: '←', to: '→', gets: '←', leftrightarrow: '↔', Leftrightarrow: '⇔', iff: '⇔',
  mapsto: '↦', uparrow: '↑', downarrow: '↓', longrightarrow: '⟶', longleftarrow: '⟵', rightleftharpoons: '⇌', leftrightharpoons: '⇌', nearrow: '↗', searrow: '↘',
  leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', approx: '≈', equiv: '≡', sim: '∼', simeq: '≃', cong: '≅', propto: '∝', ll: '≪', gg: '≫', doteq: '≐',
  perp: '⊥', parallel: '∥', angle: '∠', triangle: '△', square: '□', degree: '°', prime: '′', dprime: '″', mid: '∣', vdash: '⊢', models: '⊨',
  ldots: '…', dots: '…', cdots: '⋯', vdots: '⋮', ddots: '⋱',
  int: '∫', iint: '∬', iiint: '∭', oint: '∮', sum: '∑', prod: '∏', coprod: '∐',
  therefore: '∴', because: '∵', hbar: 'ℏ', ell: 'ℓ', Re: 'ℜ', Im: 'ℑ', aleph: 'ℵ', micro: 'µ', angstrom: 'Å', permil: '‰',
  lfloor: '⌊', rfloor: '⌋', lceil: '⌈', rceil: '⌉', langle: '⟨', rangle: '⟩', lbrace: '{', rbrace: '}', vert: '|', Vert: '‖', backslash: '\\',
}
export const COMMANDS = { ...GREEK, ...SYM }
const BB = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', P: 'ℙ', H: 'ℍ' }
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'log', 'ln', 'lg', 'exp', 'lim', 'limsup', 'liminf', 'max', 'min', 'sup', 'inf', 'det', 'dim', 'ker', 'deg', 'gcd', 'mod', 'arg', 'Pr'])
const FUNC_BEFORE_GREEK = new RegExp(`\\b(${[...FUNCS].join('|')})(?=[α-ωΑ-Ω])`, 'g')
const ACCENT = { vec: '⃗', hat: '̂', bar: '̄', overline: '̄', dot: '̇', ddot: '̈', tilde: '̃' }

const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '+': '⁺', '-': '⁻', '−': '⁻', '=': '⁼', '(': '⁽', ')': '⁾', a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ' }
const SUB = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎', a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' }
const UNSUP = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]))
const UNSUB = Object.fromEntries(Object.entries(SUB).map(([k, v]) => [v, k]))
const mapAll = (str, table) => { let out = ''; for (const ch of str) { if (!(ch in table)) return null; out += table[ch] } return out }

// text inside { } starting at s[i] === '{'. Returns [inner, indexAfterClosingBrace] or null.
function braceArg(s, i) {
  if (s[i] !== '{') return null
  let depth = 0
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') depth++
    else if (s[j] === '}') { depth--; if (!depth) return [s.slice(i + 1, j), j + 1] }
  }
  return null
}
const argAt = (s, i) => { let j = i; while (s[j] === ' ') j++; return braceArg(s, j) }

// ---- 1. \commands to symbols (everything that is a plain symbol)
export function symbols(input) {
  let t = String(input ?? '')
  if (!t.includes('\\') && !t.includes('$')) return t
  t = t.replace(/\\\[([\s\S]*?)\\\]/g, '$1').replace(/\\\(([\s\S]*?)\\\)/g, '$1').replace(/\$\$([\s\S]*?)\$\$/g, '$1').replace(/\$(?=\S)([^$\n]*?\S)\$(?!\d)/g, '$1')
  t = t.replace(/\\mathbb\{([A-Za-z])\}/g, (m, c) => BB[c] || c)
  t = t.replace(/\\(vec|hat|bar|overline|dot|ddot|tilde)\{([^{}])\}/g, (m, k, c) => c + ACCENT[k])
  t = t.replace(/\\(?:text|mathrm|mathbf|mathit|textbf|textit|operatorname|boldsymbol|mathcal|mathsf)\{([^{}]*)\}/g, '$1')
  t = t.replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|big|Big)(?![A-Za-z])\s*/g, '')
  t = t.replace(/\\(?:quad|qquad)(?![A-Za-z])/g, ' ').replace(/\\[,;: ]/g, ' ').replace(/\\!/g, '')
  t = t.replace(/\\([A-Za-z]+)/g, (m, name) => (name in COMMANDS ? COMMANDS[name] : FUNCS.has(name) ? name : m))
  return t.replace(FUNC_BEFORE_GREEK, '$1 ')
}

// ---- 2. \sqrt to √
function sqrtAll(s) {
  if (!s.includes('\\sqrt')) return s
  let out = ''; let i = 0
  while (i < s.length) {
    if (s.startsWith('\\sqrt', i) && !/[A-Za-z]/.test(s[i + 5] || '')) {
      let j = i + 5; let index = ''
      if (s[j] === '[') { const e = s.indexOf(']', j); if (e > 0) { index = s.slice(j + 1, e); j = e + 1 } }
      const a = argAt(s, j)
      let body = null; let end = j
      if (a) { body = sqrtAll(a[0]); end = a[1] } else { const m = /^\s*([A-Za-z0-9])/.exec(s.slice(j)); if (m) { body = m[1]; end = j + m[0].length } }
      if (body !== null) {
        const simple = /^[A-Za-z0-9α-ωΑ-Ω]$/.test(body)
        const root = index === '3' ? '∛' : index === '4' ? '∜' : index ? `${mapAll(index, SUP) ?? `^(${index})`}√` : '√'
        out += `${root}${simple ? body : `(${body})`}`; i = end; continue
      }
    }
    out += s[i]; i++
  }
  return out
}

// ---- 3. x^2, a_1, e^{-x} to real superscripts and subscripts (only when every character has one)
function scriptsToUnicode(s) {
  if (!s.includes('^') && !s.includes('_')) return s
  return s
    .replace(/(?<=\S)\^(?:\{([^{}]*)\}|([+\-−]?\d+)|([A-Za-z])(?![A-Za-z]))/g, (m, a, b, c) => { const r = mapAll(a ?? b ?? c, SUP); return r === null ? m : r })
    .replace(/(?<=\S)_(?:\{([^{}]*)\}|(\d+)|([A-Za-z])(?![A-Za-z]))/g, (m, a, b, c) => { const r = mapAll(a ?? b ?? c, SUB); return r === null ? m : r })
}

const ASCII_OPS = [[/(?<![<=])<=(?!>)/g, '≤'], [/(?<![>=-])>=/g, '≥'], [/!=(?!=)/g, '≠'], [/(?<![-<])->/g, '→'], [/\+-(?!-)/g, '±'], [/~=/g, '≈']]
const asciiOps = s => ASCII_OPS.reduce((t, [re, to]) => t.replace(re, to), s)

// Everything above, in order. Safe to call on text that has no math in it (returns it unchanged).
export function fix(input) {
  const s = String(input ?? '')
  if (!/[\\$^_<>!~+-]/.test(s)) return s
  return scriptsToUnicode(sqrtAll(symbols(asciiOps(s))))
}

// ---- Typing: convert while you type. `\alpha ` becomes α, `x^{2}` becomes x², `<=` becomes ≤.
export function liveReplace(value, caret) {
  const before = value.slice(0, caret), after = value.slice(caret)
  let m = /\\([A-Za-z]+) $/.exec(before)
  if (m && (m[1] in COMMANDS)) { const b = before.slice(0, m.index) + COMMANDS[m[1]]; return { value: b + after, caret: b.length } }
  m = /(?<=\S)(\^|_)\{([^{}]*)\}$/.exec(before)
  if (m) { const r = mapAll(m[2], m[1] === '^' ? SUP : SUB); if (r !== null) { const b = before.slice(0, m.index) + r; return { value: b + after, caret: b.length } } }
  const ops = [['<=', '≤'], ['>=', '≥'], ['!=', '≠'], ['->', '→'], ['+-', '±'], ['~=', '≈']]
  for (const [from, to] of ops) {
    if (before.endsWith(from) && !(from === '<=' && before.endsWith('<=<')) && !(from === '->' && /[-<]->$/.test(before)) && !(from === '+-' && /\+--$/.test(before))) {
      const b = before.slice(0, -from.length) + to; return { value: b + after, caret: b.length }
    }
  }
  return { value, caret }
}
// onChange helper: <input data-math="1" onChange={e => onMathInput(e, setValue)} />
export function onMathInput(e, set) {
  const el = e.target; const value = el.value
  let auto = true; try { auto = window.localStorage.getItem('ip-math-auto') !== 'off' } catch { /* default on */ }
  if (!auto) { set(value); return }
  const r = liveReplace(value, el.selectionStart ?? value.length)
  set(r.value)
  if (r.value !== value) window.requestAnimationFrame(() => { try { el.setSelectionRange(r.caret, r.caret) } catch { /* not focusable */ } })
}

// ---- Plain text (for lists, search, titles): fractions as a/b, roots as √
const FRAC = { '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/5': '⅕', '2/5': '⅖', '3/5': '⅗', '4/5': '⅘', '1/6': '⅙', '5/6': '⅚', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞' }
function fracPlain(s) {
  if (!/\\[dt]?frac/.test(s)) return s
  let out = ''; let i = 0
  while (i < s.length) {
    const m = /^\\[dt]?frac(?![A-Za-z])/.exec(s.slice(i))
    if (m) {
      const a = argAt(s, i + m[0].length); const b = a && argAt(s, a[1])
      if (a && b) {
        const n = fracPlain(a[0]), d = fracPlain(b[0]); const simple = x => /^[\p{L}\p{N}.]+$/u.test(x)
        out += FRAC[`${n}/${d}`] || `${simple(n) ? n : `(${n})`}/${simple(d) ? d : `(${d})`}`; i = b[1]; continue
      }
    }
    out += s[i]; i++
  }
  return out
}
export const plain = input => fracPlain(fix(input)).replace(/\\([_^{}])/g, '$1').replace(/(?<=\S)\^\{([^{}]*)\}/g, '^($1)').replace(/(?<=\S)_\{([^{}]*)\}/g, '_($1)')

// ---- Drawing: <MathText text="..." /> draws stacked fractions, roots with a bar and real superscripts.
function scriptAt(s, i) {
  const c = s[i]
  if ((c !== '^' && c !== '_') || i === 0 || /\s/.test(s[i - 1])) return null
  if (s[i + 1] === '{') { const a = braceArg(s, i + 1); return a ? { arg: a[0], end: a[1] } : null }
  const rest = s.slice(i + 1)
  const m = c === '^' ? /^(?:[+\-−]?\d+|[A-Za-z](?![A-Za-z]))/.exec(rest) : /^(?:\d+|[A-Za-z](?![A-Za-z]))/.exec(rest)
  return m ? { arg: m[0], end: i + 1 + m[0].length } : null
}
function build(s, kp) {
  const out = []; let buf = ''; let k = 0; let i = 0
  const key = () => `${kp}${k++}`
  const flush = () => { if (buf) { out.push(buf); buf = '' } }
  while (i < s.length) {
    const ch = s[i]
    if (ch === '\\') {
      const fm = /^\\[dt]?frac(?![A-Za-z])/.exec(s.slice(i))
      if (fm) {
        const a = argAt(s, i + fm[0].length); const b = a && argAt(s, a[1])
        if (a && b) { flush(); out.push(h('span', { key: key(), className: 'mx-frac' }, h('span', { className: 'mx-num' }, build(a[0], `${kp}n${k}`)), h('span', { className: 'mx-den' }, build(b[0], `${kp}d${k}`)))); i = b[1]; continue }
      }
      if (/^\\sqrt(?![A-Za-z])/.test(s.slice(i))) {
        let j = i + 5; let index = ''
        if (s[j] === '[') { const e = s.indexOf(']', j); if (e > 0) { index = s.slice(j + 1, e); j = e + 1 } }
        const a = argAt(s, j)
        if (a) { flush(); out.push(h('span', { key: key(), className: 'mx-sqrt' }, index ? h('sup', { className: 'mx-idx' }, index) : null, h('span', { className: 'mx-rootsign' }, '√'), h('span', { className: 'mx-rad' }, build(a[0], `${kp}r${k}`)))); i = a[1]; continue }
      }
      if (/[_^{}]/.test(s[i + 1] || '')) { buf += s[i + 1]; i += 2; continue }
      buf += ch; i++; continue
    }
    if (ch === '^' || ch === '_') {
      const first = scriptAt(s, i)
      if (first) {
        let end = first.end; let second = null
        const other = ch === '^' ? '_' : '^'
        if (s[end] === other) { const sc = scriptAt(s, end); if (sc) { second = sc; end = sc.end } }
        flush()
        const up = ch === '^' ? first : second; const down = ch === '_' ? first : second
        if (up && down) out.push(h('span', { key: key(), className: 'mx-ss' }, h('sup', null, build(up.arg, `${kp}u${k}`)), h('sub', null, build(down.arg, `${kp}b${k}`))))
        else if (up) out.push(h('sup', { key: key() }, build(up.arg, `${kp}u${k}`)))
        else out.push(h('sub', { key: key() }, build(down.arg, `${kp}b${k}`)))
        i = end; continue
      }
    }
    buf += ch; i++
  }
  flush()
  return out
}
const MATHY = /[\\^_]/
export function MathText({ text, className }) {
  const s = fix(text)
  if (!MATHY.test(s)) return className ? h('span', { className }, s) : s
  return h('span', { className: `mx ${className || ''}`.trim() }, build(s, 'm'))
}

// ---- Checking typed answers. 2x+1 and 2x-1 are different answers, so math is compared symbol for symbol.
const GREEK_NAME = Object.fromEntries(Object.entries(GREEK).filter(([k]) => !k.startsWith('var')).map(([k, v]) => [v, k.toLowerCase()]))
const canon = input => {
  let t = plain(input).toLowerCase().replace(/[α-ωΑ-Ω]/gi, c => GREEK_NAME[c] || GREEK_NAME[c.toUpperCase()] || c)
  t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻ]+/g, run => `^${[...run].map(c => UNSUP[c] ?? c).join('')}`)
  t = t.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ]+/g, run => `_${[...run].map(c => UNSUB[c] ?? c).join('')}`)
  return t.replace(/[−–—]/g, '-').replace(/[·×∗]/g, '*').replace(/÷/g, '/').replace(/\^\{([^{}]*)\}/g, '^$1').replace(/_\{([^{}]*)\}/g, '_$1').replace(/[\s$]+/g, '')
}
const isMath = s => /[=+*/^_√∑∫≤≥≠±<>∞∂∇]|\d[a-zα-ω(]|[a-zα-ω]\d|\d-[\da-z]|[a-z]-\d/.test(s)
export function matchAnswer(typed, answer, fuzzy) {
  const a = canon(typed), b = canon(answer)
  if (!a || !b) return false
  if (a === b) return true
  if (isMath(b) || isMath(a)) return false
  return fuzzy ? fuzzy(typed, answer) : false
}
export const hasMath = s => /[\\^_]|[α-ωΑ-Ω∑∫√∞≤≥≠±²³]/.test(String(s || ''))

// ---- Importing: split a pasted or loaded list into cards. Tab, "|", "::", ";" or comma separated (CSV quotes are respected).
function csvSplit(line) {
  const cells = []; let cur = ''; let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ } else if (c === '"') q = false; else cur += c }
    else if (c === '"' && !cur.trim()) { q = true; cur = '' }
    else if (c === ',') { cells.push(cur); cur = '' }
    else cur += c
  }
  cells.push(cur)
  return cells
}
export function parseCards(text, uid) {
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/)
  // 1. Labelled pairs ("Front: ... / Back: ...", "Q: ... / A: ..."), as flashcard exports and AI notebooks often write them.
  const Q = /^\s*(?:[-*\d.)]+\s*)?(?:\*\*|__)?(front|question|q|term)(?:\*\*|__)?\s*[:：]\s*(.*)$/i
  const A = /^\s*(?:[-*]+\s*)?(?:\*\*|__)?(back|answer|a|definition)(?:\*\*|__)?\s*[:：]\s*(.*)$/i
  const pairs = []; let cur = null; let into = ''
  for (const raw of lines) {
    const qm = Q.exec(raw), am = A.exec(raw)
    if (qm) { cur = { term: qm[2].trim(), def: '' }; into = 'term'; pairs.push(cur) }
    else if (am && cur) { cur.def = am[2].trim(); into = 'def' }
    else if (cur && raw.trim()) cur[into === 'def' ? 'def' : 'term'] += ` ${raw.trim()}`
  }
  const labelled = pairs.filter(c => c.term && c.def).map(c => ({ id: uid(), term: fix(c.term), definition: fix(c.def) }))
  if (labelled.length) return labelled
  // 2. Delimited lines: tab, "|", "::", ";", an em dash, or CSV. Markdown tables lose their outer pipes and divider row.
  const out = []
  for (const raw of lines) {
    let line = raw.trim(); if (!line) continue
    if (/^\|?[\s:|-]+\|?$/.test(line) && line.includes('-')) continue
    if (/^\|.*\|$/.test(line)) line = line.replace(/^\|\s*/, '').replace(/\s*\|$/, '')
    let term = '', def = '', extra = []
    const sep = /\t|\s*\|\s*|\s*::\s*|\s;\s|\s[—–]\s/.exec(line)
    if (sep && (sep[0] === '\t' || sep[0].trim() === '|')) { const parts = line.split(sep[0] === '\t' ? /\t/ : /\s*\|\s*/); term = parts[0]; def = parts[1] || ''; extra = parts.slice(2) }
    else if (sep) { term = line.slice(0, sep.index); def = line.slice(sep.index + sep[0].length) }
    else if (line.includes(',')) { const cells = csvSplit(line); if (cells.length >= 2) { const ui = cells.findIndex((c, i) => i >= 2 && /^\s*"?(https?:\/\/|data:image\/)/i.test(c)); term = cells[0]; if (ui >= 0) { def = cells.slice(1, ui).join(', '); extra = cells.slice(ui) } else def = cells.slice(1).join(', ') } }
    term = fix(term.trim().replace(/^"|"$/g, '')); def = fix(def.trim().replace(/^"|"$/g, ''))
    if (term && def) {
      const card = { id: uid(), term, definition: def }
      // More columns: a picture link, then a hint, then wrong answers (separated by ; ).
      for (const raw of extra.map(x => x.trim().replace(/^"|"$/g, '')).filter(Boolean)) {
        if (/^(https?:\/\/|data:image\/)/i.test(raw) && !card.image) card.image = raw
        else if (!card.hint) card.hint = raw.slice(0, 140)
        else card.choices = [...(card.choices || []), ...raw.split(';').map(x => x.trim()).filter(Boolean)].slice(0, 3)
      }
      out.push(card)
    }
  }
  // A header row such as "Term, Definition" is not a card.
  if (out.length && /^(terms?|front|questions?|words?)$/i.test(out[0].term) && /^(definitions?|back|answers?|meanings?)$/i.test(out[0].definition)) out.shift()
  return out
}
