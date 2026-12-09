import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Select from './Select.jsx'
import { fmt12 } from './lib.js'

// "View options" popover for the calendar: layout, and your own categories (rename, recolor, add, delete).
// It is placed from the button's position and clamped to the screen, closes on outside click or Esc,
// and sits in a portal so no panel can clip it.

export const CATEGORY_COLORS = ['#f08c7c', '#e8798f', '#d6455d', '#e5a23a', '#c9a227', '#4f9d69', '#2f9e9a', '#5b8def', '#7a6ff0', '#9b7fd6', '#b0679c', '#8a7f78']
const BUILT_IN = ['event']

function Seg({ value, onChange, options }) {
  return <div className="segmented-settings">{options.map(([id, label]) => <button type="button" key={id} className={value === id ? 'selected' : ''} onClick={() => onChange(id)}>{label}</button>)}</div>
}

export default function CalendarOptions({ open, onClose, anchorRef, prefs, setPrefs, labels, setLabels, events, setEvents }) {
  const box = useRef(null)
  const [pos, setPos] = useState(null)
  const [armed, setArmed] = useState('')
  const [picking, setPicking] = useState('')

  const place = () => {
    const el = anchorRef.current; if (!el) return
    const r = el.getBoundingClientRect()
    const shell = el.closest('.app-shell'); const zoom = shell ? (parseFloat(getComputedStyle(shell).zoom) || 1) : 1
    const vw = window.innerWidth, vh = window.innerHeight
    if (vw <= 820) { setPos({ mobile: true, maxHeight: (vh - 90) / zoom }); return }
    const width = Math.min(360, vw - 16)
    const left = Math.min(Math.max(8, r.right - width), vw - width - 8)
    const top = r.bottom + 8
    setPos({ left: left / zoom, top: top / zoom, width: width / zoom, maxHeight: Math.max(220, vh - top - 12) / zoom })
  }
  useLayoutEffect(() => { if (open) place() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const down = e => { if (box.current?.contains(e.target) || anchorRef.current?.contains(e.target) || e.target.closest?.('.sel-layer')) return; onClose() }
    const key = e => { if (e.key === 'Escape' && !document.querySelector('.sel-menu')) onClose() }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) { setArmed(''); setPicking('') } }, [open])
  if (!open || !pos) return null

  const upd = (id, patch) => setLabels(cur => cur.map(x => x.id === id ? { ...x, ...patch } : x))
  const countOf = id => events.filter(e => (e.kind || 'event') === id).length
  const add = () => {
    const used = new Set(labels.map(l => l.color.toLowerCase()))
    const color = CATEGORY_COLORS.find(c => !used.has(c)) || CATEGORY_COLORS[labels.length % CATEGORY_COLORS.length]
    const id = `lb${Date.now().toString(36)}`
    setLabels(cur => [...cur, { id, name: 'New category', color }]); setPicking(id)
  }
  const remove = id => {
    if (armed !== id) { setArmed(id); return }
    setEvents(cur => cur.map(e => e.kind === id ? { ...e, kind: 'event' } : e))
    setLabels(cur => cur.filter(x => x.id !== id)); setArmed('')
  }
  const shell = anchorRef.current?.closest('.app-shell')
  const layerClass = shell ? shell.className.replace(/\bstudy-focus\b/, '') : 'app-shell'
  const style = pos.mobile ? { maxHeight: pos.maxHeight } : { left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }

  return createPortal(
    <div className={`${layerClass} cal-opts-layer`}>
      <div ref={box} className={`cal-opts ${pos.mobile ? 'sheet' : ''}`} style={style} role="dialog" aria-label="Calendar view options">
        <div className="co-head"><strong>View options</strong><button type="button" className="icon-button" aria-label="Close" onClick={onClose}>×</button></div>

        <div className="co-section">
          <span className="co-label">Hour height</span>
          <Seg value={String(prefs.hourPx)} onChange={v => setPrefs({ ...prefs, hourPx: Number(v) })} options={[['48', 'Compact'], ['60', 'Default'], ['84', 'Roomy']]} />
          <span className="co-label">Week starts on</span>
          <Seg value={String(prefs.weekStart)} onChange={v => setPrefs({ ...prefs, weekStart: Number(v) })} options={[['1', 'Monday'], ['0', 'Sunday']]} />
          <div className="co-two">
            <div><span className="co-label">Day starts</span>
              <Select aria-label="Day starts" value={prefs.start} onChange={e => setPrefs({ ...prefs, start: Number(e.target.value) })}>{Array.from({ length: 13 }, (_, i) => i).map(h => <option key={h} value={h}>{fmt12(`${h}:00`)}</option>)}</Select></div>
            <div><span className="co-label">Day ends</span>
              <Select aria-label="Day ends" value={prefs.end} onChange={e => setPrefs({ ...prefs, end: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => i + 13).map(h => <option key={h} value={h}>{fmt12(`${h % 24}:00`)}</option>)}</Select></div>
          </div>
        </div>

        <div className="co-section">
          <span className="co-label">Categories</span>
          <p className="muted co-hint">Rename them, pick any color, or make your own. Every event can be filed under one.</p>
          <div className="cat-list">
            {labels.map(l => {
              const builtIn = BUILT_IN.includes(l.id)
              return <div className="cat-item" key={l.id}>
                <div className="cat-row">
                  <button type="button" className="cat-dot" style={{ background: l.color }} aria-label={`Change color for ${l.name}`} aria-expanded={picking === l.id} onClick={() => setPicking(p => p === l.id ? '' : l.id)} />
                  <input value={l.name} maxLength={24} onChange={e => upd(l.id, { name: e.target.value })} onBlur={e => { if (!e.target.value.trim()) upd(l.id, { name: 'Untitled' }) }} aria-label="Category name" />
                  <small className="cat-count" title="Events in this category">{countOf(l.id)}</small>
                  {builtIn ? <span className="cat-lock" title="The default category: other categories fall back to it, so it can be renamed and recolored but not deleted">•</span>
                    : <button type="button" className={`cat-del ${armed === l.id ? 'armed' : ''}`} aria-label={`Delete ${l.name}`} onBlur={() => setArmed('')} onClick={() => remove(l.id)}>{armed === l.id ? 'Delete?' : '×'}</button>}
                </div>
                {picking === l.id && <div className="cat-colors" role="radiogroup" aria-label="Pick a color">
                  {CATEGORY_COLORS.map(c => <button type="button" key={c} role="radio" aria-checked={l.color.toLowerCase() === c} className={l.color.toLowerCase() === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => upd(l.id, { color: c })} />)}
                  <label className="cat-custom" title="Any color">Custom<input type="color" value={l.color} onChange={e => upd(l.id, { color: e.target.value })} aria-label="Custom color" /></label>
                </div>}
              </div>
            })}
          </div>
          <button type="button" className="outline-button full-button" onClick={add}>+ New category</button>
          {armed && <p className="muted co-hint">Events in a deleted category move to “{labels.find(x => x.id === 'event')?.name || 'Event'}”.</p>}
        </div>
      </div>
    </div>, document.body)
}
