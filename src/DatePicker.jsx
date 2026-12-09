import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { addDays, keyOf, todayKey } from './lib.js'

// Drop-in replacement for <input type="date">. Same value ('YYYY-MM-DD') and onChange(e.target.value),
// but it opens a small themed month calendar instead of the browser's picker.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const parse = key => (/^\d{4}-\d{2}-\d{2}$/.test(key || '') ? new Date(`${key}T12:00:00`) : null)
const label = key => { const d = parse(key); return d ? d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '' }
const weekStartPref = () => { try { const v = JSON.parse(window.localStorage.getItem('ip-cal-prefs'))?.weekStart; return v === 0 ? 0 : 1 } catch { return 1 } }

function Icon() {
  return <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" className="dp-icon"><rect x="3" y="4.5" width="14" height="12.5" rx="3" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3 8.5h14M7 2.8v3M13 2.8v3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
}

export default function DatePicker({ value, onChange, min, max, id, className = '', placeholder = 'Pick a date', disabled, required, clearable, 'aria-label': ariaLabel, title }) {
  const canClear = clearable ?? !required
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => (parse(value) || new Date()))   // month being shown
  const [focusKey, setFocusKey] = useState(value || todayKey())
  const [pos, setPos] = useState(null)
  const trigger = useRef(null), pop = useRef(null)
  const uid = useId()
  const wk = useMemo(weekStartPref, [open])
  const today = todayKey()

  const setPicked = key => onChange?.({ target: { value: key }, currentTarget: { value: key } })
  const blocked = key => (min && key < min) || (max && key > max)
  const close = (refocus = true) => { setOpen(false); if (refocus) trigger.current?.focus() }
  const pick = key => { if (blocked(key)) return; setPicked(key); close() }
  const openPop = () => {
    if (disabled) return
    const d = parse(value) || new Date()
    setView(new Date(d.getFullYear(), d.getMonth(), 1, 12)); setFocusKey(value || today); setOpen(true)
  }

  const place = () => {
    const el = trigger.current; if (!el) return
    const r = el.getBoundingClientRect()
    const shell = el.closest('.app-shell'); const zoom = shell ? (parseFloat(getComputedStyle(shell).zoom) || 1) : 1
    const vh = window.innerHeight, vw = window.innerWidth
    const width = 292, height = 352
    const flip = vh - r.bottom - 12 < height && r.top - 12 > vh - r.bottom - 12
    const left = Math.min(Math.max(8, r.left), vw - width - 8)
    setPos({ left: left / zoom, width: width / zoom, ...(flip ? { bottom: (vh - r.top + 6) / zoom } : { top: Math.max(8, r.bottom + 6) / zoom }) })
  }
  useLayoutEffect(() => { if (open) place() }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const down = e => { if (!pop.current?.contains(e.target) && !trigger.current?.contains(e.target)) close(false) }
    const away = e => { if (pop.current?.contains(e.target)) return; close(false) }
    document.addEventListener('pointerdown', down)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', away, true)
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('resize', place); window.removeEventListener('scroll', away, true) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open && pos) pop.current?.querySelector('[data-focus=true]')?.focus({ preventScroll: true }) }, [open, pos, focusKey])

  const shiftMonth = n => setView(v => new Date(v.getFullYear(), v.getMonth() + n, 1, 12))
  const moveFocus = key => {
    setFocusKey(key); const d = parse(key)
    if (d && (d.getMonth() !== view.getMonth() || d.getFullYear() !== view.getFullYear())) setView(new Date(d.getFullYear(), d.getMonth(), 1, 12))
  }
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
    if (step) { e.preventDefault(); moveFocus(addDays(focusKey, step)); return }
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault(); const d = parse(focusKey); const n = e.key === 'PageDown' ? 1 : -1
      const t = new Date(d.getFullYear(), d.getMonth() + n, 1, 12); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0, 12).getDate()
      t.setDate(Math.min(d.getDate(), last)); moveFocus(keyOf(t)); return
    }
    if (e.key === 'Tab') close(false)
  }

  // 6 rows x 7 columns, starting on the user's week-start day.
  const cells = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1, 12)
    const lead = (first.getDay() - wk + 7) % 7
    const start = new Date(first); start.setDate(1 - lead)
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
  }, [view, wk])
  const heads = Array.from({ length: 7 }, (_, i) => DOW[(wk + i) % 7])

  const shell = typeof document !== 'undefined' && trigger.current ? trigger.current.closest('.app-shell') : null
  const layerClass = shell ? shell.className.replace(/\bstudy-focus\b/, '') : 'app-shell'
  return (
    <>
      <button ref={trigger} type="button" id={id} className={`sel dp-trigger ${open ? 'open' : ''} ${value ? '' : 'is-placeholder'} ${className}`} title={title}
        aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? `${uid}-cal` : undefined} aria-label={ariaLabel} disabled={disabled}
        onClick={() => (open ? close() : openPop())}
        onKeyDown={e => { if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); openPop() } }}>
        <span className="sel-value">{value ? label(value) : placeholder}</span>
        <Icon />
      </button>
      {open && pos && createPortal(
        <div className={`${layerClass} sel-layer`}>
          <div ref={pop} id={`${uid}-cal`} className="dp-pop" role="dialog" aria-label="Choose a date" style={pos} onKeyDown={onKey}>
            <div className="dpk-head">
              <button type="button" className="dp-nav" aria-label="Previous month" onClick={() => shiftMonth(-1)}>‹</button>
              <strong className="dp-title">{MONTHS[view.getMonth()]} {view.getFullYear()}</strong>
              <button type="button" className="dp-nav" aria-label="Next month" onClick={() => shiftMonth(1)}>›</button>
            </div>
            <div className="dp-grid" role="grid">
              {heads.map(h => <span key={h} className="dp-dow" aria-hidden="true">{h}</span>)}
              {cells.map(d => {
                const key = keyOf(d), out = d.getMonth() !== view.getMonth(), off = blocked(key)
                return (
                  <button type="button" key={key} disabled={off} data-focus={key === focusKey} tabIndex={key === focusKey ? 0 : -1}
                    aria-label={d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} aria-pressed={key === value}
                    className={`dp-day ${out ? 'out' : ''} ${key === today ? 'today' : ''} ${key === value ? 'on' : ''}`}
                    onClick={() => pick(key)}>{d.getDate()}</button>
                )
              })}
            </div>
            <div className="dp-foot">
              <button type="button" className="dp-link" disabled={blocked(today)} onClick={() => pick(today)}>Today</button>
              {canClear && value ? <button type="button" className="dp-link muted-link" onClick={() => { setPicked(''); close() }}>Clear</button> : <span />}
            </div>
          </div>
        </div>, document.body)}
    </>
  )
}
