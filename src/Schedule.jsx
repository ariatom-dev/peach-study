import { useEffect, useMemo, useState } from 'react'
import { addDays, fmt12, keyOf, todayKey } from './lib.js'
import Select from './Select.jsx'
import DatePicker from './DatePicker.jsx'

// Study scheduling. A scheduled session is a normal calendar event (kind "study") that points at a deck,
// so it shows up on the Calendar, can be dragged around, and uses the calendar's reminders.

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const REPEATS = [['once', 'Just once'], ['daily', 'Every day'], ['weekdays', 'Weekdays (Mon to Fri)'], ['weekly', 'Every week']]
const DEFAULT_COUNT = { once: 1, daily: 7, weekdays: 5, weekly: 4 }
const dayLabel = key => new Date(`${key}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

export function buildDates(start, repeat, count) {
  const out = []; if (!start) return out
  let key = start; let guard = 0
  const n = repeat === 'once' ? 1 : Math.max(1, Math.min(60, count || 1))
  while (out.length < n && guard++ < 400) {
    const dow = new Date(`${key}T12:00:00`).getDay()
    if (repeat === 'weekdays' && (dow === 0 || dow === 6)) { key = addDays(key, 1); continue }
    out.push(key)
    key = addDays(key, repeat === 'weekly' ? 7 : 1)
  }
  return out
}

export function upcomingStudy(events, decks, limit = 50) {
  const now = new Date(); const today = keyOf(now); const nowMin = now.getHours() * 60 + now.getMinutes()
  const decksById = Object.fromEntries(decks.map(d => [d.id, d]))
  return events
    .filter(e => e.deckId && decksById[e.deckId] && e.date && (e.date > today || (e.date === today && (!e.time || Number(e.time.slice(0, 2)) * 60 + Number(e.time.slice(3, 5)) + (e.duration || 60) > nowMin))))
    .sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')))
    .slice(0, limit)
    .map(e => ({ ...e, deck: decksById[e.deckId] }))
}

export function ScheduleModal({ decks, defaultDeckId, onClose, onCreate }) {
  const [deckId, setDeckId] = useState(defaultDeckId || decks[0]?.id || '')
  const [date, setDate] = useState(() => addDays(todayKey(), 0))
  const [time, setTime] = useState('18:00')
  const [duration, setDuration] = useState('25')
  const [repeat, setRepeat] = useState('once')
  const [count, setCount] = useState(DEFAULT_COUNT.once)
  const [remind, setRemind] = useState('10')
  const [amount, setAmount] = useState('')
  const deck = decks.find(d => d.id === deckId)
  const dates = useMemo(() => buildDates(date, repeat, Number(count)), [date, repeat, count])
  useEffect(() => { const key = e => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [onClose])
  const pickRepeat = v => { setRepeat(v); setCount(DEFAULT_COUNT[v]) }
  const create = e => {
    e.preventDefault()
    if (!deck || !dates.length) return
    const events = dates.map(d => ({ id: uid(), title: `Study: ${deck.name}`, date: d, time, duration: Number(duration) || 25, kind: 'study', description: `Flashcards${amount ? ` · ${amount} cards` : ''}`, remind, deckId: deck.id }))
    onCreate(events)
  }
  return (
    <div className="sched-scrim" role="dialog" aria-modal="true" aria-label="Schedule study" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <form className="sched-box" onSubmit={create}>
        <header><div><h2>Schedule study</h2><p className="muted">Pick a deck and when to study it. Sessions are added to your calendar, with a reminder.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close">×</button></header>
        <label htmlFor="sc-deck">Deck</label>
        <Select id="sc-deck" value={deckId} onChange={e => setDeckId(e.target.value)}>{decks.map(d => <option key={d.id} value={d.id}>{d.name} ({d.cards.length} {d.cards.length === 1 ? "card" : "cards"})</option>)}</Select>
        <div className="sched-two">
          <div><label htmlFor="sc-date">Start date</label><DatePicker id="sc-date" value={date} min={todayKey()} onChange={e => setDate(e.target.value)} required /></div>
          <div><label htmlFor="sc-time">Time</label><input id="sc-time" type="time" value={time} onChange={e => setTime(e.target.value)} required /></div>
        </div>
        <div className="sched-two">
          <div><label htmlFor="sc-rep">Repeat</label><Select id="sc-rep" value={repeat} onChange={e => pickRepeat(e.target.value)}>{REPEATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
          {repeat !== 'once' ? <div><label htmlFor="sc-count">Number of sessions</label><input id="sc-count" type="number" min="2" max="60" value={count} onChange={e => setCount(e.target.value)} /></div>
            : <div><label htmlFor="sc-dur">Length</label><Select id="sc-dur" value={duration} onChange={e => setDuration(e.target.value)}>{['10', '15', '25', '45', '60'].map(v => <option key={v} value={v}>{v} minutes</option>)}</Select></div>}
        </div>
        {repeat !== 'once' && <div className="sched-two"><div><label htmlFor="sc-dur">Length</label><Select id="sc-dur" value={duration} onChange={e => setDuration(e.target.value)}>{['10', '15', '25', '45', '60'].map(v => <option key={v} value={v}>{v} minutes</option>)}</Select></div><div><label htmlFor="sc-rem">Reminder</label><Select id="sc-rem" value={remind} onChange={e => setRemind(e.target.value)}><option value="">No reminder</option><option value="0">At the start time</option><option value="10">10 minutes before</option><option value="30">30 minutes before</option><option value="60">1 hour before</option></Select></div></div>}
        {repeat === 'once' && <div className="sched-two"><div><label htmlFor="sc-rem">Reminder</label><Select id="sc-rem" value={remind} onChange={e => setRemind(e.target.value)}><option value="">No reminder</option><option value="0">At the start time</option><option value="10">10 minutes before</option><option value="30">30 minutes before</option><option value="60">1 hour before</option></Select></div><div><label htmlFor="sc-amt">Cards to review (optional)</label><input id="sc-amt" type="number" min="1" max="500" placeholder="All due cards" value={amount} onChange={e => setAmount(e.target.value)} /></div></div>}
        <div className="sched-preview">
          {dates.length ? <><strong>{dates.length} {dates.length === 1 ? 'session' : 'sessions'}</strong><span>{dayLabel(dates[0])}{dates.length > 1 ? ` to ${dayLabel(dates[dates.length - 1])}` : ''} · {fmt12(time)}</span></> : <span>Choose a start date.</span>}
        </div>
        <div className="form-actions"><button type="submit" className="primary-button" disabled={!deck || !dates.length}>Add to calendar</button><button type="button" className="quiet-button" onClick={onClose}>Cancel</button></div>
      </form>
    </div>
  )
}

export function ScheduledSessions({ events, decks, onStart, onDelete, onSchedule, limit = 4, title = 'Scheduled study' }) {
  const list = upcomingStudy(events, decks, limit)
  const today = todayKey()
  return (
    <section className="panel sched-list">
      <div className="panel-heading"><div><h2>{title}</h2><p className="muted">Study sessions you planned. They also appear on your calendar.</p></div><button type="button" className="outline-button" onClick={() => onSchedule()}>Schedule study</button></div>
      {list.length ? list.map(e => (
        <div className="sched-row" key={e.id}>
          <span className={`sched-date ${e.date === today ? 'today' : ''}`}><b>{e.date === today ? 'Today' : dayLabel(e.date).split(',')[0]}</b><small>{e.date === today ? fmt12(e.time) : dayLabel(e.date).split(', ')[1]}</small></span>
          <span className="sched-what"><strong>{e.deck.name}</strong><small>{e.date === today ? '' : `${fmt12(e.time)} · `}{e.duration || 25} min · {e.deck.cards.length} cards</small></span>
          <button type="button" className="outline-button" onClick={() => onStart(e.deckId)}>Study now</button>
          <button type="button" className="quiet-button" onClick={() => onDelete(e.id)} aria-label={`Remove ${e.title}`}>Remove</button>
        </div>
      )) : <p className="muted sched-empty">Nothing scheduled yet. Pick a deck, a day and a time, and it lands on your calendar.</p>}
    </section>
  )
}
