import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Glyph, { IconPicker, glyphKey } from './Glyph.jsx'
import DatePicker from './DatePicker.jsx'
import { useKV } from './synced.js'
import { addDays, fmt12, todayKey } from './lib.js'
import { CATEGORY_COLORS } from './CalendarOptions.jsx'
import ColorDot from './ColorDot.jsx'

// "Progress bars": measure how far along something is (a thesis, a course, a book...).
// Each bar can be broken into sections. A section is either a simple checkbox (size 1) or an amount
// (e.g. 12 of 30 pages). A section's width on the bar matches its size; the bar's % is the sum of the parts.
// A bar with no sections just counts up to its own target. Saved with the other synced settings.

const uid = p => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const num = v => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN }
const fmt = n => (Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const EMPTY = { name: '', unit: '', target: '100', color: CATEGORY_COLORS[7], icon: 'target', due: '', outline: '' }

const hasSections = b => (b.sections || []).length > 0
const secDone = s => clamp(Number(s.done) || 0, 0, s.size || 1)
const barTotals = b => {
  if (hasSections(b)) {
    const total = b.sections.reduce((a, s) => a + (s.size || 1), 0)
    const done = b.sections.reduce((a, s) => a + secDone(s), 0)
    return { done, total }
  }
  const total = b.target > 0 ? b.target : 100
  return { done: clamp(Number(b.value) || 0, 0, total), total }
}
const pctOf = b => { const { done, total } = barTotals(b); return total ? (done / total) * 100 : 0 }
const dueInfo = due => {
  if (!due) return null
  const days = Math.round((new Date(`${due}T12:00:00`) - new Date(`${todayKey()}T12:00:00`)) / 86400000)
  const label = new Date(`${due}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return { days, label, text: days < 0 ? `${-days} day${days === -1 ? '' : 's'} overdue` : days === 0 ? 'due today' : days === 1 ? 'due tomorrow' : `${days} days left` }
}

// "Intro : 10" or "Chapter 2 x30" on a line makes a section of that size; a plain line is a checkbox.
function parseOutline(text) {
  return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).slice(0, 60).map(line => {
    const m = line.match(/^(.*?)\s*(?:[:x×]\s*(\d+(?:[.,]\d+)?))$/i)
    const size = m ? clamp(num(m[2]), 1, 100000) : 1
    return { id: uid('ps'), name: (m && m[1].trim() ? m[1] : line).slice(0, 60), size: Number.isFinite(size) ? size : 1, done: 0 }
  })
}

function Segments({ bar, onToggle, onResize, onSetValue }) {
  const track = useRef(null)
  if (!hasSections(bar)) {
    const p = pctOf(bar), total = barTotals(bar).total
    // Drag (or click) anywhere on the bar to set how far along it is.
    const setFrom = e => { const r = track.current.getBoundingClientRect(); onSetValue(Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * total)) }
    return <div ref={track} className="pb-track pb-solo-track" role="slider" aria-label="Progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={Math.round(barTotals(bar).done)} tabIndex={0}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setFrom(e) }} onPointerMove={e => { if (e.buttons) setFrom(e) }}
      onKeyDown={e => { if (e.key === 'ArrowRight') onSetValue(barTotals(bar).done + 1); if (e.key === 'ArrowLeft') onSetValue(barTotals(bar).done - 1) }}
      title="Drag to set progress"><div className="pb-seg"><i style={{ width: `${p}%` }} /></div></div>
  }
  const total = bar.sections.reduce((a, s) => a + (s.size || 1), 0)
  let cum = 0
  const startDrag = (e, i) => {
    e.preventDefault(); e.stopPropagation()
    const el = e.currentTarget; el.setPointerCapture(e.pointerId)
    const w = track.current.getBoundingClientRect().width, x0 = e.clientX
    const a0 = bar.sections[i].size || 1, b0 = bar.sections[i + 1].size || 1, sum = a0 + b0
    const step = total >= 40 ? 1 : total >= 10 ? 0.5 : 0.25
    const move = ev => {
      const d = ((ev.clientX - x0) / w) * total
      let na = Math.round((a0 + d) / step) * step
      na = clamp(na, step, sum - step)
      onResize(i, na, sum - na)
    }
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
  }
  return <div ref={track} className="pb-track pb-sized" role="group" aria-label="Sections">
    {bar.sections.map(s => {
      const size = s.size || 1, p = (secDone(s) / size) * 100
      const amt = size > 1 ? `${fmt(secDone(s))} / ${fmt(size)}${bar.unit ? ` ${bar.unit}` : ''}` : p >= 100 ? 'Done' : 'Not done yet'
      return <span key={s.id} className="pb-segwrap" style={{ flexGrow: Math.max(size, 0.25) }}>
        <button type="button" className={`pb-seg ${p >= 100 ? 'full' : ''}`} aria-label={`${s.name}: ${amt}`} onClick={() => onToggle(s)}><i style={{ width: `${p}%` }} />{size / total > 0.12 && <span className="pb-seg-name">{s.name}</span>}</button>
        <span className="pb-tip" aria-hidden="true"><b>{s.name}</b><em>{amt}</em></span>
      </span>
    })}
    {bar.sections.slice(0, -1).map((s, i) => { cum += s.size || 1; return <span key={`h${s.id}`} className="pb-handle" style={{ left: `${(cum / total) * 100}%` }} role="separator" aria-orientation="vertical" aria-label={`Drag to resize ${s.name}`} title="Drag to resize" onPointerDown={e => startDrag(e, i)} /> })}
  </div>
}

function SectionRow({ s, unit, onChange, onRemove, onMove, first, last, onTask, onPlan, planInfo, index, dragRef, onReorder }) {
  const size = s.size || 1, done = secDone(s), full = done >= size
  const [edit, setEdit] = useState(null)       // 'done' while typing an exact amount
  const [dv, setDv] = useState('')
  const [rename, setRename] = useState(false)
  const [menu, setMenu] = useState(false)
  const [over, setOver] = useState(false)
  const sizeRef = useRef(null); const li = useRef(null)
  const setDone = v => onChange({ done: clamp(Math.round(v * 100) / 100, 0, size) })
  const commit = () => { const v = num(dv); if (dv.trim() !== '' && v >= 0) setDone(v); setEdit(null) }
  useEffect(() => {
    if (!menu) return undefined
    const off = e => { if (!li.current?.querySelector('.pb-menu-wrap')?.contains(e.target)) setMenu(false) }
    const key = e => { if (e.key === 'Escape') setMenu(false) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', key) }
  }, [menu])
  return <li ref={li} className={`pb-sec ${full ? 'is-full' : ''} ${over ? 'drop' : ''}`}
    onDragOver={e => { if (dragRef.current != null && dragRef.current !== index) { e.preventDefault(); setOver(true) } }} onDragLeave={() => setOver(false)}
    onDrop={e => { e.preventDefault(); setOver(false); if (dragRef.current != null) onReorder(dragRef.current, index); dragRef.current = null }}>
    <span className="pb-grip" draggable title="Drag to reorder" aria-hidden="true"
      onDragStart={e => { dragRef.current = index; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', s.id); if (li.current) e.dataTransfer.setDragImage(li.current, 20, 20) }} onDragEnd={() => { dragRef.current = null; setOver(false) }}>
      <svg viewBox="0 0 16 16" width="14" height="14">{[[5, 3.500], [11, 3.500], [5, 8], [11, 8], [5, 12.500], [11, 12.500]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.300" />)}</svg>
    </span>
    <button type="button" className={`pb-check ${full ? 'on' : done > 0 ? 'part' : ''}`} role="checkbox" aria-checked={full} aria-label={`${full ? 'Clear' : 'Finish'} ${s.name}`} onClick={() => setDone(full ? 0 : size)}>
      {full ? <Glyph name="check" size={14} /> : null}
    </button>
    <div className="pb-secmain">
      {rename
        ? <input className="pb-secname-in" autoFocus value={s.name} maxLength={60} aria-label="Section name" onChange={e => onChange({ name: e.target.value })} onBlur={e => { if (!e.target.value.trim()) onChange({ name: 'Untitled section' }); setRename(false) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur() }} />
        : <button type="button" className="pb-secname-t" title="Click to rename" onClick={() => setRename(true)}>{s.name}</button>}
      <div className="pb-secmeta">
        {size > 1 ? <span className="pb-amt">
          <button type="button" aria-label="One less" disabled={done <= 0} onClick={() => setDone(done - 1)}><Glyph name="minus" size={13} /></button>
          {edit ? <input className="pb-amt-in" autoFocus inputMode="decimal" value={dv} aria-label="Amount done" onChange={e => setDv(e.target.value.replace(/[^\d.,]/g, ''))} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEdit(null) }} />
            : <button type="button" className="pb-amt-num" title="Click to type an exact number" onClick={() => { setDv(String(done)); setEdit('done') }}>{fmt(done)}</button>}
          <span className="pb-of">of</span>
          <input ref={sizeRef} className="pb-size-in" inputMode="decimal" value={s.sizeText ?? String(size)} aria-label="Section size" title="Size of this section (set to 1 for a simple checkbox)" onChange={e => onChange({ sizeText: e.target.value.replace(/[^\d.,]/g, '') })} onBlur={() => { const v = num(s.sizeText ?? size); onChange({ sizeText: undefined, ...(v >= 1 ? { size: clamp(v, 1, 100000), done: Math.min(done, clamp(v, 1, 100000)) } : {}) }) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
          {unit ? <em>{unit}</em> : null}
          <button type="button" aria-label="One more" disabled={full} onClick={() => setDone(done + 1)}><Glyph name="plus" size={13} /></button>
        </span> : <button type="button" className="pb-asamt" title="Measure this section as an amount (like 12 of 30 pages) instead of a checkbox" onClick={() => { onChange({ size: 10 }); window.setTimeout(() => sizeRef.current?.focus(), 30) }}><Glyph name="plus" size={12} /> amount</button>}
        {planInfo && <span className="pb-chip" title="Linked to your Peach plan. Ticking it there completes this section."><Glyph name="cal" size={12} /> {planInfo}</span>}
        {s.taskAt && <span className="pb-chip"><Glyph name="check" size={12} /> Task added</span>}
      </div>
    </div>
    <span className="pb-rowtools">
      <span className="pb-menu-wrap">
        <button type="button" className={`pb-rt ${menu ? 'on' : ''}`} aria-haspopup="menu" aria-expanded={menu} aria-label={`More for ${s.name}`} title="More" onClick={() => setMenu(v => !v)}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">{[3.500, 8, 12.500].map(x => <circle key={x} cx={x} cy="8" r="1.400" />)}</svg>
        </button>
        {menu && <div className="pb-menu" role="menu">
          <button type="button" role="menuitem" disabled={first} onClick={() => { onMove(-1); setMenu(false) }}><Glyph name="chevup" size={15} /> Move up</button>
          <button type="button" role="menuitem" disabled={last} onClick={() => { onMove(1); setMenu(false) }}><Glyph name="chevdown" size={15} /> Move down</button>
          {onTask && <button type="button" role="menuitem" disabled={!!s.taskAt} onClick={() => { onTask(); setMenu(false) }}><Glyph name="list" size={15} /> {s.taskAt ? 'Task added' : 'Make a task'}</button>}
          {onPlan && !full && !planInfo && <button type="button" role="menuitem" onClick={() => { onPlan(); setMenu(false) }}><Glyph name="cal" size={15} /> Plan in Peach plan</button>}
        </div>}
      </span>
      <button type="button" className="pb-rt del" aria-label={`Remove ${s.name}`} title="Remove" onClick={onRemove}><Glyph name="trash" size={16} /></button>
    </span>
  </li>
}

const DURS = [15, 20, 30, 45, 60, 90, 120]
function BarCard({ bar, update, onEdit, index, count, move, actions, plan, setPlan }) {
  const [pd, setPd] = useState(null)                // draft plan for this bar's sections
  const [add, setAdd] = useState('')
  const [mk, setMk] = useState('')
  const [mkDate, setMkDate] = useState(bar.due || '')
  const [valEdit, setValEdit] = useState(null)
  const dragRef = useRef(null)
  const [amt, setAmt] = useState('')
  const p = pctOf(bar), { done, total } = barTotals(bar), sec = hasSections(bar), due = dueInfo(bar.due)
  const complete = p >= 99.995
  const doneSecs = sec ? bar.sections.filter(s => secDone(s) >= (s.size || 1)).length : 0
  const patchSec = (id, patch) => update(bar.id, b => ({ ...b, sections: b.sections.map(s => (s.id === id ? { ...s, ...patch } : s)) }))
  const toggleSec = s => patchSec(s.id, { done: secDone(s) >= (s.size || 1) ? 0 : (s.size || 1) })
  const moveSec = (i, d) => update(bar.id, b => { const a = [...b.sections], j = i + d; if (j < 0 || j >= a.length) return b; [a[i], a[j]] = [a[j], a[i]]; return { ...b, sections: a } })
  const reorder = (from, to) => update(bar.id, b => { const a = [...b.sections]; if (from === to || from < 0 || to < 0 || from >= a.length || to >= a.length) return b; const [x] = a.splice(from, 1); a.splice(to, 0, x); return { ...b, sections: a } })
  const planItem = s => (s.planId ? (plan.items || []).find(i => i.id === s.planId) : null)
  const planInfo = s => { if (!s.planId) return ''; const it = planItem(s); if (!it) return 'Plan item removed'; const d = new Date(`${it.date || todayKey()}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' }); return `Plan: ${d} ${it.time ? fmt12(it.time) : ''}`.trim() }
  const sectionTask = s => { actions.task(`${bar.name}: ${s.name}`, bar.due || ''); patchSec(s.id, { taskAt: Date.now() }) }
  const remainingSecs = () => bar.sections.filter(s => secDone(s) < (s.size || 1))
  const tasksFromRest = () => { const rest = remainingSecs().filter(s => !s.taskAt); rest.forEach(s => actions.task(`${bar.name}: ${s.name}`, bar.due || '')); if (rest.length) update(bar.id, b => ({ ...b, sections: b.sections.map(s => (rest.some(r => r.id === s.id) ? { ...s, taskAt: Date.now() } : s)) })) }
  // A draft that spreads the unfinished sections over the days until the due date, with free times in the Peach plan.
  const makeDraft = onlyId => {
    const rem = bar.sections.filter(s => secDone(s) < (s.size || 1) && (!onlyId || s.id === onlyId) && !planItem(s)); if (!rem.length) return
    const startK = new Date().getHours() >= 17 ? addDays(todayKey(), 1) : todayKey()
    const span = !onlyId && bar.due && bar.due >= startK ? Math.round((new Date(`${bar.due}T12:00:00`) - new Date(`${startK}T12:00:00`)) / 86400000) + 1 : onlyId ? 1 : rem.length
    const taken = (date, t, dur, rows) => [...(plan.items || []).filter(i => i.date === date && i.time).map(i => [i.time, i.dur || 25]), ...rows.filter(r => r.date === date).map(r => [r.time, r.dur])].some(([ti, du]) => { const a = t, b = t + dur, c = Number(ti.slice(0, 2)) * 60 + Number(ti.slice(3)), d = c + du; return a < d && c < b })
    const rows = []
    rem.forEach((s, i) => { const date = addDays(startK, Math.min(span - 1, Math.floor((i * span) / rem.length))); let t = 16 * 60; while (t < 22 * 60 && taken(date, t, 45, rows)) t += 60
      rows.push({ id: uid('pr'), secId: s.id, title: `${bar.name}: ${s.name}`.slice(0, 120), date, time: `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`, dur: 45 }) })
    setPd({ rows })
  }
  const patchRow = (id, pt) => setPd(d => ({ ...d, rows: d.rows.map(r => (r.id === id ? { ...r, ...pt } : r)) }))
  const commitPlan = () => {
    const rows = pd.rows.filter(r => r.title.trim()); const ids = {}
    const items = rows.map(r => { const id = uid('pi'); ids[r.secId] = id; return { id, title: r.title.trim().slice(0, 120), time: r.time, dur: r.dur, repeat: 'none', date: r.date, color: bar.color, link: { bar: bar.id, sec: r.secId } } })
    setPlan(cur => ({ items: [], done: {}, skips: {}, ...cur, items: [...(cur.items || []), ...items] }))
    update(bar.id, b => ({ ...b, sections: b.sections.map(s => (ids[s.id] ? { ...s, planId: ids[s.id], planSynced: false } : s)) })); setPd(null)
  }
  const addSection = e => {
    e.preventDefault(); const name = add.trim(); if (!name) return
    update(bar.id, b => ({ ...b, sections: [...(b.sections || []), { id: uid('ps'), name: name.slice(0, 60), size: 1, done: 0 }] })); setAdd('')
  }
  const bump = d => update(bar.id, b => ({ ...b, value: clamp((Number(b.value) || 0) + d, 0, b.target > 0 ? b.target : 100) }))
  const setVal = v => update(bar.id, b => ({ ...b, value: clamp(v, 0, b.target > 0 ? b.target : 100) }))
  const sub = sec
    ? `${doneSecs} of ${bar.sections.length} section${bar.sections.length === 1 ? '' : 's'}${bar.unit && total !== bar.sections.length ? ` · ${fmt(done)} of ${fmt(total)} ${bar.unit}` : ''}`
    : `${fmt(done)} of ${fmt(total)}${bar.unit ? ` ${bar.unit}` : ''}`

  const [detail, setDetail] = useState(false)
  useEffect(() => {
    if (!detail) return undefined
    const key = e => { if (e.key === 'Escape' && !pd) setDetail(false) }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [detail, pd])
  const R = 26, C = 2 * Math.PI * R
  const ring = size => <span className="pbx-ring" style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 64 64"><circle className="trk" cx="32" cy="32" r={R} /><circle className="arc" cx="32" cy="32" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, p / 100))} transform="rotate(-90 32 32)" /></svg>
    <span className="ic"><Glyph name={bar.icon} size={Math.round(size * 0.31)} /></span>
  </span>
  const dueChip = due ? <span className={`pbx-due ${due.days < 0 && !complete ? 'late' : ''}`}><Glyph name="cal" size={12} /> {complete ? `was due ${due.label}` : `${due.label} · ${due.text}`}</span> : null
  const ns = sec ? bar.sections.find(x => secDone(x) < (x.size || 1)) : null
  const mini = sec
    ? <div className="pbx-mini" aria-hidden="true">{bar.sections.map(x => <i key={x.id} style={{ flexGrow: Math.max(x.size || 1, 0.25) }}><b style={{ width: `${(secDone(x) / (x.size || 1)) * 100}%` }} /></i>)}</div>
    : <div className="pbx-mini" aria-hidden="true"><i style={{ flexGrow: 1 }}><b style={{ width: `${p}%` }} /></i></div>
  return <>
    <article className={`pbx-card ${complete ? 'complete' : ''}`} style={{ '--tk': bar.color }} tabIndex={0} role="button" aria-label={`Open ${bar.name}, ${Math.floor(p)} percent`}
      onClick={e => { if (!e.target.closest('button')) setDetail(true) }} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); setDetail(true) } }}>
      <div className="pbx-top">
        {ring(56)}
        <div className="pbx-title"><strong title={bar.name}>{bar.name}</strong><small>{sub}</small></div>
        <div className="pbx-pct">{complete ? <span className="pb-done-badge">Done</span> : <b>{Math.floor(p)}<small>%</small></b>}</div>
      </div>
      {mini}
      <div className="pbx-foot">
        {dueChip}
        {sec ? (ns ? <span className="pbx-next"><small>Next up</small><b title={ns.name}>{ns.name}</b></span> : <span className="pbx-next"><b>Every section is done</b></span>) : <span className="pbx-next"><b>{fmt(done)} of {fmt(total)}{bar.unit ? ` ${bar.unit}` : ''}</b></span>}
        {sec && ns && <span className="pbx-act">{(ns.size || 1) > 1 && <button type="button" className="pbx-btn" aria-label={`Add one to ${ns.name}`} onClick={() => patchSec(ns.id, { done: clamp(secDone(ns) + 1, 0, ns.size) })}><Glyph name="plus" size={13} />1</button>}<button type="button" className="pbx-btn go" onClick={() => toggleSec(ns)}><Glyph name="check" size={14} /> Done</button></span>}
        {!sec && !complete && <span className="pbx-act"><button type="button" className="pbx-btn go" onClick={() => bump(1)}><Glyph name="plus" size={13} />1</button></span>}
      </div>
    </article>
    {detail && createPortal(
      <div className="pbx-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget && !pd) setDetail(false) }}>
        <div className="pbx-modal" role="dialog" aria-label={bar.name} style={{ '--tk': bar.color }}>
          <header className="pbx-head">
            {ring(84)}
            <div className="pbx-htitle"><h3>{bar.name}</h3><p>{sub}</p>{dueChip}</div>
            <div className="pbx-hpct">{complete ? <span className="pb-done-badge">Complete</span> : <b>{Math.floor(p)}<small>%</small></b>}</div>
            <div className="pbx-hbtns">
              <button type="button" className="pbx-ib" title="Edit this bar" aria-label="Edit this bar" onClick={() => { setDetail(false); onEdit(bar) }}><Glyph name="pen" size={17} /></button>
              <button type="button" className="pbx-ib" title="Close" aria-label="Close" onClick={() => setDetail(false)}><Glyph name="close" size={17} /></button>
            </div>
          </header>
          <div className="pbx-segs">
<Segments bar={bar} onToggle={toggleSec} onResize={(i, na, nb) => update(bar.id, b => ({ ...b, sections: b.sections.map((x, k) => (k === i ? { ...x, size: na, sizeText: undefined } : k === i + 1 ? { ...x, size: nb, sizeText: undefined } : x)) }))} onSetValue={setVal} />
          </div>
          <div className="pbx-scroll">
    <div className="pb-body">
      {sec && remainingSecs().length > 0 && <div className="pb-bar-tools">
        <button type="button" className="outline-button" onClick={() => makeDraft()}>Plan the rest in Peach plan</button>
        {actions && <button type="button" className="outline-button" onClick={tasksFromRest}>Make tasks from the rest</button>}
      </div>}
      {pd && <><div className="pb-backdrop" onClick={() => setPd(null)} /><div className="pb-pd" role="dialog" aria-label="Draft plan">
        <div className="pb-pd-head"><div><strong>Draft plan</strong><small>Spread over the days until {bar.due ? 'the due date' : 'the next few days'}. Change anything, then add it.</small></div><button type="button" className="pb-iconbtn" aria-label="Close draft" onClick={() => setPd(null)}><Glyph name="close" size={16} /></button></div>
        {pd.rows.map(r => <div className="pb-pd-row" key={r.id}>
          <input className="pb-pd-title" value={r.title} maxLength={120} aria-label="Block name" onChange={e => patchRow(r.id, { title: e.target.value })} />
          <button type="button" className="pb-pd-x" aria-label="Remove from draft" onClick={() => setPd(d => ({ ...d, rows: d.rows.filter(x => x.id !== r.id) }))}><Glyph name="trash" size={15} /></button>
          <div className="pb-pd-meta">
            <input type="date" value={r.date} aria-label="Date" onChange={e => e.target.value && patchRow(r.id, { date: e.target.value })} />
            <input type="time" value={r.time} aria-label="Start time" onChange={e => e.target.value && patchRow(r.id, { time: e.target.value })} />
            <select value={r.dur} aria-label="Length" onChange={e => patchRow(r.id, { dur: Number(e.target.value) })}>{[...new Set([...DURS, r.dur])].sort((a, b) => a - b).map(v => <option key={v} value={v}>{v >= 60 ? `${Math.floor(v / 60)}h${v % 60 ? ` ${v % 60}m` : ''}` : `${v} min`}</option>)}</select>
          </div>
        </div>)}
        <div className="pb-pd-foot"><button type="button" className="primary-button" disabled={!pd.rows.some(r => r.title.trim())} onClick={commitPlan}>Add {pd.rows.length} to Peach plan</button><span className="muted">Ticking an item in the Peach plan completes its section here.</span></div>
      </div></>}
      {sec ? <ol className="pb-secs">
        {bar.sections.map((s, i) => <SectionRow key={s.id} s={s} unit={bar.unit} index={i} dragRef={dragRef} onReorder={reorder} first={i === 0} last={i === bar.sections.length - 1} planInfo={planInfo(s)} onTask={actions ? () => sectionTask(s) : null} onPlan={() => makeDraft(s.id)}
          onChange={patch => patchSec(s.id, patch)} onMove={d => moveSec(i, d)} onRemove={() => update(bar.id, b => ({ ...b, sections: b.sections.filter(x => x.id !== s.id) }))} />)}
      </ol> : <div className="pb-solo">
        <div className="pb-solo-num">
          {valEdit !== null ? <input autoFocus inputMode="decimal" value={valEdit} aria-label="Exact amount" onChange={e => setValEdit(e.target.value.replace(/[^\d.,]/g, ''))} onBlur={() => { const v = num(valEdit); if (valEdit.trim() !== '' && v >= 0) setVal(v); setValEdit(null) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setValEdit(null) }} />
            : <button type="button" title="Click to type an exact number" onClick={() => setValEdit(String(done))}>{fmt(done)}</button>}
          <span>/ {fmt(total)}{bar.unit ? ` ${bar.unit}` : ''}</span>
        </div>
        <div className="pb-solo-steps">
          <button type="button" className="trk-step" onClick={() => bump(-1)} disabled={done <= 0} aria-label="Subtract one">−</button>
          <button type="button" className="trk-step plus" onClick={() => bump(1)} disabled={complete} aria-label="Add one">+1</button>
          {[5, 10].map(n => <button type="button" key={n} className="trk-step" disabled={complete} onClick={() => bump(n)}>+{n}</button>)}
          <form className="trk-add" onSubmit={e => { e.preventDefault(); const n = num(amt); if (n > 0) { bump(n); setAmt('') } }}><input inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value.replace(/[^\d.,]/g, ''))} placeholder="Add…" aria-label="Amount to add" /></form>
        </div>
      </div>}
      {actions && <form className="pb-create" onSubmit={e => { e.preventDefault() }}>
        <input value={mk} onChange={e => setMk(e.target.value)} maxLength={120} placeholder={`Add something for “${bar.name}”…`} aria-label="Task, event or note title" />
        <input type="date" value={mkDate} onChange={e => setMkDate(e.target.value)} aria-label="Date" />
        <button type="button" className="outline-button" disabled={!mk.trim()} onClick={() => { actions.task(mk.trim(), mkDate); setMk('') }}>+ Task</button>
        <button type="button" className="outline-button" disabled={!mk.trim()} onClick={() => { actions.event(mk.trim(), mkDate || todayKey()); setMk('') }}>+ Event</button>
        <button type="button" className="outline-button" disabled={!mk.trim()} onClick={() => { actions.note(`${bar.name}: ${mk.trim()}`); setMk('') }}>+ Note</button>
      </form>}
      <form className="pb-addsec" onSubmit={addSection}>
        <input value={add} onChange={e => setAdd(e.target.value)} maxLength={60} placeholder={sec ? 'Add a section…' : 'Break it into sections (e.g. Chapter 1)…'} aria-label="New section name" />
        <button className="outline-button" disabled={!add.trim()}>Add</button>
        <button type="button" className="quiet-button pb-edit" onClick={() => onEdit(bar)}>Edit bar</button>
      </form>
      {count > 1 && <div className="pb-order"><button type="button" className="quiet-button" disabled={index === 0} onClick={() => move(bar.id, -1)}>Move up</button><button type="button" className="quiet-button" disabled={index === count - 1} onClick={() => move(bar.id, 1)}>Move down</button>{sec && <button type="button" className="quiet-button" onClick={() => update(bar.id, b => ({ ...b, sections: b.sections.map(s => ({ ...s, done: 0 })) }))}>Reset sections</button>}</div>}
    </div>
          </div>
        </div>
      </div>, document.querySelector('.app-shell') || document.body)}
  </>
}

