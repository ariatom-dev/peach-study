import Glyph, { Face, Battery } from './Glyph.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useKV } from './synced.js'
import { addDays, buzz, fmt12, minToTime, todayKey } from './lib.js'
import CheckInHistory from './CheckInHistory.jsx'

// Check-in, touch edition.
// Ask: one short question at a time. Swipe the question left or right (or use the arrows / dots) to change it,
// pick Morning / Afternoon / Evening to see a different set, answer by tapping, typing or dictating.
// Journal: your streak, an energy chart for the week, every answer by day (delete, copy the week), and your own questions.
// Answers are saved in ip-prompts, your own questions in ip-custom-qs (both sync when you are signed in).

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
const KEEP_DAYS = 120

const QUESTIONS = {
  morning: [
    { kind: 'energy', q: 'How is your energy this morning?' },
    { kind: 'win', q: 'What would make today a win?', ph: 'One sentence is plenty' },
    { kind: 'hour', q: 'What will you work on first?', ph: 'e.g. Finish the orgo problem set' },
    { kind: 'avoid', q: 'Is something you keep putting off? Name it and the smallest first step.', ph: 'What are you putting off?', ph2: 'First step, e.g. open the doc and write one line' },
    { kind: 'text', q: 'What are you looking forward to today?', ph: 'Even a small thing' },
  ],
  afternoon: [
    { kind: 'energy', q: 'How is your energy right now?' },
    { kind: 'text', q: 'What did you finish since this morning?', ph: 'Count the small wins too' },
    { kind: 'hour', q: 'What will you work on next?', ph: 'e.g. Outline my essay' },
    { kind: 'avoid', q: 'Is something you keep putting off? Name it and the smallest first step.', ph: 'What are you putting off?', ph2: 'First step, e.g. open the doc and write one line' },
  ],
  evening: [
    { kind: 'mood', q: 'How was your day overall?' },
    { kind: 'win', q: 'What went well today?', ph: 'Even something small counts' },
    { kind: 'learn', q: 'What did you learn today that you want to remember?', ph: 'Say it in your own words' },
    { kind: 'tomorrow', q: 'What is the first thing you will do tomorrow?', ph: 'Future you will thank you' },
    { kind: 'text', q: 'What are you grateful for today?', ph: 'One thing is enough' },
  ],
}
const TAG = { energy: 'Energy', mood: 'Mood', win: 'Today’s win', hour: 'Next block', avoid: 'Putting off', learn: 'Learned', tomorrow: 'Tomorrow', text: 'Reflect' }
const PARTS = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']]
const PART = h => (h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening')
const PART_LABEL = { morning: 'Morning check-in', afternoon: 'Afternoon check-in', evening: 'Evening check-in' }
const TEXT_KINDS = ['hour', 'win', 'avoid', 'learn', 'tomorrow', 'text']
const ENERGY = [
  { v: 1, l: 'Drained', tip: 'Go light: tidy notes, a few flashcards, or a short walk first.' },
  { v: 2, l: 'Low', tip: 'Start with something easy to build momentum.' },
  { v: 3, l: 'Steady', tip: 'Good for steady work. Try one focused 25 minutes.' },
  { v: 4, l: 'Good', tip: 'Use it: do the hardest thing first.' },
  { v: 5, l: 'Charged', tip: 'Deep work time. Protect the next hour.' },
]
const MOOD = [
  { v: 1, l: 'Rough', tip: 'Thank you for being honest. Be gentle with yourself tonight.' },
  { v: 2, l: 'Meh', tip: 'Some days are like that. Rest counts.' },
  { v: 3, l: 'Okay', tip: 'A steady day is a good day.' },
  { v: 4, l: 'Good', tip: 'Nice. Notice what helped and do it again.' },
  { v: 5, l: 'Great', tip: 'A great day. Soak it in.' },
]
const DURS = [[30, '30 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']]
const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0) }
const norm = t => String(t || '').toLowerCase().replace(/^(start|begin|first step):?\s*/, '').replace(/[^a-z0-9 ]/g, '').trim()
const same = (a, b) => { const x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)) }
// First gap of `dur` minutes at or after `from` that does not overlap anything already on the plan or calendar.
const freeSlot = (dur, busy, from) => {
  let t = from
  for (const [st, en] of [...busy].sort((p, q) => p[0] - q[0])) { if (t + dur <= st) break; if (t < en) t = Math.ceil(en / 15) * 15 }
  return t
}
const durText = d => (d >= 60 ? `${d / 60}h` : `${d} min`)
const WHEN = [['any', 'Any time'], ['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']]

