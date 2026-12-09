import { useEffect, useRef } from 'react'

const OK = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li', 'p', 'div', 'br'])
const clean = html => String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, '').replace(/<(\/?)([a-z0-9]+)[^>]*>/gi, (m, sl, t) => OK.has(t.toLowerCase()) ? `<${sl}${t.toLowerCase()}>` : '')

// A small rich editor for sticky notes: Enter makes a new line, plus bold, italic, underline, strike, bullets and numbers.
export default function StickyEditor({ html, onChange, label = 'Sticky note text' }) {
  const ref = useRef(null)
  useEffect(() => { if (ref.current) ref.current.innerHTML = clean(html) || '' }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const cmd = (c, e) => { e.preventDefault(); ref.current?.focus(); document.execCommand(c, false, null); push() }
  const push = () => { const el = ref.current; if (!el) return; onChange(clean(el.innerHTML), el.innerText) }
  const btn = (c, label, content, title) => <button type="button" key={c} className="sk-fmt" title={title} aria-label={title} onMouseDown={e => cmd(c, e)}>{content}</button>
  return (
    <div className="sk-ed">
      <div className="sk-bar" role="toolbar" aria-label="Formatting">
        {btn('bold', 'b', <b>B</b>, 'Bold')}
        {btn('italic', 'i', <i>I</i>, 'Italic')}
        {btn('underline', 'u', <u>U</u>, 'Underline')}
        {btn('strikeThrough', 's', <s>S</s>, 'Strikethrough')}
        <span className="sk-sep" />
        {btn('insertUnorderedList', 'ul', '•≡', 'Bulleted list')}
        {btn('insertOrderedList', 'ol', '1.', 'Numbered list')}
      </div>
      <div ref={ref} className="sk-text" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} data-ph="Write something…" onInput={push}
        onPaste={e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')) }} />
    </div>
  )
}
