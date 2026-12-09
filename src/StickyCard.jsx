import { useEffect, useRef, useState } from 'react'
import StickyEditor from './StickyEditor.jsx'
import Glyph from './Glyph.jsx'
import { notePinned, userTags } from './lib.js'

// One sticky note. It is only as tall as its text; long notes are tucked behind "Show more".
const MAXH = 190
const ago = ts => {
  const d = new Date(ts || Date.now()); const t = new Date()
  return d.toDateString() === t.toDateString() ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function StickyCard({ d, color, colors, onText, onColor, onPin, onTask, onDelete }) {
  const [open, setOpen] = useState(false)
  const [over, setOver] = useState(false)
  const [full, setFull] = useState(0)
  const [pick, setPick] = useState(false)
  const body = useRef(null); const card = useRef(null)
  useEffect(() => {
    const el = body.current; const inner = el?.firstElementChild; if (!el || !inner) return undefined
    const check = () => { const h = inner.scrollHeight || inner.offsetHeight || 0; setFull(h); setOver(h > MAXH + 8) }
    check()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null
    ro?.observe(inner)
    return () => ro?.disconnect()
  }, [])
  useEffect(() => {
    if (!pick) return undefined
    const off = e => { if (!card.current?.contains(e.target)) setPick(false) }
    const key = e => { if (e.key === 'Escape') setPick(false) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', key) }
  }, [pick])
  const pinned = notePinned(d); const tags = userTags(d).slice(0, 2)
  const clipped = over && !open
  return (
    <div ref={card} className={`sk-card ${pick ? 'menu-open' : ''} ${clipped ? 'is-clipped' : ''}`} data-c={color} onFocusCapture={e => { if (e.target.closest?.('.sk-text')) setOpen(true) }}>
      <div className="sk-body" ref={body} style={over ? { maxHeight: open ? full + 8 : MAXH } : undefined}>
        <StickyEditor html={d.body} onChange={onText} />
      </div>
      {over && <button type="button" className="sk-more" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Show less' : 'Show more'}</button>}
      <div className="sk-foot">
        <span className="sk-labels">
          {pinned && <i className="t-chip sk-pinned"><Glyph name="star" size={11} /> Pinned</i>}
          {tags.map(t => <i className="t-chip tag" key={t}>#{t}</i>)}
          <time>{ago(d.updatedAt)}</time>
        </span>
        <span className="sk-tools">
          <button type="button" className={pick ? 'on' : ''} aria-haspopup="true" aria-expanded={pick} aria-label="Change color" title="Color" onClick={() => setPick(v => !v)}><Glyph name="palette" size={16} /></button>
          <button type="button" className={pinned ? 'on' : ''} aria-pressed={pinned} aria-label={pinned ? 'Unpin' : 'Pin to top'} title={pinned ? 'Unpin' : 'Pin to top'} onClick={onPin}><Glyph name="star" size={16} /></button>
          <button type="button" aria-label="Make a task from this note" title="Make a task" onClick={onTask}><Glyph name="check" size={16} /></button>
          <button type="button" className="sk-del" aria-label="Delete note" title="Delete (you can undo)" onClick={onDelete}><Glyph name="trash" size={16} /></button>
        </span>
      </div>
      {pick && <div className="sk-colors" role="group" aria-label="Note color">
        {['plain', ...colors].map(c => <button type="button" key={c} data-c={c} className={color === c ? 'on' : ''} aria-label={c === 'plain' ? 'Default' : c} aria-pressed={color === c} title={c === 'plain' ? 'Default' : c} onClick={() => { onColor(c); setPick(false) }} />)}
      </div>}
    </div>
  )
}
