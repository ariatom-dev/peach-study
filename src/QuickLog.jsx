import Glyph from './Glyph.jsx'
import { useMemo, useState } from 'react'
import { useKV } from './synced.js'
import { buzz, todayKey } from './lib.js'
import CheckIn from './CheckIn.jsx'
import { LearnTab, RemindTab } from './RemindLearn.jsx'

// The quick panel (open it from anywhere): "Check-in" (src/CheckIn.jsx) is a short, well-timed question that gets you moving,
// "Log" puts a number into any tracker in one tap. Keys: Q opens Check-in, L opens Log.

const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0 }
const fmt = n => (Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10))

function LogList({ onOpenTrackers }) {
  const [trackers] = useKV('ip-trackers', [])
  const [log, setLog] = useKV('ip-tracker-log', {})
  const today = todayKey()
  const [custom, setCustom] = useState(null)
  const valueOn = id => Number(log[id]?.[today]) || 0
  const bump = (id, delta) => { buzz(delta > 0 ? 8 : 5); setLog(cur => {
    const t = { ...(cur[id] || {}) }; const v = Math.max(0, Math.round(((Number(t[today]) || 0) + delta) * 100) / 100)
    if (v) t[today] = v; else delete t[today]
    return { ...cur, [id]: t }
  }) }
  const rows = useMemo(() => trackers.map(t => ({ t, v: valueOn(t.id) })), [trackers, log]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="qlog">
      <div className="qlog-head"><span>Today</span>{onOpenTrackers && <button type="button" className="qlog-link" onClick={onOpenTrackers}>Open trackers</button>}</div>
      {!rows.length
        ? <div className="qlog-empty"><p className="muted">Count anything yourself: pages read, glasses of water, problems solved.</p>{onOpenTrackers && <button type="button" className="outline-button" onClick={onOpenTrackers}>Make a tracker</button>}</div>
        : <div className="qlog-list">
          {rows.map(({ t, v }) => {
            const pct = t.goal ? Math.min(100, (v / t.goal) * 100) : 0
            const isCustom = custom?.id === t.id
            return (
              <div className={`qlog-row ${t.goal && v >= t.goal ? 'hit' : ''}`} key={t.id} style={{ '--tk': t.color }}>
                <span className="qlog-ico" aria-hidden="true"><Glyph name={t.icon} size={17} /></span>
                <div className="qlog-info"><strong>{t.name}</strong><div className="qlog-meter" aria-hidden="true"><i style={{ width: t.goal ? `${pct}%` : v ? '100%' : '0%', opacity: t.goal ? 1 : 0.45 }} /></div></div>
                <button type="button" className="qlog-val" title="Type an exact amount to add" onClick={() => setCustom(isCustom ? null : { id: t.id, v: '' })}><b>{fmt(v)}</b>{t.goal ? <small>/{fmt(t.goal)}</small> : null}</button>
                <div className="qlog-btns">
                  <button type="button" onClick={() => bump(t.id, -1)} disabled={v <= 0} aria-label={`Subtract one from ${t.name}`}>−</button>
                  <button type="button" className="plus" onClick={() => bump(t.id, 1)} aria-label={`Add one to ${t.name}`}>+1</button>
                  <button type="button" onClick={() => bump(t.id, 5)} aria-label={`Add five to ${t.name}`}>+5</button>
                </div>
                {isCustom && <form className="qlog-custom" onSubmit={e => { e.preventDefault(); const n = num(custom.v); if (n > 0) bump(t.id, n); setCustom(null) }}>
                  <input autoFocus inputMode="decimal" value={custom.v} onChange={e => setCustom({ id: t.id, v: e.target.value.replace(/[^\d.,]/g, '') })} placeholder={`Add ${t.unit || 'amount'}`} aria-label={`Amount to add to ${t.name}`} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setCustom(null) } }} />
                  <button className="primary-button" disabled={!(num(custom.v) > 0)}>Add</button>
                </form>}
              </div>
            )
          })}
        </div>}
    </div>
  )
}

export default function QuickLog({ tab = 'checkin', tasks = [], onOpenTrackers, onPlanned, events = [], quizDeckId, onQuiz }) {
  if (tab === 'remind') return <RemindTab />
  if (tab === 'learn') return <LearnTab quizDeckId={quizDeckId} onQuiz={onQuiz} />
  return tab === 'log' ? <LogList onOpenTrackers={onOpenTrackers} /> : <CheckIn key="ci" tasks={tasks} onPlanned={onPlanned} events={events} />
}