const energyOf = e => { if (!(e.kind === 'energy' || /energy/i.test(e.q || ''))) return 0; const m = /^(\d)\/5/.exec(e.a || ''); return m ? Number(m[1]) : 0 }
const dayLabel = key => {
  if (key === todayKey()) return 'Today'
  if (key === addDays(todayKey(), -1)) return 'Yesterday'
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
}
const clock = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

// ---- Dictation: a mic button where the browser supports it (Chrome, Edge, Safari). Hidden otherwise.
const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null
function Mic({ onText }) {
  const [on, setOn] = useState(false)
  const rec = useRef(null)
  useEffect(() => () => { try { rec.current?.abort() } catch { /* already stopped */ } }, [])
  if (!SR) return null
  const toggle = () => {
    if (on) { try { rec.current?.stop() } catch { /* already stopped */ } return }
    try {
      const r = new SR(); r.lang = navigator.language || 'en-US'; r.interimResults = false; r.maxAlternatives = 1
      r.onresult = e => { const t = Array.from(e.results).map(x => x[0].transcript).join(' ').trim(); if (t) onText(t) }
      r.onend = () => setOn(false); r.onerror = () => setOn(false)
      rec.current = r; r.start(); setOn(true); buzz(8)
    } catch { setOn(false) }
  }
  return <button type="button" className={`ci-mic ${on ? 'on' : ''}`} onClick={toggle} aria-pressed={on} aria-label={on ? 'Stop dictation' : 'Dictate your answer'} title="Dictate">{on ? '■' : <Glyph name="mic" size={18} />}</button>
}

// ---- Journal
function Journal({ answers, setAnswers, customs, setCustoms, streak, onAsk }) {
  const today = todayKey()
  const [sel, setSel] = useState(today)
  const [armed, setArmed] = useState(0)
  const [copied, setCopied] = useState(false)
  useEffect(() => { if (!armed) return undefined; const id = window.setTimeout(() => setArmed(0), 2600); return () => window.clearTimeout(id) }, [armed])

  const days = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(today, i - 6); const list = answers[key] || []
    const en = list.map(energyOf).filter(Boolean)
    return { key, n: list.length, e: en.length ? en.reduce((a, b) => a + b, 0) / en.length : 0, w: new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'narrow' }) }
  })
  const withEnergy = days.filter(d => d.e)
  const avg = withEnergy.length ? (withEnergy.reduce((a, d) => a + d.e, 0) / withEnergy.length).toFixed(1) : '–'
  const list = answers[sel] || []
  const remove = t => {
    if (armed !== t) { setArmed(t); buzz(6); return }
    setAnswers(cur => ({ ...cur, [sel]: (cur[sel] || []).filter(e => e.t !== t) })); setArmed(0); buzz(10)
  }
  const copyWeek = async () => {
    const text = days.filter(d => d.n).reverse().map(d => `${dayLabel(d.key)}\n${(answers[d.key] || []).map(e => `- ${e.q} ${e.a}`).join('\n')}`).join('\n\n') || 'No check-ins this week.'
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { /* clipboard blocked */ }
  }

  return (
    <div className="cj">
      <div className="cj-stats">
        <div><b>{streak}</b><small>day streak</small></div>
        <div><b>{(answers[today] || []).length}</b><small>answered today</small></div>
        <div><b>{avg}</b><small>avg energy, 7 days</small></div>
      </div>
      <div className="cj-chart" role="group" aria-label="Energy for the last seven days. Tap a day to read it.">
        {days.map(d => (
          <button type="button" key={d.key} className={`${sel === d.key ? 'on' : ''} ${d.n ? 'has' : ''}`} onClick={() => { setSel(d.key); buzz(5) }} aria-pressed={sel === d.key} aria-label={`${dayLabel(d.key)}: ${d.n} answers${d.e ? `, energy ${d.e.toFixed(1)} of 5` : ''}`}>
            <span className="cj-bar"><i className={d.e ? '' : 'empty'} style={{ height: d.e ? `${(d.e / 5) * 100}%` : '8%' }} /></span>
            <small>{d.w}</small>
          </button>
        ))}
      </div>
      <div className="cj-day-head"><strong>{dayLabel(sel)}</strong><button type="button" className="ci-link" onClick={copyWeek}>{copied ? 'Copied ✓' : 'Copy this week'}</button></div>
      {list.length
        ? <ul className="cj-list">{list.map(e => (
          <li key={e.t}>
            <div><small>{clock(e.t)} · {e.q}</small><p>{e.a}</p></div>
            <button type="button" className={`cj-del ${armed === e.t ? 'armed' : ''}`} onClick={() => remove(e.t)} aria-label={armed === e.t ? 'Tap again to delete this answer' : 'Delete this answer'}>{armed === e.t ? 'Delete?' : '✕'}</button>
          </li>))}
        </ul>
        : <div className="cj-empty"><p className="muted">{sel === today ? 'Nothing answered yet today.' : 'No check-ins on this day.'}</p>{sel === today && <button type="button" className="primary-button" onClick={onAsk}>Answer a question</button>}</div>}

      <div className="cj-mine">
        <strong>Your own questions</strong>
        {customs.length
          ? <ul>{customs.map(c => <li key={c.id}><span>{c.q}<small>{WHEN.find(w => w[0] === c.when)?.[1] || 'Any time'}</small></span><button type="button" onClick={() => { setCustoms(cur => cur.filter(x => x.id !== c.id)); buzz(8) }} aria-label={`Remove question: ${c.q}`}>✕</button></li>)}</ul>
          : <p className="muted">Add questions that matter to you with “Add your own question” above.</p>}
      </div>
    </div>
  )
}

