import { useMemo, useState } from 'react'
import Glyph, { Bars, Face } from './Glyph.jsx'
import { useKV } from './synced.js'
import { buzz, fmt12, minToTime, todayKey as getToday } from './lib.js'

// "Start": the place to begin. Pick your energy, see the hardest thing on your list, and send it to Focus or the Day plan.
// Everything here is read from Tasks, Calendar and the Day plan; the small log (energy, what you started) stays on this device.
const LOG = 'ip-start-log'
const readLog = () => { try { const v = JSON.parse(window.localStorage.getItem(LOG)); return v && typeof v === 'object' ? v : {} } catch { return {} } }
const ENERGY = [[1, 'Drained', 'Keep it light. Pick the smallest task and give it ten minutes.'], [2, 'Low', 'Ease in with something quick, then build up.'], [3, 'Steady', 'A good day for one focused block on the main task.'], [4, 'Good', 'Use it. Do the hardest thing first.'], [5, 'Charged', 'Protect the next hour for the hardest thing.']]
const MOOD = [[1, 'Rough'], [2, 'Meh'], [3, 'Okay'], [4, 'Good'], [5, 'Great']]
const STEP_SETS = [
  [/read|chapter|article|paper|textbook/i, ['Skim the headings and the summary first', 'Read one section and mark what matters', 'Write two sentences about it in your own words']],
  [/essay|write|draft|report|outline|thesis/i, ['Write a messy first line, no editing', 'List the three points you want to make', 'Fill in one point fully, then stop and breathe']],
  [/problem|homework|hw|exercise|worksheet|math|calc|physics|chem/i, ['Do the first problem only', 'Check it against the answer or notes', 'Do the next two without peeking']],
  [/study|review|exam|test|quiz|flashcard|memor|revise/i, ['Close the book and list what you remember', 'Check what you missed', 'Quiz yourself on the gaps']],
  [/email|message|reply|call|text/i, ['Write the one line you must say', 'Add the details', 'Send it before you reread it twice']],
  [/lab|project|present|slides|deck|poster/i, ['Open the file and list what is left', 'Do the smallest missing piece', 'Save, and note the next step for later']],
]
const GENERIC = ['Open it and see what comes next', 'Set a two-minute goal and begin', 'Work until the timer ends', 'Write down what is left']
const stepsFor = text => (STEP_SETS.find(([re]) => re.test(text)) || [null, GENERIC])[1]
const WARM = [['Water', 'Drink a glass of water'], ['Phone away', 'Put your phone out of reach'], ['One tab', 'Close every tab you do not need'], ['Stretch', 'Stand and stretch for a minute']]
const BREAKS = ['Walk', 'Stretch', 'Snack', 'Look outside']
const readAny = (k, f) => { try { const v = JSON.parse(window.localStorage.getItem(k)); return v ?? f } catch { return f } }
const agoText = ts => { const n = Math.round((Date.now() - ts) / 86400000); return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago` }
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
const dayShort = d => d.toLocaleDateString(undefined, { weekday: 'narrow' })
const keyOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function Start({ tasks = [], meta = {}, events = [], dueCards = 0, focusToday = 0, onStartFocus, onPlanned, onGo }) {
  const today = getToday()
  const [log, setLogState] = useState(readLog)
  const [pick, setPick] = useState('')
  const [plan, setPlan] = useKV('ip-dayplan', { items: [], done: {}, skips: {}, hideEvents: false, hideTasks: false })
  const entry = log[today] || {}
  const save = patch => setLogState(cur => { const next = { ...cur, [today]: { ...cur[today], ...patch } }; const keep = Object.fromEntries(Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-120)); try { window.localStorage.setItem(LOG, JSON.stringify(keep)) } catch { /* optional */ } return keep })

  const ranked = useMemo(() => tasks.filter(t => !t.completed).map(t => {
    const m = meta[String(t.id)] || {}; const due = m.due || ''
    const days = due ? Math.round((new Date(`${due}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000) : null
    let score = 0; const why = []
    if (days !== null && days < 0) { score += 40; why.push('Overdue') } else if (days === 0) { score += 30; why.push('Due today') } else if (days !== null && days <= 3) { score += 14; why.push(`Due in ${days} day${days === 1 ? '' : 's'}`) }
    if (m.priority === 'urgent') { score += 35; why.push('Urgent') } else if (m.priority === 'high') { score += 25; why.push('High priority') } else if (m.priority === 'low') score -= 6
    if (String(t.text || '').length > 70) score += 3
    return { t, score, why, short: String(t.text || '').length }
  }).sort((a, b) => b.score - a.score), [tasks, meta, today])

  const lead = ranked.find(r => String(r.t.id) === pick) || ranked[0]
  const level = entry.energy || 0
  const mood = entry.mood || 0
  const mode = !level && !mood ? 'none' : (level && level <= 2) || (mood && mood <= 2) ? 'gentle' : level >= 4 && (!mood || mood >= 3) ? 'push' : 'steady'
  const MODES = {
    none: ['Pick your energy', 'Tap how you feel and I will suggest where to begin.', 25],
    gentle: ['A gentle start', 'Go easy. Start with something small, keep sessions short, and let a little momentum build.', 15],
    steady: ['A steady start', 'A good day for one focused block. Begin with something that matters, then a quick win.', 25],
    push: ['Make it count', 'You have the energy. Spend the first block on the hardest thing while you are sharp.', 45],
  }
  const [modeTitle, modeTip, modeDur] = MODES[mode]
  const byShort = [...ranked].sort((a, b) => a.short - b.short)
  const options = useMemo(() => {
    const out = []; const add = (r, tag) => { if (r && !out.some(o => o.r === r)) out.push({ r, tag }) }
    if (mode === 'gentle') { add(byShort[0], 'Quick win'); add(byShort.find(r => r.score > 0 && r.short < 60), 'Easy and useful'); add(ranked[0], 'When you are ready') }
    else if (mode === 'push') { add(ranked[0], 'Hardest first'); add(ranked[1], 'Next up'); add(byShort[0], 'Quick win after') }
    else { add(ranked[0], 'Most important'); add(byShort[0], 'Quick win'); add(ranked[1], 'Next up') }
    ranked.forEach(r => { if (out.length < 3) add(r, 'Also open') })
    return out.slice(0, 3)
  }, [ranked, mode]) // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = ranked.find(r => String(r.t.id) === pick) || options[0]?.r || null
  const others = ranked.filter(r => !options.some(o => o.r === r))
  const estimate = r => (r ? (r.short <= 28 ? 15 : r.short <= 60 ? 25 : 40) : modeDur)

  // plan builder
  const [build, setBuild] = useState(null)
  const openBuild = r => { const dur = Math.min(estimate(r), mode === 'gentle' ? 15 : 60); setBuild({ id: String(r.t.id), dur, start: 'now', custom: '', steps: stepsFor(String(r.t.text)).map(t => ({ t, on: true })), extra: '', warm: [], brk: '' }) }
  const bump = (patch) => setBuild(b => ({ ...b, ...patch }))

  const slot = () => { const d = new Date(); let m = d.getHours() * 60 + Math.ceil((d.getMinutes() + 1) / 15) * 15; if (m > 23 * 60) m = 23 * 60; return m }
  const startMinutes = b => { if (b.start === 'custom' && b.custom) { const [h, m] = b.custom.split(':').map(Number); return h * 60 + m } if (b.start === 'hour') return Math.min(22 * 60, slot() + 60); if (b.start === 'tonight') return 19 * 60; return slot() }
  const planIt = (r, minutes = 25) => {
    const it = { id: uid(), title: String(r.t.text).slice(0, 120), time: minToTime(slot()), dur: minutes, repeat: 'none', date: today, color: '' }
    setPlan(cur => ({ items: [], done: {}, skips: {}, ...(cur || {}), items: [...((cur || {}).items || []), it] }))
    save({ planned: [...(entry.planned || []), String(r.t.id)] }); buzz(8); onPlanned?.()
  }
  const confirmBuild = () => {
    const r = ranked.find(x => String(x.t.id) === build.id); if (!r) return
    const t0 = startMinutes(build); const items = [{ id: uid(), title: String(r.t.text).slice(0, 120), time: minToTime(t0), dur: build.dur, repeat: 'none', date: today, color: '' }]
    if (build.brk) items.push({ id: uid(), title: `Break: ${build.brk.toLowerCase()}`, time: minToTime(t0 + build.dur), dur: 5, repeat: 'none', date: today, color: '' })
    setPlan(cur => ({ items: [], done: {}, skips: {}, ...(cur || {}), items: [...((cur || {}).items || []), ...items] }))
    const steps = [...build.steps.filter(x => x.on).map(x => x.t), ...(build.extra.trim() ? [build.extra.trim()] : [])]
    save({ planned: [...(entry.planned || []), build.id], plans: { ...(entry.plans || {}), [build.id]: { steps, done: [], time: minToTime(t0), dur: build.dur, warm: build.warm } } })
    buzz(8); setBuild(null); onPlanned?.()
  }
  const toggleStep = (id, i) => { const p = (entry.plans || {})[id]; if (!p) return; const done = p.done.includes(i) ? p.done.filter(x => x !== i) : [...p.done, i]; save({ plans: { ...entry.plans, [id]: { ...p, done } } }); buzz(5) }
  const startIt = r => { save({ started: String(r.t.id), hard: String(lead?.t.id || '') }); buzz(10); onStartFocus?.(r.t.id) }

  const sched = [...events.map(e => ({ k: `e${e.id}`, time: e.time || '', dur: e.duration || 60, label: e.title, kind: 'event' })), ...((plan?.items || []).filter(i => i.date === today && (!i.repeat || i.repeat === 'none')).map(i => ({ k: `p${i.id}`, time: i.time || '', dur: i.dur || 25, label: i.title, kind: 'plan' })))].sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).slice(0, 7)
  const nowStr = (() => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` })()
  const reviewLog = readAny('ip-review-log', []); const focusLog = readAny('ip-focus-log', {})
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = keyOf(d); const L = log[k] || {}
    const reviews = Array.isArray(reviewLog) ? reviewLog.filter(r => keyOf(new Date(r.t)) === k).length : 0
    const fv = focusLog && focusLog[k]; const focus = typeof fv === 'number' ? fv : fv ? Number(fv.sessions || fv.n || fv.count || 1) : 0
    const n = (L.energy || L.started || (L.planned || []).length ? 1 : 0) + Math.min(6, Math.ceil(reviews / 8)) + Math.min(6, focus * 2)
    return { k, l: dayShort(d), n, on: n > 0, reviews, focus, today: k === today } })
  let streak = 0; for (let i = week.length - 1; i >= 0; i--) { if (week[i].on) streak++; else if (i === week.length - 1) continue; else break }
  const lastTest = (() => { const h = readAny('ip-test-history', []); return Array.isArray(h) && h.length ? h[h.length - 1] : null })()
  const dueNow = ranked.filter(r => r.why.includes('Overdue') || r.why.includes('Due today')).length

  return (
    <div className="st">
      <div className="st-col">
        <section className="st-card">
          <header><h2>How is your energy?</h2><span className="st-sub">{modeTitle}</span></header>
          <div className="st-energy" role="radiogroup" aria-label="Energy">{ENERGY.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={level === v} className={level === v ? 'on' : ''} onClick={() => { save({ energy: level === v ? 0 : v }); buzz(5) }}><Bars level={v} size={20} /><small>{l}</small></button>)}</div>
          <p className="st-tip">{modeTip}</p>
          {mode !== 'none' && <div className="st-warm" aria-label="Warm-up"><b>Before you start</b>{(mode === 'gentle' ? WARM : WARM.slice(0, 3)).map(([k, t]) => { const on = (entry.warm || []).includes(k); return <button type="button" key={k} className={on ? 'on' : ''} aria-pressed={on} title={t} onClick={() => { save({ warm: on ? entry.warm.filter(x => x !== k) : [...(entry.warm || []), k] }); buzz(5) }}>{on && <Glyph name="check" size={12} />}{k}</button> })}</div>}
        </section>

        <section className="st-card st-lead">
          <header><h2>{mode === 'gentle' ? 'Pick something small' : mode === 'push' ? 'Where to spend your best hour' : 'Choose where to begin'}</h2>{ranked.length > 0 && <span className="st-sub">{ranked.length} open</span>}</header>
          {options.length ? <>
            <div className="st-opts" role="radiogroup" aria-label="Suggested tasks">{options.map(({ r, tag }) => { const on = chosen === r; return <button type="button" key={r.t.id} role="radio" aria-checked={on} className={`st-opt ${on ? 'on' : ''}`} onClick={() => { setPick(String(r.t.id)); if (build) setBuild(null); buzz(5) }}>
              <span className="st-opt-tag">{tag}</span><strong>{r.t.text}</strong>
              <span className="st-why">{r.why.length ? r.why.map(w => <i key={w} className={/Overdue|Urgent/.test(w) ? 'hot' : ''}>{w}</i>) : <i>No deadline</i>}<i>about {estimate(r)} min</i></span>
            </button> })}</div>
            {chosen && !build && (() => { const sp = (entry.plans || {})[String(chosen.t.id)]; return <>
              {sp && <div className="st-plan"><header><b>Your plan</b><small>{fmt12(sp.time)} · {sp.dur} min</small></header><ul>{sp.steps.map((x, i) => <li key={i}><button type="button" className={sp.done.includes(i) ? 'on' : ''} onClick={() => toggleStep(String(chosen.t.id), i)} aria-pressed={sp.done.includes(i)}><span className="st-box">{sp.done.includes(i) && <Glyph name="check" size={12} />}</span>{x}</button></li>)}</ul></div>}
              <div className="st-actions">
                <button type="button" className="primary-button" onClick={() => startIt(chosen)}><Glyph name="clock" size={16} /> Start focus</button>
                <button type="button" className="outline-button" onClick={() => openBuild(chosen)}><Glyph name="cal" size={16} /> {sp ? 'Replan' : 'Plan it'}</button>
                <button type="button" className="quiet-button" onClick={() => { const i = ranked.findIndex(r => r === chosen); setPick(String(ranked[(i + 1) % ranked.length].t.id)); buzz(5) }}>Show another</button>
              </div>
              <p className="st-twomin"><Glyph name="spark" size={14} /> Stuck? Do just <b>two minutes</b>: open it and {String(stepsFor(String(chosen.t.text))[0]).replace(/^./, c => c.toLowerCase())}.</p>
            </> })()}
            {build && chosen && <div className="st-build">
              <header><h3>Plan: {chosen.t.text}</h3><button type="button" className="quiet-button" onClick={() => setBuild(null)}>Cancel</button></header>
              <div className="st-field"><span>How long</span><div className="st-chips">{[10, 15, 25, 45, 60].map(d => <button type="button" key={d} className={build.dur === d ? 'on' : ''} onClick={() => bump({ dur: d })}>{d} min</button>)}</div></div>
              <div className="st-field"><span>When</span><div className="st-chips">{[['now', 'Next slot'], ['hour', 'In an hour'], ['tonight', 'Tonight 7 pm'], ['custom', 'Pick time']].map(([id, l]) => <button type="button" key={id} className={build.start === id ? 'on' : ''} onClick={() => bump({ start: id })}>{l}</button>)}{build.start === 'custom' && <input type="time" className="st-time" aria-label="Start time" value={build.custom} onChange={e => bump({ custom: e.target.value })} />}</div></div>
              <div className="st-field"><span>Steps</span><ul className="st-steps">{build.steps.map((x, i) => <li key={i}><button type="button" className={x.on ? 'on' : ''} aria-pressed={x.on} onClick={() => bump({ steps: build.steps.map((y, k) => k === i ? { ...y, on: !y.on } : y) })}><span className="st-box">{x.on && <Glyph name="check" size={12} />}</span>{x.t}</button></li>)}</ul>
                <input className="st-add" value={build.extra} onChange={e => bump({ extra: e.target.value })} placeholder="Add your own step" aria-label="Add your own step" /></div>
              <div className="st-field"><span>Then a break</span><div className="st-chips">{BREAKS.map(b => <button type="button" key={b} className={build.brk === b ? 'on' : ''} onClick={() => bump({ brk: build.brk === b ? '' : b })}>{b}</button>)}</div></div>
              <div className="st-actions"><button type="button" className="primary-button" onClick={confirmBuild}><Glyph name="check" size={16} /> Add to Day plan</button>
                <button type="button" className="outline-button" onClick={() => { confirmBuild(); startIt(chosen) }}><Glyph name="clock" size={16} /> Plan and start now</button></div>
            </div>}
          </> : <div className="st-empty"><strong>Nothing open.</strong><p className="muted">Add a task and it will be ranked here.</p><button type="button" className="outline-button" onClick={() => onGo?.('tasks')}>Open Tasks</button></div>}
        </section>

        {others.length > 0 && <section className="st-card">
          <header><h2>Everything else</h2><span className="st-sub">Tap to choose it instead</span></header>
          <ul className="st-list">{others.slice(0, 5).map(r => <li key={r.t.id}><button type="button" className="st-row" onClick={() => { setPick(String(r.t.id)); buzz(5) }}><span className="st-dot" data-hot={r.score >= 30 ? '1' : '0'} /><span className="st-rt">{r.t.text}</span>{r.why[0] && <small>{r.why[0]}</small>}</button><button type="button" className="st-mini" aria-label={`Focus on ${r.t.text}`} title="Start a focus session on this" onClick={() => startIt(r)}><Glyph name="clock" size={15} /></button><button type="button" className="st-mini" aria-label={`Plan ${r.t.text}`} title="Plan it" onClick={() => { setPick(String(r.t.id)); openBuild(r) }}><Glyph name="cal" size={15} /></button></li>)}</ul>
        </section>}
      </div>

      <div className="st-col">
        <section className="st-card">
          <header><h2>Today</h2><button type="button" className="quiet-button" onClick={() => onGo?.('calendar')}>Calendar</button></header>
          {sched.length ? <ul className="st-sched">{sched.map(s => <li key={s.k} className={`${s.kind} ${s.time && s.time < nowStr ? 'past' : ''}`}><time>{s.time ? fmt12(s.time) : 'All day'}</time><span>{s.label}</span><small>{s.kind === 'plan' ? 'Plan' : 'Event'}</small></li>)}</ul> : <p className="muted st-none">Nothing scheduled yet. Choose “Plan it” on a task and it will show up here.</p>}
        </section>

        <section className="st-card st-study">
          <header><h2>Study</h2><span className="st-sub">{dueCards ? `${dueCards} card${dueCards === 1 ? '' : 's'} due` : 'All caught up'}</span></header>
          <div className="st-study-body">
            <button type="button" className={dueCards ? 'primary-button' : 'outline-button'} onClick={() => onGo?.('flashcards')}><Glyph name="brain" size={16} /> {dueCards ? `Review ${dueCards} card${dueCards === 1 ? '' : 's'}` : 'Open Study'}</button>
            {lastTest ? <p className="st-last"><b>{lastTest.pct}%</b> on your last practice test <span>{lastTest.right}/{lastTest.total} · {agoText(lastTest.t)}</span></p> : <p className="st-last muted">No practice tests yet. A short one is a good way to find gaps.</p>}
          </div>
        </section>

        <section className="st-card">
          <header><h2>Momentum</h2><span className="st-sub">Last 7 days</span></header>
          <div className="st-week v2">{week.map(d => <span key={d.k} className={`${d.on ? 'on' : ''} ${d.today ? 'now' : ''}`} title={d.on ? `${d.reviews} cards reviewed${d.focus ? `, ${d.focus} focus session${d.focus === 1 ? '' : 's'}` : ''}` : 'Nothing logged'}><i style={{ '--h': Math.min(100, d.n * 14) }} />{d.l}</span>)}</div>
          <div className="st-stats">
            <div><strong>{streak}</strong><small>day streak</small></div>
            <div><strong>{dueNow}</strong><small>due or late</small></div>
            <div><strong>{focusToday}</strong><small>focus today</small></div>
            <button type="button" onClick={() => onGo?.('flashcards')}><strong>{dueCards}</strong><small>cards due</small></button>
          </div>
        </section>
      </div>
    </div>
  )
}
