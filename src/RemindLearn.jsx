import { useEffect, useMemo, useState } from 'react'
import { getKV, setKV, useKV } from './synced.js'
import { addDays, buzz, fmt12, pad, todayKey } from './lib.js'
import { notify } from './notify.js'

// Two tabs of the quick panel.
// Remind: one line + one tap sets a reminder (stored in ip-reminders, fired by useReminderTicker as a notification).
// Learn: write what you learned today (saved with your check-in answers in ip-prompts), try to recall what you learned
// yesterday before peeking, or jump into a quick quiz.

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
const inMin = n => Date.now() + n * 60000
const atClock = (h, m = 0, plusDays = 0) => { const d = new Date(); d.setDate(d.getDate() + plusDays); d.setHours(h, m, 0, 0); return d.getTime() }
const stamp = ms => {
  const d = new Date(ms); const t = `${fmt12(`${pad(d.getHours())}:${pad(d.getMinutes())}`)}`
  const k = todayKey(); const dk = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return dk === k ? `Today ${t}` : dk === addDays(k, 1) ? `Tomorrow ${t}` : `${d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${t}`
}
const localInput = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }

// Call once in the app: fires due reminders (also catches up on ones that came due while the app was closed).
export function useReminderTicker() {
  useEffect(() => {
    const tick = () => {
      const list = getKV('ip-reminders', []) || []; const now = Date.now()
      const due = list.filter(r => !r.fired && r.at <= now)
      if (!due.length) return
      setKV('ip-reminders', list.map(r => (due.includes(r) ? { ...r, fired: now } : r)).filter(r => !r.fired || now - r.fired < 864e5))
      due.forEach(r => notify({ type: 'remind', title: r.text, body: now - r.at > 10 * 60000 ? `Reminder from ${stamp(r.at)}` : 'Your reminder', priority: 'high', sound: 'chime', action: { label: 'Open reminders', quick: 'remind' } }))
    }
    tick(); const id = window.setInterval(tick, 15000)
    return () => window.clearInterval(id)
  }, [])
}

export function RemindTab() {
  const [list, setList] = useKV('ip-reminders', [])
  const [text, setText] = useState(''); const [custom, setCustom] = useState(false); const [when, setWhen] = useState(() => localInput(inMin(60)))
  const upcoming = useMemo(() => list.filter(r => !r.fired).sort((a, b) => a.at - b.at), [list])
  const recent = useMemo(() => list.filter(r => r.fired).sort((a, b) => b.fired - a.fired).slice(0, 3), [list])
  const hr = new Date().getHours()
  const chips = [['In 10 min', inMin(10)], ['In 30 min', inMin(30)], ['In 1 hour', inMin(60)], ...(hr < 18 ? [['This evening', atClock(18)]] : []), ['Tomorrow 9 AM', atClock(9, 0, 1)]]
  const add = at => { const t = text.trim(); if (!t) return; buzz(8); setList(cur => [...cur, { id: uid(), text: t.slice(0, 160), at }]); setText(''); setCustom(false) }
  return (
    <div className="rm">
      <div className="rm-field"><input value={text} onChange={e => setText(e.target.value)} placeholder="Remind me to…" aria-label="Reminder text" maxLength={160} autoComplete="off" onKeyDown={e => { if (e.key === 'Enter' && text.trim()) add(inMin(30)) }} /></div>
      <div className="rm-chips" role="group" aria-label="When">{chips.map(([l, at]) => <button type="button" key={l} disabled={!text.trim()} onClick={() => add(at)}>{l}</button>)}<button type="button" className={custom ? 'on' : ''} disabled={!text.trim()} onClick={() => setCustom(v => !v)}>Pick a time</button></div>
      {custom && <form className="rm-custom" onSubmit={e => { e.preventDefault(); const ms = new Date(when).getTime(); if (ms > Date.now()) add(ms) }}><input type="datetime-local" value={when} min={localInput(Date.now())} onChange={e => setWhen(e.target.value)} aria-label="Reminder time" /><button className="primary-button" disabled={!text.trim() || !(new Date(when).getTime() > Date.now())}>Set</button></form>}
      <div className="rm-head"><span>Coming up</span></div>
      {upcoming.length === 0 ? <p className="muted rm-empty">Nothing set. Type above and tap a time. It pops up as a notification, even when you are in another tab.</p> : <ul className="rm-list">{upcoming.map(r => <li key={r.id}><div><strong>{r.text}</strong><small>{stamp(r.at)}</small></div><button type="button" aria-label={`Delete reminder ${r.text}`} onClick={() => setList(cur => cur.filter(x => x.id !== r.id))}>×</button></li>)}</ul>}
      {recent.length > 0 && <><div className="rm-head"><span>Recently fired</span></div><ul className="rm-list done">{recent.map(r => <li key={r.id}><div><strong>{r.text}</strong><small>{stamp(r.at)}</small></div><button type="button" aria-label="Set again in 1 hour" title="Set again in 1 hour" onClick={() => setList(cur => [...cur.filter(x => x.id !== r.id), { id: uid(), text: r.text, at: inMin(60) }])}>↻</button></li>)}</ul></>}
    </div>
  )
}