export default function CheckIn({ tasks, onPlanned, events = [], page = false, aside = null, journal = {}, onJournal = null }) {
  const [answers, setAnswers] = useKV('ip-prompts', {})
  const [customs, setCustoms] = useKV('ip-custom-qs', [])
  const [plan, setPlan] = useKV('ip-dayplan', { items: [], done: {}, skips: {}, hideEvents: false, hideTasks: false })
  const today = todayKey()
  const customList = Array.isArray(customs) ? customs : []
  const avoidDone = (((answers || {})[today]) || []).some(e => e.kind === 'avoid')
  const learnCount = (((answers || {})[today]) || []).filter(e => e.kind === 'learn').length
  const withExtras = list => list.flatMap(x => x.kind === 'learn' ? [x, ...Array.from({ length: Math.min(learnCount, 7) }, (_, k) => ({ ...x, q: `What else did you learn today? (${k + 2})`, ph: 'Add another one. More helps you remember.' }))] : [x])
  const poolFor = (p, cs = customList) => [...withExtras(QUESTIONS[p]).filter(x => !(x.kind === 'avoid' && avoidDone)), ...cs.filter(c => c.when === 'any' || c.when === p).map(c => ({ kind: 'text', q: c.q, ph: 'Type your answer', custom: true, id: c.id }))]
  const answeredToday = useMemo(() => new Set(((answers || {})[today] || []).map(e => e.q)), [answers, today])
  const firstOpen = pool => { const i = pool.findIndex(x => !answeredToday.has(x.q)); return i >= 0 ? i : Math.floor(Date.now() / 3600000) % pool.length }

  const [view, setView] = useState('ask')
  const [partSel, setPartSel] = useState(() => PART(new Date().getHours()))
  const pool = useMemo(() => poolFor(partSel), [partSel, customs, avoidDone, learnCount]) // eslint-disable-line react-hooks/exhaustive-deps
  const [qi, setQi] = useState(() => firstOpen(poolFor(PART(new Date().getHours()))))
  const [dir, setDir] = useState(1)
  const [text, setText] = useState('')
  const lastEnergy = [...(((answers || {})[today]) || [])].reverse().map(energyOf).find(Boolean) || 0
  const [dur, setDur] = useState(() => 60)
  useEffect(() => { setDur(lastEnergy && lastEnergy <= 2 ? 30 : lastEnergy >= 4 ? 90 : 60) }, [lastEnergy])
  const [text2, setText2] = useState('')
  const [addPlan, setAddPlan] = useState(true)
  const [avoidWhen, setAvoidWhen] = useState('next')
  const [done, setDone] = useState(null)
  const [echoMsg, setEchoMsg] = useState('')
  const [showRecall, setShowRecall] = useState(false)
  const [hv, setHv] = useState(0)
  const [adding, setAdding] = useState(false)
  const [newQ, setNewQ] = useState('')
  const [newWhen, setNewWhen] = useState('any')
  const swipe = useRef(null)

  const item = pool[((qi % pool.length) + pool.length) % pool.length]
  const answeredCount = pool.filter(x => answeredToday.has(x.q)).length
  const safe = answers || {}
  const streak = (() => { let n = 0; let k = today; if (!(safe[k] || []).length) k = addDays(k, -1); while ((safe[k] || []).length && n < KEEP_DAYS) { n++; k = addDays(k, -1) } return n })()

  const go = d => { setDir(d); setQi(i => (i + d + pool.length) % pool.length); setText(''); setText2(''); setDone(null); buzz(6) }
  const jump = i => { setDir(i >= qi ? 1 : -1); setQi(i); setText(''); setDone(null); buzz(6) }
  const pickPart = p => { if (p === partSel) return; setDir(0); setPartSel(p); setQi(firstOpen(poolFor(p))); setText(''); setDone(null); buzz(6) }
  const nextOpen = () => {
    for (let s = 1; s <= pool.length; s++) { const i = (qi + s) % pool.length; if (!answeredToday.has(pool[i].q)) { setDir(1); setQi(i); setText(''); setDone(null); return } }
    setDone(null)
  }

  const save = (a, extra = {}) => setAnswers(cur => {
    const all = cur || {}
    const keep = Object.fromEntries(Object.entries(all).sort(([x], [y]) => (x < y ? -1 : 1)).slice(-KEEP_DAYS))
    return { ...keep, [today]: [...(keep[today] || []), { q: item.q, a, t: Date.now(), kind: item.kind, ...extra }].slice(-30) }
  })
  // One place decides where things go on the Day plan. A ref always holds the newest plan,
  // so two answers in a row (next block, then the thing you are avoiding) can never land on the same slot.
  const planRef = useRef(plan)
  useEffect(() => { planRef.current = plan }, [plan])
  const planItems = () => ((planRef.current || {}).items || [])
  const busyOn = date => [
    ...planItems().filter(i => i.date === date && (!i.repeat || i.repeat === 'none') && i.time).map(i => [toMin(i.time), toMin(i.time) + (i.dur || 25)]),
    ...events.filter(e => e.date === date && typeof e.time === 'string' && e.time).map(e => [toMin(e.time), toMin(e.time) + (e.duration || 60)]),
  ]
  const planIt = (title, minutes, when = 'next') => {
    const dup = planItems().find(i => (i.date === today || i.date === addDays(today, 1)) && same(i.title, title))
    if (dup) return { dup: true, time: dup.time, date: dup.date, title: dup.title }
    const d = new Date(); const now = d.getHours() * 60 + Math.ceil((d.getMinutes() + 1) / 15) * 15
    const gap = 10 // a short breather between blocks
    const fit = (date, from) => freeSlot(minutes + gap, busyOn(date), from)
    let date = today; let t
    if (when === 'tomorrow') { date = addDays(today, 1); t = fit(date, 9 * 60) }
    else { t = fit(today, when === 'evening' ? Math.max(now, 19 * 60) : now); if (t + minutes > 23 * 60 + 30) { date = addDays(today, 1); t = fit(date, 9 * 60) } }
    const it = { id: uid(), title: String(title).slice(0, 120), time: minToTime(t), dur: minutes, repeat: 'none', date, color: '' }
    const next = { items: [], done: {}, skips: {}, ...(planRef.current || {}), items: [...planItems(), it] }
    planRef.current = next; setPlan(next)
    onPlanned?.()
    return { dup: false, time: it.time, date, dur: minutes }
  }
  const onPlan = title => planItems().find(i => i.date === today && same(i.title, title))
  const whenText = r => `${r.date === today ? '' : 'tomorrow, '}${fmt12(r.time)}`
  const finish = msg => { buzz(14); setDone({ msg, left: pool.filter(x => x.q !== item.q && !answeredToday.has(x.q)).length }); setText('') }
  const submit = e => {
    e.preventDefault(); const a = text.trim(); if (!a) return
    if (item.kind === 'hour') {
      if (!addPlan) { save(a); return finish('Saved. Not added to your Day plan.') }
      const r = planIt(a, dur); save(a, { plannedAt: r.time })
      return finish(r.dup ? `“${a}” is already on your Day plan at ${whenText(r)}, so I did not add it again.` : `Planned for ${whenText(r)} (${durText(dur)}). It is on your Day plan.`)
    }
    if (item.kind === 'avoid') {
      const step = text2.trim() || 'Open it and take the first small step'
      save(`${a}. First step: ${step}`)
      if (avoidWhen === 'none') return finish('Noted. Naming it is the first step.')
      // Same thing you just chose to work on? Then it is already planned: say so instead of adding a second block.
      const hourToday = (((answers || {})[today]) || []).filter(e => e.kind === 'hour')
      const planned = onPlan(a) || hourToday.find(e => same(e.a, a))
      if (planned) return finish('That is already your next block, so I did not plan it twice. Just start with the first step.')
      const r = planIt(`Start: ${a}`, 15, avoidWhen)
      return finish(r.dup ? `That one is already on your Day plan at ${whenText(r)}.` : `Your first step, “${step}”, is on the plan at ${whenText(r)}, after what you have already planned.`)
    }
    if (item.kind === 'win' && partSel === 'morning' && onJournal && !(journal[today] || {}).goal) onJournal(today, { goal: a.slice(0, 120) })
    save(a); finish(item.kind === 'learn' ? 'Saved. Add as many as you like. Writing them down helps you remember.' : item.kind === 'tomorrow' ? 'Saved. I will remind you tomorrow morning.' : 'Saved. Nice.')
  }
  const scale = (list, o) => { save(`${o.v}/5 ${o.l}`); if (item.kind === 'mood' && onJournal && !(journal[today] || {}).mood) onJournal(today, { mood: o.v }); finish(o.tip) }

  const addQuestion = e => {
    e.preventDefault(); const q = newQ.trim(); if (!q) return
    const c = { id: uid(), q: q.endsWith('?') || q.endsWith('.') ? q : `${q}?`, when: newWhen }
    const nextCustoms = [...customList, c]
    const p = newWhen === 'any' ? partSel : newWhen
    const np = poolFor(p, nextCustoms)
    setCustoms(nextCustoms); setPartSel(p); setQi(Math.max(0, np.findIndex(x => x.id === c.id))); setDir(1)
    setNewQ(''); setNewWhen('any'); setAdding(false); setDone(null); setText(''); buzz(10)
  }

  const onDown = e => { if (e.target.closest('input,textarea,button,select,a')) { swipe.current = null; return } swipe.current = { x: e.clientX, y: e.clientY } }
  const onUp = e => {
    const s = swipe.current; swipe.current = null; if (!s) return
    const dx = e.clientX - s.x, dy = e.clientY - s.y
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6) go(dx < 0 ? 1 : -1)
  }

  const goHist = () => document.querySelector('.cix-hist')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const goAsk = () => document.querySelector('.cix-ask')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const body = (
    <div className="ci">
      {!page && <div className="ci-views" role="tablist" aria-label="Check-in">
        <button type="button" role="tab" aria-selected={view === 'ask'} className={view === 'ask' ? 'on' : ''} onClick={() => setView('ask')}>Ask</button>
        <button type="button" role="tab" aria-selected={view === 'journal'} className={view === 'journal' ? 'on' : ''} onClick={() => setView('journal')}>Journal</button>
      </div>}

      {view === 'journal'
        ? <Journal answers={safe} setAnswers={setAnswers} customs={customList} setCustoms={setCustoms} streak={streak} onAsk={() => setView('ask')} />
        : done
          ? (
            <div className="ci-done">
              <span className="ci-check" aria-hidden="true">✓</span>
              <strong>{done.msg}</strong>
              <small className="muted">{done.left ? `${done.left} more in this check-in.` : 'That was every question in this check-in.'}</small>
              <div className="ci-done-btns">
                {done.left > 0 && <button type="button" className="primary-button" onClick={nextOpen} autoFocus>Next question</button>}
                <button type="button" className="outline-button" onClick={() => { setDone(null); if (page) goHist(); else setView('journal') }}>See history</button>
              </div>
            </div>
          )
          : (
            <>
              {(() => {
                const y = ((safe[addDays(today, -1)] || []).filter(e => e.kind === 'tomorrow').pop() || {}).a
                const recall = [1, 3, 7].flatMap(n => (safe[addDays(today, -n)] || []).filter(e => e.kind === 'learn').map(e => ({ ...e, n }))).sort((p, q) => (p.t % 97) - (q.t % 97))[Math.floor(Date.now() / 86400000) % 3 === 0 ? 0 : 0]
                if (!y && !recall) return null
                return <div className="ci-echo">
                  {y && <div className="ci-echo-row"><span className="ci-tag">From last night</span><p>You said your first move today is: <b>{y}</b></p>{echoMsg ? <small className="muted">{echoMsg}</small> : <button type="button" className="outline-button" onClick={() => { const r = planIt(y, 45, 'next'); setEchoMsg(r.dup ? `Already on your Day plan at ${whenText(r)}.` : `On your Day plan at ${whenText(r)}.`) }}>Put it on my plan</button>}</div>}
                  {recall && <div className="ci-echo-row"><span className="ci-tag">Remember this?</span><p>{recall.n === 1 ? 'Yesterday' : `${recall.n} days ago`} you learned: {showRecall ? <b>{recall.a}</b> : <i>say it from memory first</i>}</p><button type="button" className="outline-button" onClick={() => setShowRecall(v => !v)}>{showRecall ? 'Hide' : 'Show it'}</button></div>}
                </div>
              })()}
              <div className="ci-parts" role="group" aria-label="Which check-in">
                {PARTS.map(([id, label]) => <button type="button" key={id} className={partSel === id ? 'on' : ''} aria-pressed={partSel === id} onClick={() => pickPart(id)}>{label}</button>)}
              </div>

              <div className="ci-swipe" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { swipe.current = null }}>
                <div className="ci-top">
                  <span className="ci-eyebrow">{PART_LABEL[partSel]} · {answeredCount}/{pool.length} today</span>
                  <span className="ci-nav">
                    <button type="button" onClick={() => go(-1)} aria-label="Previous question">‹</button>
                    <button type="button" onClick={() => go(1)} aria-label="Next question">›</button>
                  </span>
                </div>
                <span className="ci-tag">{item.custom ? 'Your question' : TAG[item.kind] || 'Check-in'}</span>
                <h3 className={`ci-q ${dir > 0 ? 'in-r' : dir < 0 ? 'in-l' : 'in-u'}`} key={`${partSel}-${item.q}`}>{item.q}</h3>
                <div className="ci-steps" role="group" aria-label="Questions">
                  {pool.map((x, i) => <button type="button" key={x.q} className={`${i === qi % pool.length ? 'cur' : ''} ${answeredToday.has(x.q) ? 'ans' : ''}`} onClick={() => jump(i)} aria-label={`Question ${i + 1}${answeredToday.has(x.q) ? ', answered' : ''}`} aria-current={i === qi % pool.length}><i /></button>)}
                </div>
                {answeredToday.has(item.q) && <p className="ci-again-note">You answered this today. Answer again to add another entry.</p>}
              </div>

              {item.kind === 'energy' && <div className="ci-bars" role="group" aria-label="Energy level" onMouseLeave={() => setHv(0)}>
                {ENERGY.map(o => <button type="button" key={o.v} className={o.v <= hv ? 'lit' : ''} onMouseEnter={() => setHv(o.v)} onFocus={() => setHv(o.v)} onBlur={() => setHv(0)} onClick={() => scale(ENERGY, o)} aria-label={`${o.v} of 5, ${o.l}`}><span className="ci-bar" style={{ height: `${28 + o.v * 14}px` }} /><small>{o.l}</small></button>)}
              </div>}
              {item.kind === 'mood' && <div className="ci-energy" role="group" aria-label="Mood">
                {MOOD.map(o => <button type="button" key={o.v} onClick={() => scale(MOOD, o)}><span><Face level={o.v} /></span><small>{o.l}</small></button>)}
              </div>}

              {TEXT_KINDS.includes(item.kind) && (
                <form className="ci-form" onSubmit={submit}>
                  {(item.kind === 'hour' || item.kind === 'avoid') && tasks.length > 0 && <div className="ci-chips" role="group" aria-label="Your open tasks">{tasks.filter(t => !onPlan(t)).slice(0, 4).map(t => <button type="button" key={t} className={`${text === t.slice(0, 160) ? 'on' : ''} ${onPlan(t) ? 'planned' : ''}`} title={onPlan(t) ? `Already on your plan at ${fmt12(onPlan(t).time)}` : ''} onClick={() => setText(t.slice(0, 160))}>{onPlan(t) && <Glyph name="check" size={12} />}{t.length > 28 ? `${t.slice(0, 27)}…` : t}</button>)}</div>}
                  <div className="ci-field">
                    <input value={text} onChange={e => setText(e.target.value)} placeholder={item.ph || 'Type your answer'} maxLength={160} aria-label={item.q} enterKeyHint="send" autoComplete="off" />
                    <Mic onText={t => setText(cur => `${cur ? `${cur} ` : ''}${t}`.slice(0, 160))} />
                  </div>
                  {item.kind === 'avoid' && <div className="ci-field"><input value={text2} onChange={e => setText2(e.target.value)} placeholder={item.ph2} maxLength={120} aria-label="Smallest first step" autoComplete="off" /></div>}
                  {item.kind === 'hour' && <><div className="ci-durs" role="group" aria-label="How long">{DURS.map(([v, l]) => <button type="button" key={v} className={dur === v ? 'on' : ''} onClick={() => setDur(v)}>{l}</button>)}</div>
                    <label className="ci-check-row"><input type="checkbox" checked={addPlan} onChange={e => setAddPlan(e.target.checked)} /> Add to my Day plan (in the next free slot)</label></>}
                  {item.kind === 'avoid' && <div className="ci-durs" role="group" aria-label="When to start">{[['next', 'After my next block'], ['evening', 'This evening'], ['tomorrow', 'Tomorrow 9 am'], ['none', 'Just note it']].map(([v, l]) => <button type="button" key={v} className={avoidWhen === v ? 'on' : ''} onClick={() => setAvoidWhen(v)}>{l}</button>)}</div>}
                  <button className="primary-button" disabled={!text.trim()}>{item.kind === 'hour' ? (addPlan ? 'Plan it' : 'Save') : item.kind === 'avoid' ? (avoidWhen === 'none' ? 'Save' : 'Plan the first step') : 'Save'}</button>
                </form>
              )}

              {adding
                ? <form className="ci-add" onSubmit={addQuestion}>
                  <input autoFocus value={newQ} onChange={e => setNewQ(e.target.value)} maxLength={120} placeholder="e.g. Did I drink enough water?" aria-label="Your question" />
                  <div className="ci-durs" role="group" aria-label="When to ask it">{WHEN.map(([v, l]) => <button type="button" key={v} className={newWhen === v ? 'on' : ''} onClick={() => setNewWhen(v)}>{l}</button>)}</div>
                  <div className="ci-add-btns"><button className="primary-button" disabled={!newQ.trim()}>Add question</button><button type="button" className="outline-button" onClick={() => { setAdding(false); setNewQ('') }}>Cancel</button></div>
                </form>
                : <div className="ci-foot"><button type="button" className="ci-link" onClick={() => go(1)}>Skip this question</button><button type="button" className="ci-link" onClick={() => setAdding(true)}>+ Add your own question</button></div>}
            </>
          )}
    </div>
  )
  if (!page) return body
  const hour = new Date().getHours(); const nowPart = PART(hour)
  const parts = PARTS.map(([id, label]) => { const pl = poolFor(id); return { id, label, n: pl.filter(x => answeredToday.has(x.q)).length, total: pl.length } })
  const todayN = ((safe[today]) || []).length
  const energyToday = ((safe[today]) || []).filter(e => energyOf(e))
  const todayList = ((safe[today]) || []).filter(e => !energyOf(e))
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const Ring = ({ n, total }) => { const R = 16, C = 2 * Math.PI * R; return <span className="cix-ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle className="trk" cx="20" cy="20" r={R} /><circle className="arc" cx="20" cy="20" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, n / Math.max(1, total)))} transform="rotate(-90 20 20)" /></svg>{n >= total ? <Glyph name="check" size={14} /> : <b>{n}</b>}</span> }
  return (
    <div className="cix">
      <section className="panel cix-hero">
        <div className="cix-hello">
          <span className="cix-eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</span>
          <h2>{hello}.</h2>
          <p>{todayN ? `${todayN} ${todayN === 1 ? 'answer' : 'answers'} today. Keep going or add to your daily log.` : 'Take 20 seconds to check in. It sets up your next hour.'}</p>
          <div className="cix-chips"><span className={streak ? 'on' : ''}><Glyph name="flame" size={14} /> {streak ? `${streak} day streak` : 'No streak yet'}</span><span>{todayN} answered today</span></div>
        </div>
        <div className="cix-parts" role="group" aria-label="Pick a check-in">
          {parts.map(pt => <button type="button" key={pt.id} className={`cix-part ${partSel === pt.id ? 'on' : ''} ${pt.n >= pt.total ? 'full' : ''}`} aria-pressed={partSel === pt.id} onClick={() => { pickPart(pt.id); setView('ask'); goAsk() }}>
            <Ring n={pt.n} total={pt.total} /><strong>{pt.label}</strong><small>{pt.n >= pt.total ? 'All done' : pt.id === nowPart ? `${pt.n} of ${pt.total} · now` : `${pt.n} of ${pt.total}`}</small>
          </button>)}
        </div>
      </section>
      <div className="cix-grid">
        <div className="cix-col">
          <section className="panel cix-ask"><div className="panel-heading"><div><h2>Check in</h2><p className="muted">A few quick questions. Your answers set up your next move and become your notes.</p></div></div>{body}</section>
          <section className="panel cix-today">
            <div className="panel-heading"><div><h2>Today so far</h2><p className="muted">{todayList.length ? 'What you have said today. Tick your win when you get it.' : 'Your answers show up here as you go.'}</p></div></div>
            {energyToday.length > 0 && <div className="cix-en">{energyToday.map(e => <span key={e.t} title={`${e.q} (${clock(e.t)})`}><Glyph name="bolt" size={13} /> Energy <b>{energyOf(e)}/5</b> · {clock(e.t)}</span>)}</div>}
            {todayList.length > 0 && <ul className="cix-list">{todayList.map(e => <li key={e.t} className={e.done ? 'done' : ''}>
              {e.kind === 'win' ? <button type="button" className="cix-tick" role="checkbox" aria-checked={!!e.done} aria-label={e.done ? 'Mark not done' : 'Mark done'} onClick={() => setAnswers(cur => ({ ...cur, [today]: (cur[today] || []).map(x => (x.t === e.t ? { ...x, done: !x.done } : x)) }))}>{e.done ? <Glyph name="check" size={14} /> : null}</button> : <span className="cix-dot" aria-hidden="true" />}
              <div><small>{e.kind === 'win' ? 'Today’s win' : TAG[e.kind] || 'Reflect'}{e.plannedAt ? ` · on your plan at ${fmt12(e.plannedAt)}` : ''}</small><p>{e.a}</p></div>
              <button type="button" className="cix-x" aria-label="Remove this answer" title="Remove" onClick={() => setAnswers(cur => ({ ...cur, [today]: (cur[today] || []).filter(x => x.t !== e.t) }))}><Glyph name="close" size={13} /></button>
            </li>)}</ul>}
          </section>
        </div>
        <section className="panel cix-hist"><div className="panel-heading"><div><h2>Look back</h2><p className="muted">What you learned, how your energy moves, and every day you checked in.</p></div></div>
          <CheckInHistory answers={safe} setAnswers={setAnswers} journal={journal || {}} customs={customList} setCustoms={setCustoms} streak={streak} onAsk={() => { setView('ask'); setAdding(true); goAsk() }} />
        </section>
      </div>
    </div>
  )
}
