import { useMemo, useState } from 'react'

// A small month for the Overview header: dots for events, rings for tasks due, today circled. Click a day to open it in the Calendar.
const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function MiniCalendar({ events, dueKeys, todayKey, onPick, onOpen }) {
  const [off, setOff] = useState(0)
  const base = new Date(`${todayKey}T12:00:00`)
  const shown = new Date(base.getFullYear(), base.getMonth() + off, 1)
  const evCount = useMemo(() => { const m = {}; events.forEach(e => { m[e.date] = (m[e.date] || 0) + 1 }); return m }, [events])
  const dueCount = useMemo(() => { const m = {}; dueKeys.forEach(k => { m[k] = (m[k] || 0) + 1 }); return m }, [dueKeys])
  const lead = shown.getDay()
  const total = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => new Date(shown.getFullYear(), shown.getMonth(), i + 1))]
  const ev = evCount[todayKey] || 0; const due = dueCount[todayKey] || 0
  const summary = [ev ? `${ev} ${ev === 1 ? 'event' : 'events'}` : '', due ? `${due} ${due === 1 ? 'task' : 'tasks'} due` : ''].filter(Boolean).join(', ') || 'A clear day'
  return (
    <aside className="ov2-cal" aria-label="Mini calendar">
      <div className="oc-head">
        <button type="button" className="oc-nav" onClick={() => setOff(o => o - 1)} aria-label="Previous month">‹</button>
        <strong>{shown.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" className="oc-nav" onClick={() => setOff(o => o + 1)} aria-label="Next month">›</button>
      </div>
      <div className="oc-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="oc-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />
          const k = keyOf(d); const e = evCount[k] || 0; const t = dueCount[k] || 0
          const label = `${d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${e ? `, ${e} ${e === 1 ? 'event' : 'events'}` : ''}${t ? `, ${t} ${t === 1 ? 'task' : 'tasks'} due` : ''}`
          return <button type="button" key={i} className={`oc-day ${k === todayKey ? 'today' : ''} ${e ? 'ev' : ''} ${t ? 'due' : ''}`} onClick={() => onPick(k)} aria-label={label} title={label}>{d.getDate()}</button>
        })}
      </div>
      <div className="oc-foot">
        <span><b>Today</b> {summary}</span>
        <span className="oc-key"><i className="ev" />events<i className="due" />due</span>
        {off !== 0 ? <button type="button" className="oc-link" onClick={() => setOff(0)}>Back to today</button> : <button type="button" className="oc-link" onClick={onOpen}>Open calendar</button>}
      </div>
    </aside>
  )
}
