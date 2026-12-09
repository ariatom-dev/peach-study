import { useEffect, useRef } from 'react'

// A small day view for a draft plan: your calendar and plan are shown faintly, draft blocks can be dragged to move
// and stretched from their bottom edge. Arrow keys work too (Up/Down moves 15 min, Shift + Up/Down changes the length).
const PPM = 1.15 // pixels per minute

export default function DraftTimeline({ blocks, busy, lo, hi, disabled, sel, onSel, onChange, onRemove, fmt12, minToTime, toM, clashOf }) {
  const drag = useRef(null); const box = useRef(null)
  const H = Math.max(120, (hi - lo) * PPM); const y = m => (m - lo) * PPM
  useEffect(() => {
    const el = box.current; if (!el) return
    const first = blocks.filter(b => b.title.trim()).map(b => toM(b.time)).sort((a, b) => a - b)[0]
    el.scrollTop = Math.max(0, y(first ?? lo) - 24)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const start = (e, b, mode) => {
    if (disabled) return
    e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { id: b.id, mode, y0: e.clientY, t0: toM(b.time), d0: b.dur || 30 }; onSel(b.id)
  }
  const move = e => {
    const d = drag.current; if (!d) return; e.stopPropagation()
    const dm = Math.round((e.clientY - d.y0) / PPM / 5) * 5
    if (d.mode === 'move') onChange(d.id, { time: minToTime(Math.max(lo, Math.min(hi - 15, d.t0 + dm))) })
    else onChange(d.id, { dur: Math.max(15, Math.min(hi - d.t0, d.d0 + dm)) })
  }
  const end = e => { if (drag.current) e.stopPropagation(); drag.current = null }
  const key = (e, b) => {
    if (disabled) return
    const step = e.key === 'ArrowUp' ? -15 : e.key === 'ArrowDown' ? 15 : 0
    if (step) { e.preventDefault(); if (e.shiftKey) onChange(b.id, { dur: Math.max(15, (b.dur || 30) + step) }); else onChange(b.id, { time: minToTime(Math.max(lo, Math.min(hi - 15, toM(b.time) + step))) }) }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onRemove(b.id) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(b.id) }
  }
  const hours = []; for (let h = Math.ceil(lo / 60); h <= Math.floor(hi / 60); h++) hours.push(h)
  return (
    <div className={`dt ${disabled ? 'ro' : ''}`} ref={box}>
      <div className="dt-in" style={{ height: H }}>
        {hours.map(h => <div key={h} className="dt-hr" style={{ top: y(h * 60) }}><span>{fmt12(minToTime(h * 60)).replace(':00', '')}</span></div>)}
        {busy.map((x, i) => <div key={`b${i}`} className="dt-busy" style={{ top: y(x[0]), height: Math.max(14, (x[1] - x[0]) * PPM - 2) }} title={x[2]}><span>{x[2]}</span></div>)}
        {blocks.filter(b => b.title.trim() || b.id === sel).map(b => {
          const s0 = toM(b.time); const dur = Math.max(b.dur || 30, 15); const h = Math.max(20, dur * PPM - 2)
          return <div key={b.id} className={`dt-blk ${sel === b.id ? 'is-sel' : ''} ${clashOf(b) ? 'clash' : ''}`} style={{ top: y(s0), height: h }} role="button" tabIndex={disabled ? -1 : 0}
            aria-label={`${b.title || 'Untitled'}, ${fmt12(b.time)}, ${dur} minutes. Drag to move.`} onPointerDown={e => start(e, b, 'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={e => key(e, b)} onClick={() => onSel(b.id)}>
            <b>{b.title || 'Untitled'}</b>{h >= 38 && <small>{fmt12(b.time)} · {dur >= 60 ? `${Math.floor(dur / 60)}h${dur % 60 ? ` ${dur % 60}m` : ''}` : `${dur}m`}</small>}
            {!disabled && <button type="button" className="dt-del" aria-label={`Remove ${b.title || 'block'}`} title="Remove" onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); onRemove(b.id) }}>×</button>}
            {!disabled && <i className="dt-grip" aria-hidden="true" onPointerDown={e => start(e, b, 'size')} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />}
          </div>
        })}
      </div>
    </div>
  )
}