export function LearnTab({ quizDeckId, onQuiz }) {
  const [answers, setAnswers] = useKV('ip-prompts', {})
  const today = todayKey()
  const [text, setText] = useState(''); const [saved, setSaved] = useState(false)
  const learnOn = k => ((answers || {})[k] || []).filter(e => e.kind === 'learn' && e.a)
  const todays = learnOn(today)
  // what to recall: yesterday first, then 3 and 7 days ago
  const items = useMemo(() => [1, 3, 7].flatMap(n => learnOn(addDays(today, -n)).map(e => ({ ...e, n }))), [answers, today]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0); const [tried, setTried] = useState(''); const [shown, setShown] = useState(false)
  const cur = items[Math.min(i, Math.max(0, items.length - 1))]
  const save = () => {
    const a = text.trim(); if (!a) return; buzz(8)
    setAnswers(c => { const all = { ...(c || {}) }; all[today] = [...(all[today] || []), { q: 'What did you learn today that you want to remember?', a: a.slice(0, 400), t: Date.now(), kind: 'learn' }].slice(-30); return all })
    setText(''); setSaved(true); window.setTimeout(() => setSaved(false), 2200)
  }
  const next = () => { setI(x => (x + 1) % Math.max(1, items.length)); setTried(''); setShown(false) }
  return (
    <div className="lr">
      <section className="lr-card">
        <div className="rm-head"><span>Write it down</span>{todays.length > 0 && <em>{todays.length} saved today</em>}</div>
        <p className="lr-q">What did you learn today?</p>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={3} maxLength={400} placeholder="Say it in your own words. One sentence is plenty." aria-label="What you learned" onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save() }} />
        <div className="lr-row"><button type="button" className="primary-button" disabled={!text.trim()} onClick={save}>{saved ? 'Saved ✓' : 'Save'}</button><small className="muted">I will ask you about it tomorrow.</small></div>
      </section>
      <section className="lr-card">
        <div className="rm-head"><span>Test yourself</span>{items.length > 1 && <em>{Math.min(i, items.length - 1) + 1} of {items.length}</em>}</div>
        {!cur ? <p className="muted rm-empty">Nothing from yesterday yet. Write what you learn tonight and it comes back here tomorrow.</p> : <>
          <p className="lr-q">{cur.n === 1 ? 'Yesterday' : `${cur.n} days ago`} you wrote something down. What was it?</p>
          <textarea value={tried} onChange={e => setTried(e.target.value)} rows={2} placeholder="Try it from memory first…" aria-label="What you remember" disabled={shown} />
          {shown ? <div className="lr-reveal"><b>{cur.a}</b><div className="lr-row"><button type="button" className="outline-button" onClick={next}>{items.length > 1 ? 'Next' : 'Done'}</button></div></div> : <div className="lr-row"><button type="button" className="primary-button" onClick={() => setShown(true)}>{tried.trim() ? 'Check my answer' : 'Show me'}</button>{items.length > 1 && <button type="button" className="quiet-button" onClick={next}>Skip</button>}</div>}
        </>}
        {quizDeckId && onQuiz && <button type="button" className="outline-button lr-quiz" onClick={() => onQuiz(quizDeckId)}>Quiz me on a flashcard deck</button>}
      </section>
    </div>
  )
}
