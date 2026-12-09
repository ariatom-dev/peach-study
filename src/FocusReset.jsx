import { useEffect, useState } from 'react'

// "Back on track": one question, then a short activity matched to the answer.
const CAUSES = [
  { id: 'tired', label: 'Tired', hint: 'Eyes heavy, mind foggy', title: 'Wake your body up', steps: ['Stand up and roll your shoulders for ten seconds.', 'Drink a glass of water.', 'Look at something far away for twenty seconds.', 'Two minutes of light movement: stretch, walk, or stairs.'], timer: 120 },
  { id: 'phone', label: 'Distracted', hint: 'Pulled to my phone or tabs', title: 'Clear the distractions', steps: ['Put your phone face down, out of arm’s reach.', 'Close every tab you are not using right now.', 'Write the one thing you are doing on a sticky note.', 'Set a 10 minute timer and do only that.'], timer: 0 },
  { id: 'overwhelmed', label: 'Overwhelmed', hint: 'Too much, can’t pick', title: 'Shrink it to one step', steps: ['Name the single task that matters most today.', 'Write its first five minutes of work, nothing more.', 'Ignore everything else until that is done.'], timer: 0, pick: true },
  { id: 'stuck', label: 'Stuck or bored', hint: 'Can’t get going', title: 'Just start, badly', steps: ['Tell yourself you only need five minutes.', 'Open the work and write or solve one ugly attempt.', 'Keep going if it clicks; stop if it does not.'], timer: 300 },
  { id: 'stressed', label: 'Stressed', hint: 'Anxious or tense', title: 'Slow your breathing', steps: ['Breathe in for 4, hold for 4, out for 4, hold for 4.', 'Repeat for about two minutes.', 'Then pick the next small thing and begin.'], timer: 120, breathe: true },
]

const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function FocusReset({ tasks = [], onBack, onPickTask }) {
  const [cause, setCause] = useState(null)
  const [done, setDone] = useState({})
  const [left, setLeft] = useState(0)
  const [run, setRun] = useState(false)
  const c = CAUSES.find(x => x.id === cause)

  useEffect(() => {
    if (!run) return undefined
    const id = window.setInterval(() => setLeft(v => { if (v <= 1) { window.clearInterval(id); setRun(false); return 0 } return v - 1 }), 1000)
    return () => window.clearInterval(id)
  }, [run])

  const choose = id => { setCause(id); setDone({}); setRun(false); setLeft(CAUSES.find(x => x.id === id)?.timer || 0) }
  const allDone = c && c.steps.every((_, i) => done[i])

  if (!c) return (
    <div className="panel fr-card">
      <div className="panel-heading"><div><h2>What is pulling you off track?</h2><p className="muted">Pick the closest one. You will get a short activity to reset.</p></div></div>
      <div className="fr-causes">{CAUSES.map(x => <button type="button" key={x.id} className="fr-cause" onClick={() => choose(x.id)}><strong>{x.label}</strong><small>{x.hint}</small></button>)}</div>
    </div>
  )
  return (
    <div className="panel fr-card">
      <div className="panel-heading"><div><h2>{c.title}</h2><p className="muted">Feeling: {c.label.toLowerCase()}</p></div><button type="button" className="quiet-button" onClick={() => setCause(null)}>Change</button></div>
      {c.breathe && <div className={`fr-breath ${run ? 'on' : ''}`} aria-hidden="true"><span /></div>}
      {c.timer > 0 && <div className="fr-timer"><strong>{mmss(left)}</strong><button type="button" className="outline-button" onClick={() => { if (left === 0) setLeft(c.timer); setRun(r => !r) }}>{run ? 'Pause' : left === 0 || left === c.timer ? 'Start' : 'Resume'}</button></div>}
      <ol className="fr-steps">{c.steps.map((s, i) => <li key={s}><label><input type="checkbox" checked={!!done[i]} onChange={e => setDone(d => ({ ...d, [i]: e.target.checked }))} /><span>{s}</span></label></li>)}</ol>
      {c.pick && <div className="fr-pick"><span className="muted">Pick what you are working on:</span>{tasks.filter(t => !t.completed).slice(0, 6).map(t => <button type="button" key={t.id} className="outline-button" onClick={() => onPickTask?.(String(t.id))}>{t.text}</button>)}{!tasks.some(t => !t.completed) && <span className="muted">No open tasks yet.</span>}</div>}
      <div className="fr-foot"><button type="button" className="primary-button" onClick={onBack}>{allDone ? 'Back to focus' : 'Skip to focus'}</button></div>
    </div>
  )
}
