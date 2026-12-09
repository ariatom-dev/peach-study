import { useState } from 'react'

const KEY = 'ip-import-log'
export const readImportLog = () => { try { const v = JSON.parse(window.localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }
export const addImportLog = entry => { try { window.localStorage.setItem(KEY, JSON.stringify([entry, ...readImportLog()].slice(0, 50))) } catch { /* optional */ } }
const writeLog = list => { try { window.localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* optional */ } }

// A history of calendar imports so a big import can be undone later: remove one import, or everything on the calendar.
export default function ImportLog({ events, setEvents, onToast, compact = false }) {
  const [log, setLog] = useState(readImportLog)
  const [armed, setArmed] = useState('')
  const counts = id => events.filter(e => e.importId === id).length
  const rows = log.map(l => ({ ...l, left: counts(l.id) }))
  const manual = events.filter(e => !e.importId).length
  const removeImport = id => {
    if (armed !== id) { setArmed(id); return }
    const n = counts(id); setEvents(cur => cur.filter(e => e.importId !== id)); const next = log.filter(l => l.id !== id); setLog(next); writeLog(next); setArmed(''); onToast?.(`Removed ${n} imported event${n === 1 ? '' : 's'}.`)
  }
  const removeAllImported = () => {
    if (armed !== 'all-imp') { setArmed('all-imp'); return }
    const n = events.filter(e => e.importId).length; setEvents(cur => cur.filter(e => !e.importId)); setLog([]); writeLog([]); setArmed(''); onToast?.(`Removed ${n} imported events.`)
  }
  const removeEverything = () => {
    if (armed !== 'all') { setArmed('all'); return }
    const n = events.length; setEvents([]); setLog([]); writeLog([]); setArmed(''); onToast?.(`Removed all ${n} events from your calendar.`)
  }
  const fmt = t => new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
  return (
    <div className={`il ${compact ? 'compact' : ''}`}>
      <div className="il-head"><strong>Import history</strong><span className="muted">{events.length} events on your calendar{manual !== events.length ? ` (${events.length - manual} imported)` : ''}</span></div>
      {rows.length === 0 ? <p className="muted il-empty">Imports you do from now on show up here, so you can remove a whole import in one click.</p> : <ul className="il-list">{rows.map(r => <li key={r.id}>
        <span className="il-info"><b>{r.name || 'Pasted events'}</b><small>{fmt(r.at)} · {r.count} added · {r.left} still on your calendar</small></span>
        <button type="button" className={`quiet-button il-del ${armed === r.id ? 'armed' : ''}`} disabled={!r.left} onClick={() => removeImport(r.id)} onBlur={() => setArmed('')}>{!r.left ? 'Removed' : armed === r.id ? `Remove ${r.left}?` : 'Remove'}</button>
      </li>)}</ul>}
      <div className="il-foot">
        {rows.some(r => r.left) && <button type="button" className={`quiet-button il-del ${armed === 'all-imp' ? 'armed' : ''}`} onClick={removeAllImported} onBlur={() => setArmed('')}>{armed === 'all-imp' ? 'Remove all imported events?' : 'Remove all imported events'}</button>}
        <button type="button" className={`quiet-button il-del ${armed === 'all' ? 'armed' : ''}`} disabled={!events.length} onClick={removeEverything} onBlur={() => setArmed('')}>{armed === 'all' ? `Delete all ${events.length} events?` : 'Delete every event'}</button>
      </div>
    </div>
  )
}
