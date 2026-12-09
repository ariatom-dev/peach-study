import { useEffect, useRef, useState } from 'react'
import { buzz } from './lib.js'

// A symbol pad for any text field marked data-math="1". Tap a symbol and it lands where your cursor was.
// Templates use | to show where the cursor goes afterwards. Typing shortcuts also work: \alpha then space, x^2, <=, >=, ->.

let lastField = null
if (typeof document !== 'undefined') {
  document.addEventListener('focusin', e => { const t = e.target; if (t && t.dataset && t.dataset.math !== undefined) lastField = t })
}

const T = (l, t, tip) => ({ l, t, tip })
const GROUPS = [
  ['Basic', ['±', '∓', '×', '÷', '·', '=', '≠', '≈', '≡', '≤', '≥', '<', '>', '≪', '≫', '∝', '°', '%', '‰', '′', '″', '∞', '∴', '∵', '|', '‖', '⌊', '⌋', '⌈', '⌉', '⟨', '⟩', '…']],
  ['Powers', [T('x²', '²', 'squared'), T('x³', '³', 'cubed'), T('xⁿ', 'ⁿ'), T('x⁻¹', '⁻¹'), T('x⁺', '⁺'), T('x₀', '₀'), T('x₁', '₁'), T('x₂', '₂'), T('xₙ', 'ₙ'), T('x^{ }', '^{|}', 'any power'), T('x_{ }', '_{|}', 'any subscript'),
    T('a/b', '\\frac{|}{}', 'fraction'), T('√', '√(|)', 'square root'), T('∛', '∛(|)', 'cube root'), T('ⁿ√', '\\sqrt[n]{|}', 'nth root'), T('½', '½'), T('⅓', '⅓'), T('¼', '¼'), T('¾', '¾'), T('(', '('), T(')', ')'), T('[ ]', '[|]'), T('{ }', '{|}')]],
  ['Greek', ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π', 'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω', 'Γ', 'Δ', 'Θ', 'Λ', 'Ξ', 'Π', 'Σ', 'Φ', 'Ψ', 'Ω', 'ϵ', 'ϑ', 'ϕ', 'ς']],
  ['Calculus', ['∫', '∬', '∭', '∮', '∂', '∇', '∑', '∏', 'Δ', T('∫ₐᵇ', '∫_{a}^{b}', 'definite integral'), T('∑ᵢ₌₁ⁿ', '∑_{i=1}^{n}', 'sum'), T('lim', 'lim_{x→|}', 'limit'), T('d/dx', '\\frac{d}{dx}', 'derivative'), T('∂/∂x', '\\frac{∂}{∂x}', 'partial'), T('f′', '′'), T('f″', '″'), T('dx', 'dx'), T('→', '→'), T('∞', '∞')]],
  ['Logic', ['∈', '∉', '∋', '⊂', '⊃', '⊆', '⊇', '∪', '∩', '∖', '∅', '∀', '∃', '∄', '∧', '∨', '¬', '⊕', '⊗', '⇒', '⇔', '⊢', '⊨', 'ℕ', 'ℤ', 'ℚ', 'ℝ', 'ℂ', '∣', '∴', '∵']],
  ['Geometry', ['∠', '⊥', '∥', '△', '□', '○', '≅', '∼', '°', 'π', '∘', 'θ', 'sin', 'cos', 'tan', 'sin⁻¹', 'cos⁻¹', 'tan⁻¹', 'log', 'ln', 'v⃗', 'x̂', 'x̄', 'ẋ']],
  ['Arrows', ['→', '←', '↑', '↓', '↔', '⇒', '⇐', '⇔', '↦', '⇌', '⟶', '⟵', '↗', '↘']],
  ['Science', ['°', '°C', '°F', 'µ', 'Å', 'ℏ', 'ℓ', 'Ω', 'Δ', '⇌', '→', '↑', '↓', '±', '⁺', '⁻', '²⁺', '³⁺', '²⁻', '₂', '₃', '₄', '·', '‰', '∝', 'λ', 'ν', 'ρ']],
]

// Put text into a field the React way (so onChange runs), then put the cursor back.
function insertInto(el, text) {
  const caretAt = text.indexOf('|')
  const clean = caretAt >= 0 ? text.replace('|', '') : text
  const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s
  const picked = el.value.slice(s, e)
  const withSel = caretAt >= 0 && picked ? clean.slice(0, caretAt) + picked + clean.slice(caretAt) : clean
  const next = el.value.slice(0, s) + withSel + el.value.slice(e)
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set
  if (setter) setter.call(el, next); else el.value = next
  el.dispatchEvent(new Event('input', { bubbles: true }))
  const pos = s + (caretAt >= 0 ? caretAt + picked.length : withSel.length)
  el.focus()
  try { el.setSelectionRange(pos, pos) } catch { /* not a text field */ }
}

export default function MathPad({ label = 'Symbols', startOpen = false }) {
  const [open, setOpen] = useState(startOpen)
  const [tab, setTab] = useState(0)
  const [auto, setAuto] = useState(() => { try { return window.localStorage.getItem('ip-math-auto') !== 'off' } catch { return true } })
  const [note, setNote] = useState('')
  const box = useRef(null)
  useEffect(() => { if (!note) return undefined; const id = window.setTimeout(() => setNote(''), 2200); return () => window.clearTimeout(id) }, [note])

  const put = item => {
    const text = typeof item === 'string' ? item : item.t
    const el = lastField && document.contains(lastField) ? lastField : null
    if (!el) { setNote('Tap the field you want to type in first.'); return }
    insertInto(el, text); buzz(5)
  }
  const toggleAuto = () => { const v = !auto; setAuto(v); try { window.localStorage.setItem('ip-math-auto', v ? 'on' : 'off') } catch { /* optional */ } }
  const hold = e => e.preventDefault()                        // keep the cursor in the field while you tap

  return (
    <div className="mp" ref={box}>
      <button type="button" className={`mp-toggle ${open ? 'on' : ''}`} aria-expanded={open} onMouseDown={hold} onClick={() => setOpen(o => !o)}><b aria-hidden="true">Σ</b> {label}</button>
      {open && (
        <div className="mp-panel" onMouseDown={hold}>
          <div className="mp-tabs" role="tablist" aria-label="Symbol groups">
            {GROUPS.map(([name], i) => <button type="button" role="tab" aria-selected={tab === i} key={name} className={tab === i ? 'on' : ''} onClick={() => setTab(i)}>{name}</button>)}
          </div>
          <div className="mp-grid" role="group" aria-label={GROUPS[tab][0]}>
            {GROUPS[tab][1].map((item, i) => {
              const l = typeof item === 'string' ? item : item.l
              return <button type="button" key={`${l}${i}`} title={typeof item === 'string' ? undefined : item.tip} aria-label={typeof item === 'string' ? `Insert ${item}` : `Insert ${item.tip || item.l}`} onClick={() => put(item)}>{l}</button>
            })}
          </div>
          <div className="mp-foot">
            <label className="mp-auto"><input type="checkbox" checked={auto} onChange={toggleAuto} /> Convert as I type</label>
            <span className="mp-tip">{note || 'Shortcuts: \\alpha then space, x^2, a_1, <=, >=, ->. Pasted LaTeX is converted too.'}</span>
          </div>
        </div>
      )}
    </div>
  )
}
