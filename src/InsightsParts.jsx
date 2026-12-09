import { useMemo, useState } from 'react'
import Glyph from './Glyph.jsx'
import { addDays } from './lib.js'

// Pieces for the Check-in and Stats tabs.
export const MOODS = ['Rough', 'Meh', 'Okay', 'Good', 'Great']
const MOUTH = ['M8 16.500c1.500-2.200 6.500-2.200 8 0', 'M8.500 16c2-1.200 5-1.200 7 0', 'M8.500 15.500h7', 'M8 14.500c1.500 2.200 6.500 2.200 8 0', 'M7.500 14c.3 3 2.200 4.500 4.500 4.500s4.200-1.500 4.500-4.500Z']

export function Face({ level, size = 28 }) {
  return <svg className="jx-face" data-m={level} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9.500" /><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" /><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" /><path d={MOUTH[level - 1]} />
  </svg>
}

function MiniRing({ done, total }) {
  const R = 15, C = 2 * Math.PI * R
  return <span className="jx-ring" title={`${done} of ${total} done`}>
    <svg viewBox="0 0 40 40"><circle className="trk" cx="20" cy="20" r={R} /><circle className="arc" cx="20" cy="20" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - done / total)} transform="rotate(-90 20 20)" /></svg>
    <b>{done}<small>/{total}</small></b>
  </span>
}

const longDay = k => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
const shortDay = k => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

export function JournalPanel({ journal, setEntry, todayK }) {
  const [day, setDay] = useState(todayK)
  const entry = journal[day] || {}
  const isToday = day === todayK
  const keys = useMemo(() => Array.from({ length: 30 }, (_, i) => addDays(todayK, -(29 - i))), [todayK])
  const steps = (entry.mood ? 1 : 0) + (entry.goal ? 1 : 0) + (entry.note ? 1 : 0)
  const week = keys.slice(-7).map(k => journal[k] || {})
  const moods = week.filter(j => j.mood).map(j => j.mood)
  const avg = moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : 0
  const goals = week.filter(j => j.goal); const goalsDone = goals.filter(j => j.goalDone).length
  const notes = week.filter(j => j.note).length
  const recent = Object.entries(journal).filter(([, j]) => j.note || j.goal).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 4)
  const step = n => { const k = addDays(day, n); if (k <= todayK) setDay(k) }
  return <div className="panel journal-panel jx">
    <div className="panel-heading">
      <div><h2>Daily check-in</h2><p className="muted">A 20-second log so the numbers have context. Saved on this device.</p></div>
      <MiniRing done={steps} total={3} />
    </div>

    <div className="jx-daybar">
      <button type="button" className="jx-nav" aria-label="Previous day" onClick={() => step(-1)}><Glyph name="chevdown" size={16} /></button>
      <div className="jx-daytitle"><strong>{isToday ? 'Today' : shortDay(day)}</strong><small>{longDay(day)}</small></div>
      <button type="button" className="jx-nav next" aria-label="Next day" disabled={isToday} onClick={() => step(1)}><Glyph name="chevdown" size={16} /></button>
      {!isToday && <button type="button" className="quiet-button" onClick={() => setDay(todayK)}>Back to today</button>}
    </div>

    <div className="jx-block">
      <label id="jx-mood-l">How {isToday ? 'are you feeling today' : 'did you feel'}?</label>
      <div className="jx-moods" role="radiogroup" aria-labelledby="jx-mood-l">{MOODS.map((m, i) => <button type="button" key={m} role="radio" aria-checked={entry.mood === i + 1} className={entry.mood === i + 1 ? 'on' : ''} data-m={i + 1} onClick={() => setEntry(day, { mood: entry.mood === i + 1 ? 0 : i + 1 })}><Face level={i + 1} size={30} /><span>{m}</span></button>)}</div>
    </div>

    <div className="jx-block">
      <label htmlFor="j-goal">One thing to get done {isToday ? 'today' : 'that day'}</label>
      <div className={`jx-goal ${entry.goalDone ? 'done' : ''}`}>
        <button type="button" className="jx-tick" role="checkbox" aria-checked={!!entry.goalDone} aria-label="Mark it done" disabled={!entry.goal} onClick={() => setEntry(day, { goalDone: !entry.goalDone })}>{entry.goalDone ? <Glyph name="check" size={15} /> : null}</button>
        <input id="j-goal" value={entry.goal || ''} onChange={e => setEntry(day, { goal: e.target.value })} placeholder="e.g. Finish the chapter 10 flashcards" maxLength={120} />
      </div>
    </div>

    <div className="jx-block">
      <label htmlFor="j-note">How did studying go?</label>
      <textarea id="j-note" rows={4} value={entry.note || ''} onChange={e => setEntry(day, { note: e.target.value })} placeholder="What clicked? What was hard? What will you try tomorrow?" />
      <small className="jx-saved">{entry.note || entry.goal || entry.mood ? <><Glyph name="check" size={12} /> Saved on this device</> : 'Everything you write saves as you type.'}</small>
    </div>

    <div className="jx-block">
      <label>Last 30 days <small className="muted">· tap a day to look back or fill it in</small></label>
      <div className="jx-strip">{keys.map(k => { const j = journal[k]; return <button type="button" key={k} data-m={j?.mood || 0} className={`${k === day ? 'sel-day' : ''} ${j?.goal && j.goalDone ? 'won' : ''}`} title={`${shortDay(k)}: ${j?.mood ? MOODS[j.mood - 1] : 'no check-in'}${j?.goal ? `, goal ${j.goalDone ? 'done' : 'not done'}` : ''}`} aria-label={`${shortDay(k)} check-in`} onClick={() => setDay(k)} /> })}</div>
    </div>

    <div className="jx-week">
      <div><b>{moods.length ? MOODS[Math.round(avg) - 1] : '–'}</b><span>average mood this week</span></div>
      <div><b>{goals.length ? <>{goalsDone}<small>/{goals.length}</small></> : '–'}</b><span>daily goals done</span></div>
      <div><b>{notes}<small>/7</small></b><span>days with a note</span></div>
    </div>

    {recent.length > 0 && <div className="jx-recent">
      <label>Recent entries</label>
      {recent.map(([k, j]) => <button type="button" key={k} onClick={() => setDay(k)}>
        <span className="jx-r-face" data-m={j.mood || 0}>{j.mood ? <Face level={j.mood} size={22} /> : <Glyph name="pen" size={15} />}</span>
        <span className="jx-r-text"><strong>{shortDay(k)}{j.goal ? ` · ${j.goalDone ? 'goal done' : 'goal open'}` : ''}</strong><small>{j.note || j.goal}</small></span>
      </button>)}
    </div>}
  </div>
}

export function Highlights({ items }) {
  if (!items.length) return null
  return <div className="stx-hl" aria-label="Highlights">{items.map(([icon, text]) => <span key={text}><Glyph name={icon} size={14} />{text}</span>)}</div>
}
