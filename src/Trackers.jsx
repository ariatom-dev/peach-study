import Glyph, { IconPicker, glyphKey } from './Glyph.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useKV } from './synced.js'
import DatePicker from './DatePicker.jsx'
import { addDays, todayKey } from './lib.js'
import { CATEGORY_COLORS } from './CalendarOptions.jsx'
import ColorDot from './ColorDot.jsx'
import { LineChart } from './InsightCharts.jsx'

// "My trackers": count anything you like, by hand (pages read, glasses of water, problems solved...).
// Definitions and daily numbers sync across your devices.

const uid = () => `tk${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const num = v => { const n = Number(String(v).replace(',', '.')); return Number.isFinite(n) ? n : NaN }
const fmt = n => (Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })
const EMPTY = { name: '', unit: '', goal: '', color: CATEGORY_COLORS[7], icon: 'target', kind: 'count' }
// One-tap starting points. 'habit' trackers are a simple done / not done each day.
const TEMPLATES = [
  { name: 'Water', unit: 'glasses', goal: 8, icon: 'target', color: 7, kind: 'count' },
  { name: 'Pages read', unit: 'pages', goal: 20, icon: 'book', color: 3, kind: 'count' },
  { name: 'Practice problems', unit: 'problems', goal: 10, icon: 'target', color: 1, kind: 'count' },
  { name: 'Workout', unit: '', goal: 1, icon: 'target', color: 5, kind: 'habit' },
  { name: 'Review flashcards', unit: '', goal: 1, icon: 'target', color: 2, kind: 'habit' },
]
const dayName = d => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

const modalHost = () => document.querySelector('.app-shell') || document.body

function RingIcon({ pct, icon, size }) {
  const R = 26, C = 2 * Math.PI * R
  return <span className="pbx-ring" style={{ width: size, height: size }} aria-hidden="true">
    <svg viewBox="0 0 64 64"><circle className="trk" cx="32" cy="32" r={R} /><circle className="arc" cx="32" cy="32" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, pct / 100)))} transform="rotate(-90 32 32)" /></svg>
    <span className="ic"><Glyph name={icon} size={Math.round(size * 0.31)} /></span>
  </span>
}

// Last 14 days as tiny bars. Days that reached the goal are solid.
function Spark({ t, vals, days, today, day }) {
  const max = Math.max(1, t.goal || 0, ...vals)
  return <div className="tkx-spark" aria-hidden="true">{vals.map((v, i) => <i key={days[i]} className={`${t.goal ? (v >= t.goal ? 'hit' : '') : (v > 0 ? 'hit' : '')} ${days[i] === day ? 'picked' : ''}`} style={{ height: `${Math.max(v > 0 ? 14 : 6, (v / max) * 100)}%` }} />)}</div>
}

function NumRing({ pct, big, small, size = 92 }) {
  const R = 26, C = 2 * Math.PI * R
  return <span className="pbx-ring tkx-numring" style={{ width: size, height: size }} role="img" aria-label={`${big}${small || ''}`}>
    <svg viewBox="0 0 64 64"><circle className="trk" cx="32" cy="32" r={R} /><circle className="arc" cx="32" cy="32" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, pct / 100)))} transform="rotate(-90 32 32)" /></svg>
    <span className="tkx-ringtxt"><b>{big}</b>{small ? <small>{small}</small> : null}</span>
  </span>
}
const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const dow = k => new Date(`${k}T12:00:00`).getDay()
// Longest run of days that met the goal (or had anything logged), over everything ever logged.
function longestRun(t, entries) {
  const keys = Object.keys(entries || {}).filter(k => (t.goal ? entries[k] >= t.goal : entries[k] > 0)).sort()
  let best = 0, run = 0, prev = null
  for (const k of keys) { run = prev && addDays(prev, 1) === k ? run + 1 : 1; if (run > best) best = run; prev = k }
  return best
}

export default function TrackersPanel({ range }) {
  const [trackers, setTrackers] = useKV('ip-trackers', [])
  const [log, setLog] = useKV('ip-tracker-log', {})        // { trackerId: { 'YYYY-MM-DD': number } }
  const today = todayKey()
  const [day, setDay] = useState(today)
  const [form, setForm] = useState(null)                   // null | { id?, ...fields }
  const [amounts, setAmounts] = useState({})
  const [tip, setTip] = useState({})
  const [armed, setArmed] = useState('')
  const [chartMode, setChartMode] = useKV('ip-tracker-chart', 'smooth')   // 'bar' | 'line' | 'smooth'
  const [expanded, setExpanded] = useState({})            // which cards show the 15-week heatmap
  const [editing, setEditing] = useState(null)             // { id, v } while typing an exact total
  const [openId, setOpenId] = useState(null)               // tracker shown in the popup
  const [view, setView] = useKV('ip-tracker-view', { filter: 'all', sort: 'manual' })
  const dragId = useRef(null)

  const days = useMemo(() => Array.from({ length: range }, (_, i) => addDays(today, -(range - 1 - i))), [range, today])
  const valueOn = (id, d) => Number(log[id]?.[d]) || 0
  const setValue = (id, d, v) => setLog(cur => { const t = { ...(cur[id] || {}) }; if (!v || v < 0) delete t[d]; else t[d] = Math.round(v * 100) / 100; return { ...cur, [id]: t } })
  const bump = (id, delta) => setValue(id, day, Math.max(0, valueOn(id, day) + delta))

  const save = e => {
    e.preventDefault()
    const name = form.name.trim(); if (!name) return
    const goal = form.goal === '' ? null : Math.max(0, num(form.goal)) || null
    const t = { id: form.id || uid(), name: name.slice(0, 40), unit: form.unit.trim().slice(0, 20), goal: form.kind === 'habit' ? 1 : goal, color: form.color, icon: form.icon || 'target', kind: form.kind === 'habit' ? 'habit' : 'count' }
    setTrackers(cur => form.id ? cur.map(x => x.id === form.id ? t : x) : [...cur, t])
    setForm(null)
  }
  const remove = id => {
    if (armed !== id) { setArmed(id); return }
    setTrackers(cur => cur.filter(x => x.id !== id)); setLog(cur => { const n = { ...cur }; delete n[id]; return n }); setArmed(''); setForm(null)
  }

  const stats = t => {
    const vals = days.map(d => valueOn(t.id, d)); const total = vals.reduce((a, b) => a + b, 0)
    const active = vals.filter(v => v > 0).length; const best = Math.max(0, ...vals)
    let streak = 0; for (let i = days.length - 1, skipToday = valueOn(t.id, today) === 0; i >= 0; i--) { if (i === days.length - 1 && skipToday) continue; const v = vals[i]; if (t.goal ? v >= t.goal : v > 0) streak++; else break }
    const prevTotal = Array.from({ length: range }, (_, i) => valueOn(t.id, addDays(days[0], -(range - i)))).reduce((a, b) => a + b, 0)
    const delta = prevTotal > 0 ? ((total - prevTotal) / prevTotal) * 100 : null
    return { vals, total, active, best, avg: active ? total / active : 0, streak, delta }
  }
  const all = trackers.map(t => ({ t, s: stats(t) }))
  const goalTrackers = trackers.filter(t => t.goal)
  const hitToday = goalTrackers.filter(t => valueOn(t.id, today) >= t.goal).length
  const loggedToday = trackers.filter(t => valueOn(t.id, today) > 0).length
  const bestStreak = Math.max(0, ...all.map(x => x.s.streak))
  const weekKeys = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const weekLogged = weekKeys.map(k => trackers.filter(t => valueOn(t.id, k) > 0).length)
  const toLog = trackers.filter(t => valueOn(t.id, today) <= 0)
  const heroPct = !trackers.length ? 0 : goalTrackers.length ? (hitToday / goalTrackers.length) * 100 : (loggedToday / trackers.length) * 100
  const lastLogged = t => Object.keys(log[t.id] || {}).sort().pop() || ''
  const f = view.filter || 'all'; const sortBy = view.sort || 'manual'
  const shown = all.filter(({ t }) => f === 'all' || (f === 'todo' && valueOn(t.id, today) <= 0) || (f === 'habit' && t.kind === 'habit') || (f === 'count' && t.kind !== 'habit'))
    .sort((a, b) => (sortBy === 'streak' ? b.s.streak - a.s.streak : sortBy === 'recent' ? lastLogged(b.t).localeCompare(lastLogged(a.t)) : 0))
  const canDrag = sortBy === 'manual' && f === 'all' && trackers.length > 1
  const dropOn = overId => { const from = dragId.current; dragId.current = null; if (!from || from === overId) return; setTrackers(cur => { const a = [...cur]; const i = a.findIndex(x => x.id === from), j = a.findIndex(x => x.id === overId); if (i < 0 || j < 0) return cur; const [x] = a.splice(i, 1); a.splice(j, 0, x); return a }) }
  const moveT = (id, d) => setTrackers(cur => { const i = cur.findIndex(x => x.id === id), j = i + d; if (i < 0 || j < 0 || j >= cur.length) return cur; const n = [...cur]; [n[i], n[j]] = [n[j], n[i]]; return n })
  // Move a card one step earlier/later among the cards you can see (works with any filter, and on touch screens where dragging does not)
  const moveShown = (id, d) => { const ids = shown.map(x => x.t.id); const i = ids.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= ids.length) return; const other = ids[j]; setTrackers(cur => { const a = [...cur]; const x = a.findIndex(q => q.id === id), y = a.findIndex(q => q.id === other); if (x < 0 || y < 0) return cur; [a[x], a[y]] = [a[y], a[x]]; return a }) }
  const canOrder = sortBy === 'manual' && trackers.length > 1
  const commitTotal = t => { if (editing?.id === t.id) { const v = num(editing.v); if (editing.v.trim() !== '' && v >= 0) setValue(t.id, day, v); setEditing(null) } }

  const summaryDays = (t, n) => Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i)))
  const openT = trackers.find(x => x.id === openId) || null
  useEffect(() => {
    if (!openT || form) return undefined
    const key = e => { if (e.key === 'Escape') setOpenId(null) }
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key)
  }, [openT, form])
  useEffect(() => {
    if (!form) return undefined
    const key = e => { if (e.key === 'Escape') setForm(null) }
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key)
  }, [form])
  const editT = t => { setOpenId(null); setForm({ id: t.id, name: t.name, unit: t.unit, goal: t.goal ?? '', color: t.color, icon: glyphKey(t.icon), kind: t.kind || 'count' }) }
  const pctOf = (t, v, best) => (t.kind === 'habit' ? (v >= 1 ? 100 : 0) : t.goal ? (v / t.goal) * 100 : best > 0 ? (v / best) * 100 : 0)

  return (
    <div className="panel trk-panel tkx">
      <div className="panel-heading">
        <div><h2>My trackers</h2><p className="muted">Count anything yourself: pages read, problems solved, glasses of water. Press <kbd>L</kbd> anywhere to log a number fast.</p></div>
        <div className="trk-head-actions">
          <button type="button" className="outline-button trk-new" onClick={() => setForm({ ...EMPTY })}><Glyph name="plus" size={14} /> New tracker</button>
        </div>
      </div>

      {trackers.length > 0 && <div className="tkx-hero">
        <div className="tkx-today">
          <NumRing pct={heroPct} big={goalTrackers.length ? hitToday : loggedToday} small={`/${goalTrackers.length || trackers.length}`} />
          <div className="tkx-today-txt">
            <strong>{toLog.length === 0 ? 'Everything is logged' : `${toLog.length} left to log today`}</strong>
            <span className="muted">{goalTrackers.length ? `${hitToday} of ${goalTrackers.length} goals hit` : `${loggedToday} of ${trackers.length} logged`}</span>
            {toLog.length > 0 && <div className="tkx-chips">{toLog.slice(0, 4).map(t => <button type="button" key={t.id} style={{ '--tk': t.color }} onClick={() => setOpenId(t.id)}><Glyph name={t.icon} size={13} />{t.name}</button>)}{toLog.length > 4 && <em>+{toLog.length - 4}</em>}</div>}
          </div>
        </div>
        <div className="tkx-week" role="img" aria-label="Trackers logged each of the last 7 days">
          <span className="tkx-hlabel">This week</span>
          <div>{weekKeys.map((k, i) => <div key={k} className={k === today ? 'now' : ''}><i style={{ height: `${Math.max(8, (weekLogged[i] / Math.max(1, trackers.length)) * 100)}%` }} className={weekLogged[i] ? 'on' : ''} title={`${dayName(k)}: ${weekLogged[i]} of ${trackers.length} logged`} /><small>{LETTERS[dow(k)]}</small></div>)}</div>
        </div>
        <div className="tkx-kpis">
          <div><b>{bestStreak}</b><span>best streak<br />(days)</span></div>
          <div><b>{weekLogged.reduce((a, b) => a + b, 0)}</b><span>logs this<br />week</span></div>
        </div>
        <div className="trk-daybar"><span>Logging for</span><DatePicker aria-label="Day to log" required value={day} max={today} onChange={e => e.target.value && setDay(e.target.value)} />{day !== today && <button type="button" className="quiet-button" onClick={() => setDay(today)}>Back to today</button>}</div>
      </div>}

      {trackers.length > 1 && <div className="tkx-toolbar">
        <div className="tkx-filters" role="radiogroup" aria-label="Show">{[['all', 'All'], ['todo', 'To log today'], ['habit', 'Habits'], ['count', 'Counts']].map(([k, l]) => <button type="button" key={k} role="radio" aria-checked={f === k} className={f === k ? 'on' : ''} onClick={() => setView({ ...view, filter: k })}>{l}{k === 'todo' && toLog.length > 0 ? <em>{toLog.length}</em> : null}</button>)}</div>
        <label className="tkx-sort"><span>Sort</span><select value={sortBy} onChange={e => setView({ ...view, sort: e.target.value })} aria-label="Sort trackers"><option value="manual">My order</option><option value="streak">Longest streak</option><option value="recent">Last logged</option></select></label>
      </div>}

      {!trackers.length && <div className="trk-empty"><span className="trk-empty-ico"><Glyph name="chart" size={34} /></span><strong>Track the things only you care about.</strong><p className="muted">Make a tracker, then add to it each day (“I did 4 today”). It is separate from tasks, focus sessions and flashcards, so it is yours to use however you like.</p><button type="button" className="primary-button" onClick={() => setForm({ ...EMPTY })}>Create your first tracker</button></div>}

      <div className="tkx-grid">
        {shown.length === 0 && trackers.length > 0 && <p className="muted tkx-none">{f === 'todo' ? 'Everything is logged for today. Nice.' : 'No trackers match this filter.'}</p>}
        {shown.map(({ t, s }) => {
          const cur = valueOn(t.id, day); const habit = t.kind === 'habit'
          const d14 = summaryDays(t, 14); const v14 = d14.map(d => valueOn(t.id, d))
          const pct = pctOf(t, cur, s.best)
          return <article className="tkx-card" key={t.id} style={{ '--tk': t.color }} tabIndex={0} role="button" aria-label={`Open ${t.name}`} draggable={canDrag} onDragStart={e => { dragId.current = t.id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.id) }} onDragOver={e => { if (dragId.current && dragId.current !== t.id) e.preventDefault() }} onDrop={e => { e.preventDefault(); dropOn(t.id) }}
            onClick={e => { if (!e.target.closest('button,input')) setOpenId(t.id) }} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); setOpenId(t.id) } }}>
            {canOrder && <div className="tkx-move" role="group" aria-label={`Move ${t.name}`}><button type="button" aria-label={`Move ${t.name} earlier`} title="Move earlier" disabled={shown[0]?.t.id === t.id} onClick={() => moveShown(t.id, -1)}>‹</button><button type="button" aria-label={`Move ${t.name} later`} title="Move later" disabled={shown[shown.length - 1]?.t.id === t.id} onClick={() => moveShown(t.id, 1)}>›</button></div>}
            <div className="pbx-top">
              <RingIcon pct={pct} icon={t.icon} size={54} />
              <div className="pbx-title"><strong title={t.name}>{t.name}</strong><small>{habit ? 'Habit · once a day' : t.goal ? `Goal ${fmt(t.goal)} ${t.unit || 'times'} a day` : (t.unit || 'times')}</small></div>
              <div className="tkx-val">{habit ? <b className={cur >= 1 ? 'done' : ''}>{cur >= 1 ? 'Done' : 'Not yet'}</b> : <b>{fmt(cur)}{t.goal ? <small>/{fmt(t.goal)}</small> : null}</b>}</div>
            </div>
            {habit
              ? <div className="tkx-wk">{weekKeys.map(k => { const on = valueOn(t.id, k) >= 1; return <button type="button" key={k} className={`${on ? 'on' : ''} ${k === today ? 'now' : ''}`} aria-pressed={on} aria-label={`${dayName(k)}: ${on ? 'done' : 'not done'}`} title={dayName(k)} onClick={() => setValue(t.id, k, on ? 0 : 1)}><small>{LETTERS[dow(k)]}</small><i>{on ? <Glyph name="check" size={12} /> : null}</i></button> })}</div>
              : <Spark t={t} vals={v14} days={d14} today={today} day={day} />}
            <div className="pbx-foot">
              {s.streak > 0 ? <span className="tkx-streak"><Glyph name="flame" size={13} /> {s.streak} day{s.streak === 1 ? '' : 's'}</span> : <span className="tkx-streak off">{s.active ? `${s.active} of ${range} days` : 'No streak yet'}</span>}
              <span className="pbx-act">
                {habit
                  ? <button type="button" className={`pbx-btn ${cur >= 1 ? '' : 'go'}`} aria-pressed={cur >= 1} onClick={() => setValue(t.id, day, cur >= 1 ? 0 : 1)}><Glyph name="check" size={14} /> {cur >= 1 ? 'Undo' : day === today ? 'Done today' : 'Mark done'}</button>
                  : <>
                    <button type="button" className="pbx-btn" aria-label="Subtract one" disabled={cur <= 0} onClick={() => bump(t.id, -1)}><Glyph name="minus" size={13} /></button>
                    <button type="button" className="pbx-btn go" aria-label="Add one" onClick={() => bump(t.id, 1)}><Glyph name="plus" size={13} />1</button>
                    <button type="button" className="pbx-btn" aria-label="Add five" onClick={() => bump(t.id, 5)}>+5</button>
                  </>}
              </span>
            </div>
          </article>
        })}
      </div>

      {openT && createPortal(<TrackerDetail t={openT} range={range} day={day} setDay={setDay} today={today} valueOn={valueOn} setValue={setValue} bump={bump} chartMode={chartMode} setChartMode={setChartMode}
        idx={trackers.findIndex(x => x.id === openT.id)} count={trackers.length} onMove={d => moveT(openT.id, d)} onEdit={() => editT(openT)} onClose={() => setOpenId(null)} entries={log[openT.id] || {}}
        armed={armed === openT.id} onDelete={() => { if (armed !== openT.id) { setArmed(openT.id); return } remove(openT.id); setOpenId(null) }} onDisarm={() => setArmed('')} />, modalHost())}

      {form && createPortal(<div className="pbx-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setForm(null) }}>
        <form className="pbx-modal tkx-form" role="dialog" aria-label={form.id ? 'Edit tracker' : 'New tracker'} style={{ '--tk': form.color }} onSubmit={save}>
          <header className="pbx-head">
            <RingIcon pct={100} icon={form.icon || 'target'} size={64} />
            <div className="pbx-htitle"><h3>{form.id ? 'Edit tracker' : 'New tracker'}</h3><p>{form.id ? 'Change anything. Your numbers stay.' : 'Count anything you like, by hand.'}</p></div>
            <div className="pbx-hbtns"><button type="button" className="pbx-ib" title="Close" aria-label="Close" onClick={() => setForm(null)}><Glyph name="close" size={17} /></button></div>
          </header>
          <div className="pbx-scroll">
            {!form.id && <div className="trk-tpl"><span className="muted">Quick start</span>{TEMPLATES.map(tp => <button type="button" key={tp.name} onClick={() => setForm({ ...form, name: tp.name, unit: tp.unit, goal: String(tp.goal), icon: tp.icon, color: CATEGORY_COLORS[tp.color] || form.color, kind: tp.kind })}>{tp.name}</button>)}</div>}
            <div className="trk-kind" role="radiogroup" aria-label="Tracker type">{[['count', 'Count it', 'Numbers, like pages or glasses'], ['habit', 'Habit', 'Done or not, once a day']].map(([k, l, d]) => <button type="button" key={k} role="radio" aria-checked={(form.kind || 'count') === k} className={(form.kind || 'count') === k ? 'on' : ''} onClick={() => setForm({ ...form, kind: k })}><b>{l}</b><small>{d}</small></button>)}</div>
            <div className="trk-form-grid">
              <div><label htmlFor="trk-name">What are you counting?</label><input id="trk-name" autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Practice problems" maxLength={40} /></div>
              <div hidden={form.kind === 'habit'}><label htmlFor="trk-unit">Unit <span className="muted">(optional)</span></label><input id="trk-unit" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="e.g. problems" maxLength={20} /></div>
              <div hidden={form.kind === 'habit'}><label htmlFor="trk-goal">Daily goal <span className="muted">(optional)</span></label><input id="trk-goal" inputMode="decimal" value={form.goal} onChange={e => setForm({ ...form, goal: e.target.value.replace(/[^\d.,]/g, '') })} placeholder="e.g. 10" /></div>
            </div>
            <div className="trk-pick"><label>Icon</label><IconPicker value={form.icon} onChange={ic => setForm({ ...form, icon: ic })} size={19} /></div>
            <div className="trk-pick trk-pick-inline"><label>Color</label><ColorDot value={form.color} onChange={c => setForm({ ...form, color: c })} colors={CATEGORY_COLORS} /></div>
            <div className="trk-form-actions">
              <button className="primary-button" disabled={!form.name.trim()}>{form.id ? 'Save tracker' : 'Create tracker'}</button>
              <button type="button" className="quiet-button" onClick={() => setForm(null)}>Cancel</button>
            </div>
          </div>
        </form>
      </div>, modalHost())}
    </div>
  )
}

// The popup for one tracker: numbers, graph, logging, history.
function TrackerDetail({ entries, t, range, day, setDay, today, valueOn, setValue, bump, chartMode, setChartMode, idx, count, onMove, onEdit, onClose, armed, onDelete, onDisarm }) {
  const [rng, setRng] = useState(range > 14 ? range : 30)
  const [exact, setExact] = useState('')
  const habit = t.kind === 'habit'
  const days = useMemo(() => Array.from({ length: rng }, (_, i) => addDays(today, -(rng - 1 - i))), [rng, today])
  const vals = days.map(d => valueOn(t.id, d))
  const total = vals.reduce((a, b) => a + b, 0); const active = vals.filter(v => v > 0).length; const best = Math.max(0, ...vals)
  let streak = 0; for (let i = days.length - 1, skip = valueOn(t.id, today) === 0; i >= 0; i--) { if (i === days.length - 1 && skip) continue; const v = vals[i]; if (t.goal ? v >= t.goal : v > 0) streak++; else break }
  const prev = Array.from({ length: rng }, (_, i) => valueOn(t.id, addDays(days[0], -(rng - i)))).reduce((a, b) => a + b, 0)
  const delta = prev > 0 ? ((total - prev) / prev) * 100 : null
  const cur = valueOn(t.id, day)
  const pct = habit ? (cur >= 1 ? 100 : 0) : t.goal ? (cur / t.goal) * 100 : best > 0 ? (cur / best) * 100 : 0
  const hmStart = addDays(today, -(15 * 7 - 1)); const lead = new Date(`${hmStart}T12:00:00`).getDay()
  const hm = Array.from({ length: lead + 15 * 7 }, (_, i) => (i < lead ? null : addDays(hmStart, i - lead)))
  const hmMax = t.goal || Math.max(1, ...hm.filter(Boolean).map(k => valueOn(t.id, k)))
  const d90 = Array.from({ length: 90 }, (_, i) => addDays(today, -(89 - i)))
  const wdSum = Array(7).fill(0), wdCnt = Array(7).fill(0); d90.forEach(k => { wdSum[dow(k)] += valueOn(t.id, k); wdCnt[dow(k)]++ })
  const wd = wdSum.map((v, i) => (wdCnt[i] ? v / wdCnt[i] : 0)); const wdMax = Math.max(...wd); const wdBest = wd.indexOf(wdMax)
  const longest = longestRun(t, entries)
  const wk = Array.from({ length: 14 }, (_, i) => valueOn(t.id, addDays(today, -(13 - i)))); const lastWk = wk.slice(0, 7).reduce((a, b) => a + b, 0), thisWk = wk.slice(7).reduce((a, b) => a + b, 0)
  const hitDays = t.goal ? d90.filter(k => valueOn(t.id, k) >= t.goal).length : 0
  const goalDays = t.goal ? vals.filter(v => v >= t.goal).length : null
  const commit = () => { const v = num(exact); if (exact.trim() !== '' && v >= 0) setValue(t.id, day, v); setExact('') }
  return <div className="pbx-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="pbx-modal tkx-detail" role="dialog" aria-label={t.name} style={{ '--tk': t.color }}>
      <header className="pbx-head">
        <RingIcon pct={pct} icon={t.icon} size={84} />
        <div className="pbx-htitle"><h3>{t.name}</h3><p>{habit ? 'Habit · once a day' : t.goal ? `Goal ${fmt(t.goal)} ${t.unit || 'times'} a day` : (t.unit || 'times')}</p>{streak > 0 && <span className="tkx-streak"><Glyph name="flame" size={13} /> {streak} day streak</span>}</div>
        <div className="pbx-hbtns">
          <button type="button" className="pbx-ib" title="Edit this tracker" aria-label="Edit this tracker" onClick={onEdit}><Glyph name="pen" size={17} /></button>
          <button type="button" className="pbx-ib" title="Close" aria-label="Close" onClick={onClose}><Glyph name="close" size={17} /></button>
        </div>
      </header>
      <div className="pbx-scroll">
        <div className="tkx-tiles">
          <div><b>{habit ? (valueOn(t.id, today) >= 1 ? 'Done' : 'Not yet') : fmt(valueOn(t.id, today))}</b><span>today</span></div>
          <div><b>{habit ? `${active}` : fmt(total)}</b><span>{habit ? `days done` : 'total'}</span></div>
          <div><b>{habit ? `${Math.round((active / rng) * 100)}%` : fmt(active ? total / active : 0)}</b><span>{habit ? 'of days' : 'avg per active day'}</span></div>
          <div><b>{habit ? streak : fmt(best)}</b><span>{habit ? 'day streak' : 'best day'}</span></div>
          {goalDays != null && !habit && <div><b>{goalDays}<small>/{rng}</small></b><span>goal days</span></div>}
        </div>

        <section className="tkx-log">
          <div className="tkx-log-head"><h4>Log</h4><div className="trk-daybar"><DatePicker aria-label="Day to log" required value={day} max={today} onChange={e => e.target.value && setDay(e.target.value)} />{day !== today && <button type="button" className="quiet-button" onClick={() => setDay(today)}>Today</button>}</div></div>
          {habit
            ? <button type="button" className={`trk-check ${cur >= 1 ? 'done' : ''}`} aria-pressed={cur >= 1} onClick={() => setValue(t.id, day, cur >= 1 ? 0 : 1)}><Glyph name={cur >= 1 ? 'check' : 'plus'} size={15} />{cur >= 1 ? (day === today ? 'Done today' : 'Done') : (day === today ? 'Mark done today' : 'Mark done')}</button>
            : <div className="tkx-stepper">
              <button type="button" className="pbx-btn" aria-label="Subtract one" disabled={cur <= 0} onClick={() => bump(t.id, -1)}><Glyph name="minus" size={14} /></button>
              <input className="tkx-big" inputMode="decimal" value={exact !== '' ? exact : cur ? String(cur) : ''} placeholder="0" aria-label={`Exact total for ${t.name}`} onFocus={e => setExact(cur ? String(cur) : '')} onChange={e => setExact(e.target.value.replace(/[^\d.,]/g, ''))} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
              <button type="button" className="pbx-btn go" aria-label="Add one" onClick={() => bump(t.id, 1)}><Glyph name="plus" size={14} />1</button>
              {[5, 10].map(n => <button type="button" key={n} className="pbx-btn" onClick={() => bump(t.id, n)}>+{n}</button>)}
              <span className="tkx-unit">{t.unit}{t.goal ? ` · goal ${fmt(t.goal)}` : ''}</span>
            </div>}
        </section>

        {!habit && <section className="tkx-graph">
          <div className="tkx-graph-head">
            <div className="tkx-ranges" role="radiogroup" aria-label="How many days">{[14, 30, 90].map(n => <button type="button" key={n} role="radio" aria-checked={rng === n} className={rng === n ? 'on' : ''} onClick={() => setRng(n)}>{n} days</button>)}</div>
            <div className="trk-modes" role="radiogroup" aria-label="Graph style">{[['bar', 'barchart', 'Bars'], ['line', 'linechart', 'Line with points'], ['smooth', 'curvechart', 'Smooth line']].map(([k, ic, l]) => <button type="button" key={k} role="radio" aria-checked={chartMode === k} className={chartMode === k ? 'on' : ''} title={l} aria-label={l} onClick={() => setChartMode(k)}><Glyph name={ic} size={17} /></button>)}</div>
          </div>
          <LineChart values={vals} days={days} goal={t.goal || 0} color={t.color} selKey={day} onPick={setDay} mode={chartMode} unit={t.unit || ''} fmt={fmt} todayKey={today} />
          <p className="tkx-note">{fmt(total)} in {rng} days{delta != null ? <em className={`trk-delta ${delta >= 0 ? 'up' : 'down'}`} title={`Compared with the ${rng} days before`}>{delta >= 0 ? '▲' : '▼'} {Math.abs(Math.round(delta))}%</em> : null}</p>
        </section>}

        <section className="tkx-pat">
          <h4>Patterns <small>last 90 days</small></h4>
          <div className="tkx-pat-grid">
            <div className="tkx-wd" role="img" aria-label="Average per weekday">
              {wd.map((a, i) => <div key={i} className={i === wdBest && wdMax > 0 ? 'top' : ''}><i style={{ height: `${Math.max(4, (a / Math.max(wdMax, 0.0001)) * 100)}%` }} title={`${['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][i]}: ${fmt(a)}${t.unit ? ` ${t.unit}` : ''} on average`} /><small>{LETTERS[i]}</small></div>)}
            </div>
            <ul className="tkx-rec">
              <li><Glyph name="star" size={14} /><span>{wdMax > 0 ? <>Your best day is <b>{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][wdBest]}</b></> : 'Log a few days to see your best weekday'}</span></li>
              <li><Glyph name="flame" size={14} /><span>Longest streak <b>{longest} day{longest === 1 ? '' : 's'}</b></span></li>
              <li><Glyph name="chart" size={14} /><span>This week <b>{fmt(thisWk)}</b>{lastWk > 0 || thisWk > 0 ? <> vs <b>{fmt(lastWk)}</b> last week</> : null}</span></li>
              {t.goal && !habit ? <li><Glyph name="target" size={14} /><span>Goal hit on <b>{hitDays}</b> of the last 90 days</span></li> : null}
            </ul>
          </div>
        </section>

        <section className="tkx-heat">
          <h4>Last 15 weeks <small>{dayName(day)}</small></h4>
          <div className="trk-heat" role="group" aria-label={`${t.name}, last 15 weeks`}>{hm.map((k, i) => k == null ? <i key={`b${i}`} className="blank" /> : (() => { const v = valueOn(t.id, k); const lvl = v <= 0 ? 0 : Math.min(4, Math.ceil((v / hmMax) * 4)); return <button type="button" key={k} className={`l${lvl} ${k === day ? 'sel' : ''}`} title={`${dayName(k)}: ${fmt(v)}${t.unit ? ` ${t.unit}` : ''}`} aria-label={`${dayName(k)}, ${fmt(v)}`} onClick={() => setDay(k)} /> })())}</div>
        </section>

        <div className="tkx-foot">
          <button type="button" className="quiet-button" disabled={idx === 0} onClick={() => onMove(-1)}><Glyph name="chevup" size={14} /> Move earlier</button>
          <button type="button" className="quiet-button" disabled={idx === count - 1} onClick={() => onMove(1)}><Glyph name="chevdown" size={14} /> Move later</button>
          <button type="button" className={`quiet-button trk-del ${armed ? 'armed' : ''}`} onClick={onDelete} onBlur={onDisarm}><Glyph name="trash" size={14} /> {armed ? 'Delete it and all its numbers?' : 'Delete tracker'}</button>
        </div>
      </div>
    </div>
  </div>
}
