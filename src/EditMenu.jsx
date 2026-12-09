import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Highlight colours are see-through, so the text stays readable on light and dark paper alike.
export const HI_COLORS = [['Yellow', 'rgba(255,213,74,.55)'], ['Green', 'rgba(110,214,140,.5)'], ['Blue', 'rgba(110,180,255,.5)'], ['Pink', 'rgba(255,128,170,.5)'], ['Orange', 'rgba(255,160,90,.55)'], ['Purple', 'rgba(170,130,255,.5)']]
const INK_LIGHT = [['Ink', '#1d1b20'], ['Red', '#d6455d'], ['Orange', '#e07a2f'], ['Green', '#2f9e6a'], ['Blue', '#3b82c4'], ['Purple', '#8b5cc6']]
const INK_DARK = [['Soft white', '#f4eef2'], ['Red', '#ff8a9d'], ['Orange', '#ffb066'], ['Green', '#6fdc9e'], ['Blue', '#7cb8ff'], ['Purple', '#c4a0ff']]
export const inkFor = dark => (dark ? INK_DARK : INK_LIGHT)
// Is the page dark? Look at the colour of the text on it (light text means a dark page).
export function isDarkPaper(el) {
  try { const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(getComputedStyle(el).color); return !!m && (0.299 * m[1] + 0.587 * m[2] + 0.114 * m[3]) > 140 } catch { return false }
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

// A small editing menu that appears right where you select text (and on right-click), so you never have to scroll back up to the toolbar.
export default function EditMenu({ editorRef, readOnly, fmt, onTask, onFlash }) {
  const [menu, setMenu] = useState(null)         // { kind: 'bar' | 'ctx', x, y, bottom }
  const [pos, setPos] = useState(null)
  const [more, setMore] = useState('')            // 'ink' | 'hi' | ''
  const box = useRef(null)
  const dark = menu && editorRef.current ? isDarkPaper(editorRef.current) : false

  const selectionInfo = () => {
    const ed = editorRef.current; const s = window.getSelection()
    if (!ed || !s || !s.rangeCount || s.isCollapsed || !ed.contains(s.anchorNode) || !ed.contains(s.focusNode)) return null
    const r = s.getRangeAt(0); let rect = r.getBoundingClientRect()
    if (!rect.width && !rect.height) { const rs = r.getClientRects(); if (rs.length) rect = rs[0]; else return null }
    return { x: rect.left + rect.width / 2, y: rect.top, bottom: rect.bottom, text: s.toString() }
  }

  useEffect(() => {
    if (readOnly) { setMenu(null); return undefined }
    let raf = 0
    const check = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const i = selectionInfo(); setMenu(cur => i ? { kind: cur && cur.kind === 'ctx' ? 'ctx' : 'bar', ...(cur && cur.kind === 'ctx' ? { x: cur.x, y: cur.y, bottom: cur.y } : i) } : (cur && cur.kind === 'bar' ? null : cur)) }) }
    const onUp = e => { if (box.current && box.current.contains(e.target)) return; if (editorRef.current && editorRef.current.contains(e.target)) { setMore(''); check() } }
    const onKey = e => { if (e.key === 'Escape') setMenu(null); else if (e.shiftKey && /Arrow|Home|End/.test(e.key)) check() }
    const onCtx = e => {
      const ed = editorRef.current; if (!ed || !ed.contains(e.target)) return
      e.preventDefault()
      const s = window.getSelection()
      if (s && s.isCollapsed) { try { s.modify('move', 'backward', 'word'); s.modify('extend', 'forward', 'word') } catch { /* selection stays as is */ } }
      setMore(''); setMenu({ kind: 'ctx', x: e.clientX, y: e.clientY, bottom: e.clientY })
    }
    const onDown = e => { if (box.current && box.current.contains(e.target)) return; setMenu(null) }
    const onMove = () => setMenu(cur => { if (!cur) return cur; if (cur.kind === 'ctx') return null; const i = selectionInfo(); return i ? { kind: 'bar', ...i } : null })
    document.addEventListener('mouseup', onUp); document.addEventListener('keyup', onKey); document.addEventListener('contextmenu', onCtx); document.addEventListener('pointerdown', onDown)
    window.addEventListener('scroll', onMove, true); window.addEventListener('resize', onMove)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('mouseup', onUp); document.removeEventListener('keyup', onKey); document.removeEventListener('contextmenu', onCtx); document.removeEventListener('pointerdown', onDown); window.removeEventListener('scroll', onMove, true); window.removeEventListener('resize', onMove) }
  }, [readOnly]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!menu || !box.current) { setPos(null); return }
    const w = box.current.offsetWidth, h = box.current.offsetHeight, vw = window.innerWidth, vh = window.innerHeight
    if (menu.kind === 'ctx') setPos({ left: clamp(menu.x, 8, vw - w - 8), top: clamp(menu.y, 8, vh - h - 8) })
    else { const above = menu.y - h - 12; setPos({ left: clamp(menu.x - w / 2, 8, vw - w - 8), top: above >= 8 ? above : Math.min(menu.bottom + 12, vh - h - 8) }) }
  }, [menu, more])

  if (!menu) return null
  const sel = window.getSelection(); const text = sel ? sel.toString().trim() : ''
  const keep = e => e.preventDefault()
  const done = () => { if (menu.kind === 'ctx') setMenu(null) }
  const run = (cmd, arg) => () => { fmt(cmd, arg); done() }
  const B = ({ t, label, on, children }) => <button type="button" className="em-btn" title={t || label} aria-label={label || t} onMouseDown={keep} onClick={on}>{children}</button>
  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) fmt('insertText', t) } catch { onFlash?.('Press Ctrl+V to paste here.') }
    setMenu(null)
  }
  const ink = inkFor(dark)

  return createPortal(
    <div ref={box} className={`em-menu ${menu.kind === 'ctx' ? 'is-ctx' : 'is-bar'}`} role="toolbar" aria-label="Edit selection" style={pos ? { left: pos.left, top: pos.top } : { left: -999, top: -999 }} onMouseDown={e => { if (!e.target.closest('input,select')) e.preventDefault() }}>
      {menu.kind === 'ctx' && <div className="em-row em-clip">
        <B label="Cut" on={() => { fmt('cut'); setMenu(null) }}>Cut</B><B label="Copy" on={() => { fmt('copy'); setMenu(null) }}>Copy</B><B label="Paste" on={paste}>Paste</B><B label="Select all" on={() => { fmt('selectAll'); setMenu(null) }}>Select all</B>
      </div>}
      <div className="em-row">
        <B label="Bold" on={run('bold')}><b>B</b></B><B label="Italic" on={run('italic')}><i>I</i></B><B label="Underline" on={run('underline')}><u>U</u></B><B label="Strikethrough" on={run('strikeThrough')}><s>S</s></B>
        <span className="em-sep" />
        <button type="button" className={`em-btn em-color ${more === 'ink' ? 'on' : ''}`} title="Text colour" aria-label="Text colour" aria-expanded={more === 'ink'} onMouseDown={keep} onClick={() => setMore(m => m === 'ink' ? '' : 'ink')}><span className="em-A">A</span><i style={{ background: ink[1][1] }} /></button>
        <button type="button" className={`em-btn em-color ${more === 'hi' ? 'on' : ''}`} title="Highlight" aria-label="Highlight" aria-expanded={more === 'hi'} onMouseDown={keep} onClick={() => setMore(m => m === 'hi' ? '' : 'hi')}><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 20 1-4 9.500-9.500 3 3L8 19l-4 1ZM13 8l3-3 3 3-3 3" /></svg><i style={{ background: HI_COLORS[0][1] }} /></button>
        <span className="em-sep" />
        <select className="em-select" aria-label="Paragraph style" value="" onChange={e => { if (e.target.value) { fmt('formatBlock', e.target.value); done() } }}><option value="">Style</option><option value="p">Normal</option><option value="h1">Title</option><option value="h2">Heading</option><option value="h3">Subheading</option><option value="blockquote">Quote</option></select>
        <B label="Bulleted list" on={run('insertUnorderedList')}>• List</B>
        <B label="Link" on={() => { const u = window.prompt('Link address (https://…)'); if (u && u.trim()) fmt('createLink', /^(https?:|mailto:)/i.test(u.trim()) ? u.trim() : `https://${u.trim()}`); done() }}>Link</B>
        <B label="Clear formatting" on={run('removeFormat')}>Clear</B>
      </div>
      {more === 'hi' && <div className="em-row em-sw" role="menu" aria-label="Highlight colour">{HI_COLORS.map(([n, c]) => <button type="button" key={c} className="em-swatch" style={{ background: c }} title={`${n} highlight`} aria-label={`${n} highlight`} onMouseDown={keep} onClick={() => { fmt('hiliteColor', c); done() }} />)}<button type="button" className="em-swatch none" title="Remove highlight" aria-label="Remove highlight" onMouseDown={keep} onClick={() => { fmt('hiliteColor', 'transparent'); done() }}>×</button></div>}
      {more === 'ink' && <div className="em-row em-sw" role="menu" aria-label="Text colour">{ink.map(([n, c]) => <button type="button" key={c} className="em-swatch" style={{ background: c }} title={n} aria-label={`${n} text`} onMouseDown={keep} onClick={() => { fmt('foreColor', c); done() }} />)}</div>}
      {menu.kind === 'ctx' && text && onTask && <div className="em-row em-actions"><button type="button" className="em-wide" onMouseDown={keep} onClick={() => { onTask(text); setMenu(null) }}>Make a task from this</button></div>}
    </div>, document.querySelector('.app-shell') || document.body)
}
