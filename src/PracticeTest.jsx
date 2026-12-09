import Glyph from './Glyph.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTextPrefs } from './TextPrefs.jsx'
import { CardImg, Hint } from './CardExtras.jsx'
import { MathText, matchAnswer, onMathInput } from './math.js'
import MathPad from './MathPad.jsx'
import { buildTest, similar } from './quiz.js'
import { buzz, todayKey } from './lib.js'

// Practice test: a fixed set of mixed questions (multiple choice, true or false, written) answered without hints,
// then graded all at once with a review of every answer. Timer is optional. Results are kept (ip-test-history).

const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const TYPES = [['mc', 'Multiple choice'], ['tf', 'True or false'], ['write', 'Written']]
const DIRS = [['term', 'Term, then answer'], ['def', 'Answer, then term'], ['mixed', 'Mixed']]
const TIMES = [[0, 'No timer'], [5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min']]

const isRight = (q, a) => {
  if (a === undefined || a === '') return false
  if (q.stage === 'mc') return q.options.find(o => o.id === a)?.right === true
  if (q.stage === 'tf') return a === q.truth
  return matchAnswer(String(a), q.answer, similar)
}
const shownAnswer = (q, a) => {
  if (a === undefined || a === '') return null
  if (q.stage === 'mc') return q.options.find(o => o.id === a)?.text ?? ''
  if (q.stage === 'tf') return a ? 'True' : 'False'
  return String(a)
}

export default function PracticeTest({ deck, onBack, onExit, rate, markDay, playSound, onToggleTheme, lightMode }) {
  const tp = useTextPrefs()
  const cards = deck.cards
  const [opts, setOpts] = useState(() => ({ count: Math.min(10, cards.length) || 1, mc: true, tf: true, write: true, dir: 'term', minutes: 0, source: 'all', ...read('ip-test-opts', {}) }))
  const [phase, setPhase] = useState('setup')            // setup | test | results
  const [qs, setQs] = useState([])
  const [ans, setAns] = useState({})
  const [marks, setMarks] = useState({})                  // written answers you decided were right after all
  const [deadline, setDeadline] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [startedAt, setStartedAt] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const [filter, setFilter] = useState('all')
  const [history, setHistory] = useState(() => read('ip-test-history', []))
  const refs = useRef({})

  useEffect(() => { try { window.localStorage.setItem('ip-test-opts', JSON.stringify(opts)) } catch { /* optional */ } }, [opts])
  const pool = useMemo(() => (opts.source === 'flagged' ? cards.filter(c => c.flag) : cards), [cards, opts.source])
  const types = TYPES.map(t => t[0]).filter(t => opts[t] && (t !== 'mc' || pool.length >= 3) && (t !== 'tf' || pool.length >= 2))
  const count = Math.max(1, Math.min(opts.count || pool.length, pool.length))
  const mine = history.filter(h => h.d === deck.id)
  const best = mine.reduce((m, h) => Math.max(m, h.pct), 0)

  const begin = () => {
    const list = buildTest(pool, { count, types: types.length ? types : ['write'], dir: opts.dir })
    setQs(list); setAns({}); setMarks({}); setConfirm(false); setFilter('all'); setStartedAt(Date.now()); setNow(Date.now())
    setDeadline(opts.minutes ? Date.now() + opts.minutes * 60000 : 0); setPhase('test')
    window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }
  useEffect(() => { try { if (window.sessionStorage.getItem('ip-hub-go') === String(deck.id)) { window.sessionStorage.removeItem('ip-hub-go'); if (pool.length) begin() } } catch { /* optional */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (phase !== 'test') return undefined; const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id) }, [phase])
  useEffect(() => { if (phase === 'test' && deadline && now >= deadline) submit() }, [now]) // eslint-disable-line react-hooks/exhaustive-deps

  const result = useMemo(() => qs.map((q, i) => ({ q, a: ans[i], ok: isRight(q, ans[i]) || !!marks[i] })), [qs, ans, marks])
  const right = result.filter(r => r.ok).length
  const pct = qs.length ? Math.round((right / qs.length) * 100) : 0

  const submit = () => {
    if (phase !== 'test') return
    const secs = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
    setElapsed(secs); setConfirm(false)
    const final = qs.map((q, i) => ({ q, ok: isRight(q, ans[i]) }))
    final.forEach(r => { if (!r.ok) rate(deck.id, r.q.id, 'again') })
    markDay(); playSound('rate'); buzz(14)
    const ok = final.filter(r => r.ok).length
    const entry = { d: deck.id, day: todayKey(), t: Date.now(), right: ok, total: qs.length, pct: Math.round((ok / qs.length) * 100), secs, miss: final.filter(r => !r.ok).map(r => r.q.id) }
    const next = [...history, entry].slice(-40); setHistory(next)
    try { window.localStorage.setItem('ip-test-history', JSON.stringify(next)) } catch { /* optional */ }
    setPhase('results'); window.scrollTo?.({ top: 0, behavior: 'smooth' })
  }
  const set = (i, v) => setAns(a => ({ ...a, [i]: v }))
  const answered = qs.filter((q, i) => ans[i] !== undefined && ans[i] !== '').length
  const left = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0
  const jump = i => refs.current[i]?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  const themeBtn = onToggleTheme && <button type="button" className="icon-button sc-theme" onClick={onToggleTheme} aria-label={lightMode ? 'Switch to dark mode' : 'Switch to light mode'}><Glyph name={lightMode ? 'moon' : 'sun'} size={17} /></button>

  if (phase === 'setup') return (
    <div className="sc-wrap">
      <div className="panel sc-setup ln-setup">
        <div className="sc-setup-head"><div><h1>Practice test: {deck.name}</h1><p className="muted">A mixed quiz with no hints. You see your score and every answer at the end.</p></div><div className="sc-setup-tools">{themeBtn}<button type="button" className="outline-button" onClick={onBack}>Back</button></div></div>
        {mine.length > 0 && <div className="sc-counts"><span><b>{mine.length}</b> {mine.length === 1 ? 'test' : 'tests'} taken</span><span>Last <b>{mine[mine.length - 1].pct}%</b></span><span>Best <b>{best}%</b></span></div>}
        <label>Cards to include</label>
        <div className="sc-amounts" role="group" aria-label="Which cards">{[['all', 'All cards'], ['flagged', 'Flagged only']].map(([id, l]) => <button type="button" key={id} className={opts.source === id ? 'selected' : ''} onClick={() => setOpts({ ...opts, source: id })}>{l}</button>)}</div>
        <label>Number of questions</label>
        <div className="sc-amounts">{[5, 10, 20, 30].filter(n => n < pool.length).map(n => <button type="button" key={n} className={opts.count === n ? 'selected' : ''} onClick={() => setOpts({ ...opts, count: n })}>{n}</button>)}<button type="button" className={count === pool.length && (opts.count === 0 || opts.count >= pool.length) ? 'selected' : ''} onClick={() => setOpts({ ...opts, count: 0 })}>All ({pool.length})</button></div>
        <label>Question types</label>
        <div className="sc-modes" role="group" aria-label="Question types">{TYPES.map(([id, title]) => { const off = (id === 'mc' && pool.length < 3) || (id === 'tf' && pool.length < 2); const on = opts[id] && !off; return <button type="button" key={id} disabled={off} aria-pressed={on} className={`sc-mode ${on ? 'selected' : ''}`} onClick={() => setOpts({ ...opts, [id]: !opts[id] })}><i className="sc-mode-box" aria-hidden="true">{on ? '✓' : ''}</i><strong>{title}</strong><span>{off ? 'Needs more cards.' : ''}</span></button> })}</div>
        <div className="sc-two">
          <div><label>What to show first</label><div className="sc-amounts sc-dirs" role="group" aria-label="Direction">{DIRS.map(([id, l]) => <button type="button" key={id} className={opts.dir === id ? 'selected' : ''} onClick={() => setOpts({ ...opts, dir: id })}>{l}</button>)}</div></div>
          <div><label>Timer</label><div className="sc-amounts" role="group" aria-label="Timer">{TIMES.map(([m, l]) => <button type="button" key={m} className={opts.minutes === m ? 'selected' : ''} onClick={() => setOpts({ ...opts, minutes: m })}>{l}</button>)}</div></div>
        </div>
        {!pool.length && <p className="notice">{opts.source === 'flagged' ? 'No flagged cards in this deck yet.' : 'This deck has no cards yet.'}</p>}
        <button type="button" className="primary-button full-button" disabled={!pool.length} onClick={begin}>Start test ({count} {count === 1 ? 'question' : 'questions'})</button>
      </div>
    </div>
  )

  if (phase === 'test') return (
    <div className={`sc-wrap session pt-wrap ${tp.cls}`} style={tp.style}>
      <div className="pt-bar">
        <button type="button" className="quiet-button" onClick={() => { if (answered && !window.confirm('Leave the test? Your answers will be lost.')) return; setPhase('setup') }}>Exit</button>
        <div className="pt-nums" role="group" aria-label="Jump to a question">{qs.map((q, i) => <button type="button" key={i} className={ans[i] !== undefined && ans[i] !== '' ? 'on' : ''} onClick={() => jump(i)} aria-label={`Question ${i + 1}${ans[i] !== undefined && ans[i] !== '' ? ', answered' : ''}`}>{i + 1}</button>)}</div>
        <div className="pt-meta">{tp.tool}<span>{answered}/{qs.length}</span>{deadline > 0 && <b className={left <= 60 ? 'low' : ''}>{fmt(left)}</b>}</div>
      </div>
      <div className="pt-list">
        {qs.map((q, i) => (
          <section key={i} className="panel pt-q" ref={el => { refs.current[i] = el }}>
            <div className="pt-qhead"><span>Question {i + 1}</span><small>{q.stage === 'mc' ? 'Multiple choice' : q.stage === 'tf' ? 'True or false' : 'Written'}</small></div>
            <p className="pt-prompt"><span className="sc-side">{q.dir === 'def' ? 'Definition' : 'Term'}</span><strong><MathText text={q.prompt} /></strong></p>
            {q.dir === 'term' && <CardImg src={q.image} />}<Hint text={q.hint} />
            {q.stage === 'mc' && <div className="quiz-options" role="radiogroup" aria-label={`Question ${i + 1} answers`}>{q.options.map(o => <button type="button" role="radio" aria-checked={ans[i] === o.id} key={o.id} className={`quiz-option ${ans[i] === o.id ? 'picked' : ''}`} onClick={() => { set(i, o.id); buzz(5) }}><MathText text={o.text} /></button>)}</div>}
            {q.stage === 'tf' && <><p className="pt-claim">Is this the answer? <strong><MathText text={q.shown} /></strong></p><div className="ln-tf" role="radiogroup" aria-label={`Question ${i + 1} true or false`}>{[[true, 'True'], [false, 'False']].map(([v, l]) => <button type="button" role="radio" aria-checked={ans[i] === v} key={l} className={`quiz-option ${ans[i] === v ? 'picked' : ''}`} onClick={() => { set(i, v); buzz(5) }}>{l}</button>)}</div></>}
            {q.stage === 'write' && <input data-math="1" className="pt-input" value={ans[i] || ''} onChange={e => onMathInput(e, v => set(i, v))} placeholder="Type your answer" aria-label={`Answer to question ${i + 1}`} autoComplete="off" />}
          </section>
        ))}
      </div>
      {qs.some(q => q.stage === 'write') && <div className="pt-pad"><MathPad label="Math symbols" /></div>}
      <div className="pt-submit panel">
        {confirm
          ? <><strong>{qs.length - answered} unanswered.</strong><span className="muted">Submit anyway? Blank answers count as wrong.</span><div className="sc-actions"><button type="button" className="primary-button" onClick={submit}>Submit test</button><button type="button" className="outline-button" onClick={() => setConfirm(false)}>Keep going</button></div></>
          : <><span className="muted">{answered === qs.length ? 'All answered.' : `${qs.length - answered} left to answer.`}</span><button type="button" className="primary-button" onClick={() => (answered < qs.length ? setConfirm(true) : submit())}>Submit test</button></>}
      </div>
    </div>
  )

  const shown = result.map((r, i) => ({ ...r, i })).filter(r => filter === 'all' || (filter === 'wrong' && !r.ok))
  const byType = ['mc', 'tf', 'write'].map(t => { const rs = result.filter(r => r.q.stage === t); return rs.length ? { t, n: rs.length, ok: rs.filter(r => r.ok).length } : null }).filter(Boolean)
  const wrongCards = [...new Set(result.filter(r => !r.ok).map(r => r.q.id))]
  return (
    <div className="sc-wrap">
      <div className="panel sc-summary pt-results">
        <h1>{pct >= 90 ? 'Excellent' : pct >= 70 ? 'Nice work' : pct >= 50 ? 'Getting there' : 'Keep practising'}</h1>
        <div className="pt-score" role="img" aria-label={`Score ${pct} percent`}><b>{pct}%</b><span>{right} of {qs.length} right · {fmt(elapsed)}</span></div>
        <div className="sc-meter"><i style={{ width: `${pct}%` }} /></div>
        {byType.length > 1 && <div className="sc-counts">{byType.map(b => <span key={b.t}><b>{b.ok}/{b.n}</b> {b.t === 'mc' ? 'multiple choice' : b.t === 'tf' ? 'true/false' : 'written'}</span>)}</div>}
        <div className="sc-actions">
          {wrongCards.length > 0 && <button type="button" className="primary-button" onClick={() => { setOpts(o => ({ ...o })); const wrong = cards.filter(c => wrongCards.includes(c.id)); setQs(buildTest(wrong, { count: wrong.length, types: types.length ? types : ['write'], dir: opts.dir })); setAns({}); setMarks({}); setStartedAt(Date.now()); setNow(Date.now()); setDeadline(0); setConfirm(false); setPhase('test'); window.scrollTo?.({ top: 0, behavior: 'smooth' }) }}>Retake {wrongCards.length} missed</button>}
          <button type="button" className="outline-button" onClick={begin}>New test</button>
          <button type="button" className="outline-button" onClick={() => setPhase('setup')}>Test setup</button>
          <button type="button" className="quiet-button" onClick={onExit}>Finish</button>
        </div>
        <div className="inline-view-switch pt-filter"><button type="button" className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All questions</button><button type="button" className={filter === 'wrong' ? 'selected' : ''} onClick={() => setFilter('wrong')}>Missed ({qs.length - right})</button></div>
        <div className="pt-review">
          {shown.map(r => (
            <section key={r.i} className={`pt-rev ${r.ok ? 'ok' : 'bad'}`}>
              <div className="pt-qhead"><span>Question {r.i + 1}</span><b>{r.ok ? '✓ Correct' : (ans[r.i] === undefined || ans[r.i] === '') ? '✗ Not answered' : '✗ Wrong'}</b></div>
              <p className="pt-prompt"><span className="sc-side">{r.q.dir === 'def' ? 'Definition' : 'Term'}</span><strong><MathText text={r.q.prompt} /></strong></p>
              <CardImg src={r.q.image} />
              {r.q.stage === 'tf' && <p className="muted">Shown: <MathText text={r.q.shown} /> (this was {r.q.truth ? 'correct' : 'wrong'})</p>}
              <p className="pt-yours"><small>Your answer</small><span>{shownAnswer(r.q, r.a) === null ? <em>blank</em> : r.q.stage === 'write' ? <MathText text={shownAnswer(r.q, r.a)} /> : r.q.stage === 'mc' ? <MathText text={shownAnswer(r.q, r.a)} /> : shownAnswer(r.q, r.a)}</span></p>
              {!r.ok && <p className="pt-correct"><small>Correct answer</small><span>{r.q.stage === 'tf' ? (r.q.truth ? 'True' : 'False') : <MathText text={r.q.answer} />}</span></p>}
              {!r.ok && r.q.stage === 'write' && shownAnswer(r.q, r.a) !== null && <button type="button" className="quiet-button" onClick={() => setMarks(m => ({ ...m, [r.i]: true }))}>I was right</button>}
            </section>
          ))}
          {!shown.length && <p className="muted">Nothing missed.</p>}
        </div>
      </div>
    </div>
  )
}
