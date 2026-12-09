import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { addDays, fmt12, minToTime, toMin } from './lib.js'

// A calm, read-only card for one task: title, details, subtasks you can tick, notes laid out nicely and the linked event.
// "Edit" opens the full editor in the side panel. Click outside or press Escape to close.
const PRIORITY_LABEL = { urgent: 'Urgent', high: 'High priority', low: 'Low priority' }
const PART_LABEL = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }
const REPEAT_LABEL = { daily: 'Repeats daily', weekdays: 'Repeats on weekdays', weekly: 'Repeats weekly', monthly: 'Repeats monthly' }
const URL_RE = /(https?:\/\/[^\s<>"')]+)/g

// Turns plain notes into paragraphs with clickable links, without ever treating the text as HTML.
function Notes({ text }) {
  return text.split(/\n{2,}/).map((para, i) => (
    <p key={i}>{para.split('\n').map((line, j) => (
      <span key={j}>{j > 0 && <br />}{line.split(URL_RE).map((bit, k) => /^https?:\/\//.test(bit)
        ? <a key={k} href={bit} target="_blank" rel="noopener noreferrer">{bit.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>
        : bit)}</span>
    ))}</p>
  ))
}

export default function TaskPreview({ row, tagColor, events, today, onEdit, onClose, onToggle, onToggleSub, onFocus, onDelete, onOpenCalendar }) {
  const m = row.m
  const card = useRef(null)
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const before = document.activeElement
    card.current?.focus()
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); if (before && before.focus) before.focus() }
  }, [])
  const subDone = m.subtasks.filter(s => s.done).length
  const pct = m.subtasks.length ? Math.round(subDone / m.subtasks.length * 100) : 0
  const linked = events.find(e => String(e.taskId) === row.id || (m.eventId && String(e.id) === m.eventId))
  const dueDiff = m.due ? Math.round((new Date(`${m.due}T12:00:00`) - new Date(`${today}T12:00:00`)) / 864e5) : null
  const dueText = dueDiff === null ? '' : dueDiff === 0 ? 'Due today' : dueDiff === 1 ? 'Due tomorrow' : dueDiff === -1 ? 'Was due yesterday' : dueDiff < 0 ? `${-dueDiff} days overdue` : dueDiff < 7 ? `Due ${new Date(`${m.due}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}` : `Due ${new Date(`${m.due}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
  const late = dueDiff !== null && dueDiff < 0 && !row.completed
  const target = document.querySelector('.app-shell') || document.body
  return createPortal(
    <div className="tv-back" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <section className="tv-card" ref={card} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Task: ${row.text}`}>
        <header className="tv-head">
          <button type="button" className={`tv-check p-${m.priority} ${row.completed ? 'on' : ''}`} onClick={onToggle} aria-pressed={row.completed} aria-label={row.completed ? 'Mark as not done' : 'Mark as done'}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 8.4l2.9 2.9 5.6-6.2" /></svg>
          </button>
          <div className="tv-title">
            <small>{row.completed ? 'Done' : 'Task'}</small>
            <h2 className={row.completed ? 'done' : ''}>{row.text}</h2>
          </div>
          <button type="button" className="icon-button tv-x" aria-label="Close" onClick={onClose}>×</button>
        </header>

        <div className="tv-body">
          <div className="tv-chips">
            {dueText && <span className={`tv-chip due ${late ? 'late' : ''}`}>{dueText}</span>}
            {PRIORITY_LABEL[m.priority] && <span className={`tv-chip pri p-${m.priority}`}>{PRIORITY_LABEL[m.priority]}</span>}
            {m.list && m.list !== 'Inbox' && <span className="tv-chip">In {m.list}</span>}
            {m.part && <span className="tv-chip">{PART_LABEL[m.part]}</span>}
            {REPEAT_LABEL[m.repeat] && <span className="tv-chip">{REPEAT_LABEL[m.repeat]}</span>}
            {m.tags.map(t => <span key={t} className="tv-chip tag" style={{ '--tc': tagColor(t) }}><i />{t}</span>)}
            {!dueText && !m.tags.length && !m.part && m.list === 'Inbox' && !PRIORITY_LABEL[m.priority] && <span className="tv-chip quiet">No date or tags yet</span>}
          </div>

          {m.subtasks.length > 0 && (
            <section className="tv-sec" aria-label="Subtasks">
              <div className="tv-sec-head"><h3>Subtasks</h3><span>{subDone} of {m.subtasks.length}</span></div>
              <div className="tv-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
              <ul className="tv-subs">
                {m.subtasks.map(s => (
                  <li key={s.id} className={s.done ? 'done' : ''}>
                    <button type="button" className={`t-check small ${s.done ? 'on' : ''}`} aria-pressed={s.done} aria-label={s.done ? 'Mark subtask not done' : 'Mark subtask done'} onClick={() => onToggleSub(s.id)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 8.4l2.9 2.9 5.6-6.2" /></svg></button>
                    <span>{s.text}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {m.notes.trim() && (
            <section className="tv-sec" aria-label="Notes">
              <div className="tv-sec-head"><h3>Notes</h3></div>
              <div className="tv-notes"><Notes text={m.notes.trim()} /></div>
            </section>
          )}

          {linked && (
            <section className="tv-sec" aria-label="On your calendar">
              <div className="tv-event">
                <span className="tv-event-dot" aria-hidden="true" />
                <span className="tv-event-tx"><strong>{linked.title}</strong><small>{new Date(`${linked.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, {linked.time ? `${fmt12(linked.time)} to ${fmt12(minToTime(toMin(linked.time) + (linked.duration || 60)))}` : 'all day'}</small></span>
                <button type="button" className="quiet-button" onClick={() => onOpenCalendar(linked.date)}>Open</button>
              </div>
            </section>
          )}

          {!m.subtasks.length && !m.notes.trim() && !linked && <p className="tv-empty">Nothing else here yet. Use Edit to add notes, subtasks or a calendar time.</p>}
        </div>

        <footer className="tv-foot">
          <button type="button" className={`quiet-button tv-del ${armed ? 'armed' : ''}`} onClick={() => armed ? onDelete() : setArmed(true)} onBlur={() => setArmed(false)}>{armed ? 'Click again to delete' : 'Delete'}</button>
          <span className="tv-foot-main">
            <button type="button" className="outline-button" onClick={onEdit}>Edit</button>
            {!row.completed && <button type="button" className="primary-button" onClick={onFocus}>Start focus</button>}
          </span>
        </footer>
      </section>
    </div>,
    target
  )
}