export default function ProgressBarsPanel({ actions }) {
  const [bars, setBars] = useKV('ip-progress', [])
  const [plan, setPlan] = useKV('ip-dayplan', { items: [], done: {}, skips: {} })
  // A section that was planned in the Peach plan completes itself once you tick that item there.
  useEffect(() => {
    const ids = new Set(Object.values(plan.done || {}).flat())
    setBars(cur => { let changed = false
      const next = cur.map(b => (hasSections(b) ? { ...b, sections: b.sections.map(s => { if (s.planId && !s.planSynced && ids.has(`p:${s.planId}`)) { changed = true; return { ...s, done: s.size || 1, planSynced: true } } return s }) } : b))
      return changed ? next : cur })
  }, [plan.done]) // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState(null)       // null | { id?, ...fields }
  const [armed, setArmed] = useState('')
  const [filter, setFilter] = useState('all')

  const update = (id, fn) => setBars(cur => cur.map(b => (b.id === id ? fn(b) : b)))
  const move = (id, d) => setBars(cur => { const a = [...cur], i = a.findIndex(b => b.id === id), j = i + d; if (i < 0 || j < 0 || j >= a.length) return cur; [a[i], a[j]] = [a[j], a[i]]; return a })

  const save = e => {
    e.preventDefault()
    const name = form.name.trim(); if (!name) return
    const target = Math.max(1, num(form.target) || 100)
    const base = { name: name.slice(0, 50), unit: form.unit.trim().slice(0, 20), target, color: form.color, icon: form.icon || 'target', due: form.due || '' }
    if (form.id) update(form.id, b => ({ ...b, ...base, value: clamp(Number(b.value) || 0, 0, target) }))
    else setBars(cur => [...cur, { id: uid('pb'), ...base, value: 0, collapsed: false, sections: parseOutline(form.outline) }])
    setForm(null)
  }
  const remove = id => {
    if (armed !== id) { setArmed(id); return }
    setBars(cur => cur.filter(b => b.id !== id)); setArmed(''); setForm(null)
  }

  const stats = useMemo(() => {
    const ps = bars.map(pctOf)
    const finished = ps.filter(p => p >= 99.995).length
    const avg = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : 0
    const next = bars.filter((b, i) => b.due && ps[i] < 99.995).map(b => ({ b, d: dueInfo(b.due) })).sort((a, b) => a.d.days - b.d.days)[0]
    return { finished, avg, next }
  }, [bars])
  const shown = bars.filter(b => filter === 'all' || (filter === 'done' ? pctOf(b) >= 99.995 : pctOf(b) < 99.995))
  const editingBar = form?.id ? bars.find(b => b.id === form.id) : null

  return (
    <div className="panel trk-panel pb-panel">
      <div className="panel-heading">
        <div><h2>Progress bars</h2><p className="muted">Measure how far along something is. Split a bar into sections, tick them off, and watch it fill.</p></div>
        <button type="button" className="outline-button" onClick={() => setForm({ ...EMPTY, color: CATEGORY_COLORS[(bars.length * 5 + 7) % CATEGORY_COLORS.length] })}>+ New bar</button>
      </div>

      {form && <form className="trk-form pb-form" onSubmit={save}>
        {!form.id && <div className="pb-tpls" role="group" aria-label="Quick start">
          <span className="pb-lbl">Start from</span>
          {[['Checklist', { outline: 'Step 1\nStep 2\nStep 3', unit: '', target: '100' }], ['Pages or chapters', { outline: '', unit: 'pages', target: '300' }], ['Percent', { outline: '', unit: '', target: '100' }], ['Course', { outline: 'Lectures : 12\nAssignments : 4\nExam prep', unit: '', target: '100' }]].map(([l, patch]) => <button type="button" key={l} onClick={() => setForm(f => ({ ...f, ...patch }))}>{l}</button>)}
        </div>}
        <div className="trk-form-grid">
          <div><label htmlFor="pb-name">What are you measuring?</label><input id="pb-name" autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Biology final prep" maxLength={50} /></div>
          <div><label htmlFor="pb-unit">Unit <span className="muted">(optional)</span></label><input id="pb-unit" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="e.g. pages" maxLength={20} /></div>
          <div><label>Due date <span className="muted">(optional)</span></label><DatePicker aria-label="Due date" value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} /></div>
        </div>
        {!form.id && <div>
          <label className="pb-lbl" htmlFor="pb-outline">Sections <span className="muted">(optional, one per line)</span></label>
          <textarea id="pb-outline" rows={4} value={form.outline} onChange={e => setForm({ ...form, outline: e.target.value })} placeholder={'Read chapters 1–3\nPractice problems : 40\nLab report\nFlashcards x120'} />
          <p className="muted pb-hint">A plain line is a checkbox. End a line with <kbd>: 40</kbd> to measure it as an amount (40 of something). You can change all of this later.</p>
        </div>}
        {(form.id ? !hasSections(editingBar || {}) : !parseOutline(form.outline).length) && <div className="pb-target"><label htmlFor="pb-target">Total to reach <span className="muted">(for a bar without sections)</span></label><input id="pb-target" inputMode="decimal" value={form.target} onChange={e => setForm({ ...form, target: e.target.value.replace(/[^\d.,]/g, '') })} placeholder="100" /></div>}
        <div className="trk-pick"><label>Icon</label><IconPicker value={form.icon} onChange={ic => setForm({ ...form, icon: ic })} size={20} /></div>
        <div className="trk-pick trk-pick-inline"><label>Color</label><ColorDot value={form.color} onChange={c => setForm({ ...form, color: c })} colors={CATEGORY_COLORS} /></div>
        <div className="trk-form-actions">
          <button className="primary-button" disabled={!form.name.trim()}>{form.id ? 'Save bar' : 'Create bar'}</button>
          <button type="button" className="quiet-button" onClick={() => setForm(null)}>Cancel</button>
          {form.id && <button type="button" className={`quiet-button trk-del ${armed === form.id ? 'armed' : ''}`} onClick={() => remove(form.id)} onBlur={() => setArmed('')}>{armed === form.id ? 'Delete this bar and its sections?' : 'Delete bar'}</button>}
        </div>
      </form>}

      {bars.length > 0 && <div className="pb-summary">
        <div><b>{bars.length}</b><span>bar{bars.length === 1 ? '' : 's'}</span></div>
        <div><b>{Math.round(stats.avg)}<small>%</small></b><span>average progress</span></div>
        <div><b>{stats.finished}<small>/{bars.length}</small></b><span>complete</span></div>
        <div className="pb-next">{stats.next ? <><b title={stats.next.b.name}>{stats.next.b.name}</b><span>{stats.next.d.text} · {stats.next.d.label}</span></> : <><b>No deadlines</b><span>Add a due date to a bar</span></>}</div>
        <div className="pb-filter" role="group" aria-label="Show">{[['all', 'All'], ['open', 'In progress'], ['done', 'Done']].map(([id, l]) => <button type="button" key={id} className={filter === id ? 'on' : ''} aria-pressed={filter === id} onClick={() => setFilter(id)}>{l}</button>)}</div>
      </div>}

      {!bars.length && !form && <div className="trk-empty"><span className="trk-empty-ico"><Glyph name="chart" size={34} /></span><strong>Make your first progress bar.</strong><p className="muted">Great for a thesis, a course, a book or a big project. Add sections like “Chapter 1” or “Lab report” and tick them off as you go.</p><button type="button" className="primary-button" onClick={() => setForm({ ...EMPTY, color: CATEGORY_COLORS[(bars.length * 5 + 7) % CATEGORY_COLORS.length] })}>+ New bar</button></div>}

      <div className="pb-list">
        {shown.map(b => <BarCard key={b.id} bar={b} actions={actions} plan={plan} setPlan={setPlan} update={update} move={move} index={bars.indexOf(b)} count={bars.length}
          onEdit={x => { setArmed(''); setForm({ id: x.id, name: x.name, unit: x.unit || '', target: String(x.target || 100), color: x.color, icon: glyphKey(x.icon), due: x.due || '', outline: '' }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />)}
        {bars.length > 0 && !shown.length && <p className="muted pb-none">Nothing here yet.</p>}
      </div>
    </div>
  )
}
