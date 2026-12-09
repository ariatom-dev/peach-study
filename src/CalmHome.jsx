import { useMemo, useState } from 'react'
import { LunarIcon } from './LunarBits.jsx'
import './CalmHome.css'

// The Lunar Overview content from the sketch: date, status line and three cards. The frame (pill, dots, rail, moons) is LunarChrome.

const ordinal = n => { const s = ['th', 'st', 'nd', 'rd']; const v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]) }
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function Ring({ value, size = 44 }) {
  const r = 15; const len = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value || 0))
  return (
    <svg className="ch-ring" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <circle cx="20" cy="20" r={r} className="ch-ring-track" />
      <circle cx="20" cy="20" r={r} className="ch-ring-fill" strokeDasharray={`${len * v} ${len}`} transform="rotate(-90 20 20)" />
    </svg>
  )
}

const dayLabel = (key, todayKey) => {
  if (!key) return ''
  if (key === todayKey) return 'today'
  const d = new Date(`${key}T12:00:00`); const t = new Date(`${todayKey}T12:00:00`)
  const diff = Math.round((d - t) / 864e5)
  if (diff === 1) return 'tomorrow'
  if (diff < 0) return 'overdue'
  return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
}
const tapProps = go => ({ role: 'button', tabIndex: 0, onClick: go, onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go() } } })

export default function CalmHome({ now, tasks, cards, decks, events, upNext, coming, focus, onGo, onDay, onQuiz, onTimer }) {
  const [offset, setOffset] = useState(0)
  const shown = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const todayKey = dayKey(now)
  const evDays = useMemo(() => new Set(events.map(e => e.date)), [events])

  const lead = shown.getDay(); const total = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: total }, (_, i) => new Date(shown.getFullYear(), shown.getMonth(), i + 1))]

  const taskPct = tasks.total ? tasks.done / tasks.total : 0
  const cardPct = cards.total ? 1 - cards.due / cards.total : 0

  const status = [tasks.overdue ? `${tasks.overdue} ${tasks.overdue === 1 ? 'task' : 'tasks'} overdue` : '', cards.due ? `${cards.due} ${cards.due === 1 ? 'flashcard' : 'flashcards'} due` : ''].filter(Boolean).join(', ')
  const quizDecks = decks.slice(0, 2)
  const dateText = `${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long' })} ${ordinal(now.getDate())}`

  const step = i => ({ animationDelay: `${i * 60}ms` })

  return (
    <section className="ch" aria-label="Overview">
      <header className="ch-head">
        <h1 className="ch-date"><LunarIcon name="moon" size={46} className="ch-date-moon" />{dateText}</h1>
        <svg className="ch-squig hd" viewBox="0 0 280 14" aria-hidden="true"><path d="M3 8 C28 2 55 12 84 6 C112 1 140 11 170 6 C198 2 228 11 277 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        <p className="ch-status">{status || 'You are all caught up'}</p>
      </header>

      <div className="ch-cards">
        <div className="ch-stack">
          <button type="button" className="ch-card lc-hand ch-mini" style={step(0)} onClick={() => onGo('tasks')}>
            <Ring value={taskPct} />
            <span className="ch-mini-copy"><strong>tasks</strong><small>{tasks.total ? `${tasks.done} of ${tasks.total} done` : 'none yet'}</small></span>
          </button>
          <button type="button" className="ch-card lc-hand ch-mini" style={step(1)} onClick={() => onGo('flashcards')}>
            <Ring value={cardPct} />
            <span className="ch-mini-copy"><strong>flashcards</strong><small>{cards.total ? (cards.due ? `${cards.due} due` : 'all caught up') : 'no decks yet'}</small></span>
          </button>
        </div>

        <div className="ch-card lc-hand ch-cal" style={step(2)}>
          <div className="ch-cal-head">
            <button type="button" onClick={() => setOffset(o => o - 1)} aria-label="Previous month"><LunarIcon name="prev" size={22} /></button>
            <strong>{shown.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</strong>
            <button type="button" onClick={() => setOffset(o => o + 1)} aria-label="Next month"><LunarIcon name="next" size={22} /></button>
          </div>
          <div className="ch-cal-grid" role="grid">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="ch-dow">{d}</span>)}
            {cells.map((d, i) => d
              ? <button type="button" key={i} className={`ch-day ${dayKey(d) === todayKey ? 'today' : ''} ${evDays.has(dayKey(d)) ? 'has' : ''}`} onClick={() => onDay(dayKey(d))} aria-label={d.toDateString()}>{d.getDate()}</button>
              : <span key={i} />)}
          </div>
        </div>

        <div className="ch-card lc-hand ch-quiz" style={step(3)}>
          <strong className="ch-card-title">Mini quiz</strong>
          {quizDecks.length ? (
            <div className="ch-pills">
              <button type="button" className="ch-pill" onClick={() => onQuiz(quizDecks[0].id)}>flashcard quiz</button>
              {quizDecks.map(d => <button type="button" key={d.id} className="ch-pill alt" onClick={() => onQuiz(d.id)}>{d.name}</button>)}
              {decks.length > 2 && <button type="button" className="ch-pill ghost" onClick={() => onGo('flashcards')}>more topics</button>}
            </div>
          ) : (
            <div className="ch-pills">
              <span className="ch-hint">A quiz needs a deck with at least 2 cards.</span>
              <button type="button" className="ch-pill" onClick={() => onGo('flashcards')}>open study</button>
            </div>
          )}
        </div>
      </div>

      <div className="ch-cards ch-row2">
        <div className="ch-card lc-hand ch-focus" style={step(4)}>
          <strong className="ch-card-title">focus today</strong>
          <div className="ch-big"><b>{focus.sessions}</b><span>{focus.sessions === 1 ? 'session' : 'sessions'}</span></div>
          <small className="ch-sub">{focus.streak ? `${focus.streak} day study streak` : 'start a streak today'}</small>
          <button type="button" className="ch-pill" onClick={onTimer}>{focus.running ? 'pause timer' : 'start focus'}</button>
        </div>

        <div className="ch-card lc-hand ch-next" style={step(5)} {...tapProps(() => onGo('tasks'))}>
          <strong className="ch-card-title">up next</strong>
          {upNext.length ? (
            <ul className="ch-list">{upNext.map(t => <li key={t.id}><i aria-hidden="true" /><span>{t.text}</span>{t.due && <small className={dayLabel(t.due, todayKey) === 'overdue' ? 'late' : ''}>{dayLabel(t.due, todayKey)}</small>}</li>)}</ul>
          ) : <span className="ch-hint">Nothing waiting. Add a task whenever you like.</span>}
        </div>

        <div className="ch-card lc-hand ch-coming" style={step(6)} {...tapProps(() => onGo('calendar'))}>
          <strong className="ch-card-title">coming up</strong>
          {coming.length ? (
            <ul className="ch-list">{coming.map(e => <li key={e.id}><i aria-hidden="true" /><span>{e.title}</span><small>{[dayLabel(e.date, todayKey), typeof e.time === 'string' ? e.time : ''].filter(Boolean).join(' ')}</small></li>)}</ul>
          ) : <span className="ch-hint">No events ahead. A free stretch.</span>}
        </div>
      </div>
    </section>
  )
}
