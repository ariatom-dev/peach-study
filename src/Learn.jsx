import Glyph from './Glyph.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTextPrefs } from './TextPrefs.jsx'
import { CardImg, Hint } from './CardExtras.jsx'
import { MathText, matchAnswer, onMathInput } from './math.js'
import MathPad from './MathPad.jsx'
import { STAGES, STAGE_LABEL, STAGE_HELP, buildQuestion, shuffle, similar } from './quiz.js'
import { buzz } from './lib.js'

// Learn: a Knowt-style mix of flashcards and quiz questions. Each card climbs through stages
// (see it, multiple choice, true or false, written). A right answer moves it up, a wrong one sends it back and
// it comes round again in the same round. A round is a few cards at a time; the session ends when every card is mastered.
// Progress is saved per deck in this browser (ip-learn), so you can stop and carry on later.

const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const DIRS = [['term', 'Term, then answer'], ['def', 'Answer, then term'], ['mixed', 'Mixed']]

export default function Learn({ deck, onBack, onExit, rate, markDay, playSound, onToggleTheme, lightMode }) {
  const tp = useTextPrefs()
  const cards = deck.cards
  const byId = useMemo(() => Object.fromEntries(cards.map(c => [c.id, c])), [cards])
  const [opts, setOpts] = useState(() => ({ size: 7, see: true, mc: true, tf: true, write: true, dir: 'term', ...read('ip-learn-opts', {}) }))
  const [prog, setProg] = useState(() => read('ip-learn', {})[deck.id] || {})
  const progRef = useRef(prog); progRef.current = prog
  const queueRef = useRef([]); const qiRef = useRef(0); const retried = useRef(new Set()); const prevRef = useRef(null)
  const [phase, setPhase] = useState('setup')          // setup | q | round | done
  const [cur, setCur] = useState(null)
  const [pos, setPos] = useState({ i: 0, n: 0 })
  const [fb, setFb] = useState(null)
  const [flipped, setFlipped] = useState(false)
  const [typed, setTyped] = useState('')
  const [stats, setStats] = useState({ right: 0, wrong: 0, missed: [] })
  const [started, setStarted] = useState(0); const [now, setNow] = useState(Date.now())
  const [session, setSession] = useState({ right: 0, wrong: 0 })
  const nextRef = useRef(() => {})

  useEffect(() => { try { window.localStorage.setItem('ip-learn-opts', JSON.stringify(opts)) } catch { /* optional */ } }, [opts])
  useEffect(() => { try { const all = read('ip-learn', {}); all[deck.id] = prog; window.localStorage.setItem('ip-learn', JSON.stringify(all)) } catch { /* optional */ } }, [prog, deck.id])
  useEffect(() => { if (phase !== 'q') return undefined; const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id) }, [phase])

  const enabled = useMemo(() => { const e = STAGES.filter(s => opts[s] && (s !== 'mc' || cards.length >= 3) && (s !== 'tf' || cards.length >= 2)); return e.length ? e : ['see'] }, [opts, cards.length])
  const stageOf = id => { const lvl = progRef.current[id]?.lvl || 0; return STAGES.slice(lvl).find(s => enabled.includes(s)) ?? null }
  const isMastered = id => stageOf(id) === null
  const counts = (() => { let m = 0, l = 0, n = 0; cards.forEach(c => { if (isMastered(c.id)) m++; else if ((prog[c.id]?.lvl || 0) > 0) l++; else n++ }); return { m, l, n } })()
  const total = cards.length

  const present = j => {
    const q = queueRef.current
    for (let k = j; k < q.length; k++) {
      const c = byId[q[k]]; const st = c && stageOf(c.id)
      if (c && st) { qiRef.current = k; setPos({ i: k, n: q.length }); setCur(buildQuestion(st, c, cards, opts.dir)); setFb(null); setFlipped(false); setTyped(''); return }
    }
    endRound()
  }
  const endRound = () => { setPhase(cards.every(c => isMastered(c.id)) ? 'done' : 'round'); setCur(null); setFb(null) }
  const startRound = () => {
    const open = cards.filter(c => !isMastered(c.id))
    if (!open.length) { setPhase('done'); return }
    const ids = shuffle(open).sort((a, b) => (progRef.current[a.id]?.lvl || 0) - (progRef.current[b.id]?.lvl || 0) || (progRef.current[b.id]?.miss || 0) - (progRef.current[a.id]?.miss || 0)).slice(0, opts.size).map(c => c.id)
    queueRef.current = shuffle(ids); retried.current = new Set(); setStats({ right: 0, wrong: 0, missed: [] })
    if (!started) { setStarted(Date.now()); setNow(Date.now()) }
    setPhase('q'); present(0)
  }
  const next = () => present(qiRef.current + 1)
  useEffect(() => { try { if (window.sessionStorage.getItem('ip-hub-go') === String(deck.id)) { window.sessionStorage.removeItem('ip-hub-go'); if (!(counts.m === total && total > 0)) startRound() } } catch { /* optional */ } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  nextRef.current = next

  const apply = (ok, override = false) => {
    if (!cur) return
    const id = cur.id; const idx = STAGES.indexOf(cur.stage)
    const e = override ? prevRef.current : (progRef.current[id] || { lvl: 0, miss: 0 })
    if (!override) prevRef.current = e
    const lvl = ok ? idx + 1 : (cur.stage === 'see' ? 0 : Math.max(0, idx - 1))
    const np = { ...progRef.current, [id]: { lvl, miss: (e.miss || 0) + (ok ? 0 : 1), t: Date.now() } }
    progRef.current = np; setProg(np)
    markDay(); playSound(ok ? 'correct' : 'wrong'); buzz(ok ? 8 : 16)
    if (ok) { if (stageOf(id) === null) rate(deck.id, id, 'good') }
    else {
      rate(deck.id, id, 'again')
      if (!retried.current.has(id)) { retried.current.add(id); queueRef.current = [...queueRef.current, id]; setPos(p => ({ ...p, n: queueRef.current.length })) }
    }
    setStats(s => {
      if (override) return { right: s.right + 1, wrong: Math.max(0, s.wrong - 1), missed: s.missed.filter(x => x !== id) }
      return ok ? { ...s, right: s.right + 1 } : { right: s.right, wrong: s.wrong + 1, missed: s.missed.includes(id) ? s.missed : [...s.missed, id] }
    })
    setSession(s => (override ? { right: s.right + 1, wrong: Math.max(0, s.wrong - 1) } : { right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1) }))
  }
  const answer = (ok, extra = {}) => { if (fb || !cur) return; apply(ok); setFb({ ok, ...extra }) }
  const seeAnswer = ok => { if (!cur) return; apply(ok); next() }
  const override = () => { if (!fb || fb.ok) return; apply(true, true); setFb({ ...fb, ok: true, overridden: true }) }

  useEffect(() => { if (!fb || !fb.ok || cur?.stage === 'see') return undefined; const id = window.setTimeout(() => nextRef.current(), 1100); return () => window.clearTimeout(id) }, [fb]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== 'q' || !cur) return undefined
    const onKey = e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      if (e.key === 'Escape') { if (typing) e.target.blur?.(); else onBack(); return }
      if (typing || e.metaKey || e.ctrlKey || e.target.tagName === 'BUTTON') return
      if (cur.stage === 'see') { if (e.key === ' ') { e.preventDefault(); if (!flipped) playSound('flip'); setFlipped(f => !f) } else if (flipped && e.key === '1') seeAnswer(false); else if (flipped && e.key === '2') seeAnswer(true) }
      else if (!fb && cur.stage === 'mc' && ['1', '2', '3', '4'].includes(e.key)) { const o = cur.options[Number(e.key) - 1]; if (o) pickMc(o) }
      else if (!fb && cur.stage === 'tf' && (e.key === '1' || e.key.toLowerCase() === 't')) pickTf(true)
      else if (!fb && cur.stage === 'tf' && (e.key === '2' || e.key.toLowerCase() === 'f')) pickTf(false)
      else if (fb && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  const pickMc = o => answer(o.right, { pick: o.id })
  const pickTf = v => answer(v === cur.truth, { pick: v })
  const checkWritten = e => { e.preventDefault(); if (!typed.trim()) return; answer(matchAnswer(typed, cur.answer, similar), { typed }) }
  const resetAll = () => { progRef.current = {}; setProg({}); setSession({ right: 0, wrong: 0 }); setStarted(0); setPhase('setup') }

  const elapsed = started ? Math.max(0, Math.round((now - started) / 1000)) : 0
  const accuracy = session.right + session.wrong ? Math.round((session.right / (session.right + session.wrong)) * 100) : 0
  const bar = <span className="mastery-bar wide" title={`${counts.m} mastered, ${counts.l} learning, ${counts.n} new`}><i className="m" style={{ flex: counts.m }} /><i className="l" style={{ flex: counts.l }} /><i className="n" style={{ flex: counts.n }} /></span>
  const themeBtn = onToggleTheme && <button type="button" className="icon-button sc-theme" onClick={onToggleTheme} aria-label={lightMode ? 'Switch to dark mode' : 'Switch to light mode'} title={lightMode ? 'Dark mode' : 'Light mode'}><Glyph name={lightMode ? 'moon' : 'sun'} size={17} /></button>

  if (phase === 'setup') return (
    <div className="sc-wrap">
      <div className="panel sc-setup ln-setup">
        <div className="sc-setup-head"><div><h1>Learn: {deck.name}</h1><p className="muted">Flashcards and quiz questions mixed together. Cards you know move on, cards you miss come back.</p></div><div className="sc-setup-tools">{themeBtn}<button type="button" className="outline-button" onClick={onBack}>Back</button></div></div>
        <div className="ln-prog"><div className="sc-counts"><span><b>{counts.m}</b> mastered</span><span><b>{counts.l}</b> learning</span><span><b>{counts.n}</b> new</span></div>{bar}</div>
        {counts.m === total && total > 0 && <p className="notice">You have mastered every card in this deck. Start over to practise again.</p>}
        <label>Cards per round</label>
        <div className="sc-amounts">{[5, 7, 10, 15].map(n => <button type="button" key={n} className={opts.size === n ? 'selected' : ''} onClick={() => setOpts({ ...opts, size: n })}>{n}</button>)}</div>
        <label>Question types <span className="muted sc-hint-inline">(a card climbs through the ones you keep on)</span></label>
        <div className="sc-modes" role="group" aria-label="Question types">{STAGES.map(s => { const off = (s === 'mc' && total < 3) || (s === 'tf' && total < 2); const on = opts[s] && !off; return <button type="button" key={s} disabled={off} aria-pressed={on} className={`sc-mode ${on ? 'selected' : ''}`} onClick={() => setOpts({ ...opts, [s]: !opts[s] })}><i className="sc-mode-box" aria-hidden="true">{on ? '✓' : ''}</i><strong>{STAGE_LABEL[s]}</strong><span>{off ? 'Needs more cards in the deck.' : STAGE_HELP[s]}</span></button> })}</div>
        <label>What to show first</label>
        <div className="sc-amounts sc-dirs" role="group" aria-label="Direction">{DIRS.map(([id, label]) => <button type="button" key={id} className={opts.dir === id ? 'selected' : ''} onClick={() => setOpts({ ...opts, dir: id })}>{label}</button>)}</div>
        <button type="button" className="primary-button full-button" disabled={!total} onClick={() => (counts.m === total ? (resetAll(), startRound()) : startRound())}>{counts.m === total ? 'Start over' : counts.m + counts.l > 0 ? 'Continue learning' : 'Start learning'}</button>
        {counts.m + counts.l > 0 && counts.m !== total && <button type="button" className="quiet-button" onClick={resetAll}>Reset progress for this deck</button>}
      </div>
    </div>
  )

  if (phase === 'round' || phase === 'done') return (
    <div className="sc-wrap">
      <div className="panel sc-summary ln-summary">
        <h1>{phase === 'done' ? 'Deck mastered' : 'Round complete'}</h1>
        <p className="muted">{phase === 'done' ? `All ${total} cards mastered · ${fmt(elapsed)} · ${accuracy}% right overall` : `${stats.right} right, ${stats.wrong} missed this round · ${fmt(elapsed)}`}</p>
        <div className="ln-prog">{bar}<div className="sc-counts"><span><b>{counts.m}</b> mastered</span><span><b>{counts.l}</b> learning</span><span><b>{counts.n}</b> new</span></div></div>
        {stats.missed.length > 0 && <div className="sc-missed"><h3>Worth another look</h3>{stats.missed.map(id => byId[id] && <div key={id}><strong><MathText text={byId[id].term} /></strong><span><MathText text={byId[id].definition} /></span></div>)}</div>}
        <div className="sc-actions">
          {phase === 'round' && <button type="button" className="primary-button" onClick={startRound} autoFocus>Next round</button>}
          {phase === 'done' && <button type="button" className="primary-button" onClick={() => { resetAll() }}>Learn it again</button>}
          <button type="button" className="outline-button" onClick={onBack}>Study setup</button>
          <button type="button" className="quiet-button" onClick={onExit}>Finish</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className={`sc-wrap session ln-session ${tp.cls}`} style={tp.style}>
      <div className="sc-top">
        <button type="button" className="quiet-button" onClick={() => { setPhase('setup'); setCur(null) }}>Exit round</button>
        <div className="sc-title"><strong>{deck.name}</strong><span>Question {Math.min(pos.i + 1, pos.n)} of {pos.n} · {counts.m}/{total} mastered · {fmt(elapsed)}</span></div>
        <div className="sc-top-tools">{tp.tool}{themeBtn}</div>
      </div>
      <div className="sc-progress"><i style={{ width: `${total ? (counts.m / total) * 100 : 0}%` }} /></div>
      {cur && (
        <div className="sc-main ln-main">
          <div className={`sc-card ln-card ${cur.stage === 'see' ? 'flippable' : ''} ${flipped ? 'answer' : ''}`} onClick={() => { if (cur.stage === 'see') { if (!flipped) playSound('flip'); setFlipped(f => !f) } }} role={cur.stage === 'see' ? 'button' : undefined} tabIndex={cur.stage === 'see' ? 0 : undefined} aria-label={cur.stage === 'see' ? 'Flip card' : undefined} onKeyDown={e => { if (cur.stage === 'see' && (e.key === 'Enter')) { setFlipped(f => !f) } }}>
            <span className={`sc-method ln-stage s-${cur.stage}`}>{STAGE_LABEL[cur.stage]}</span>
            <span className="sc-side">{cur.stage === 'see' && flipped ? (cur.dir === 'def' ? 'Term' : 'Answer') : (cur.dir === 'def' ? 'Definition' : 'Term')}</span>
            {(cur.dir === 'term' || flipped || fb) && <CardImg src={cur.image} />}
            <strong className="sc-text"><MathText text={cur.stage === 'see' && flipped ? cur.answer : cur.prompt} /></strong>
            {!fb && !flipped && <Hint key={`${cur.id}${cur.stage}`} text={cur.hint} />}
            {cur.stage === 'tf' && <div className="ln-claim"><span className="sc-side">Is this the answer?</span><strong className="sc-text"><MathText text={cur.shown} /></strong></div>}
            {cur.stage === 'see' && !flipped && <span className="sc-tip">Tap or press Space to flip</span>}
          </div>

          {cur.stage === 'see' && flipped && <div className="ln-seebtns"><button type="button" className="outline-button" onClick={() => seeAnswer(false)}>Still learning <kbd>1</kbd></button><button type="button" className="primary-button" onClick={() => seeAnswer(true)}>Got it <kbd>2</kbd></button></div>}

          {cur.stage === 'mc' && <div className="quiz-options" role="group" aria-label="Choose the answer">{cur.options.map((o, i) => <button type="button" key={o.id} disabled={!!fb} className={`quiz-option ${fb ? (o.right ? 'correct' : fb.pick === o.id ? 'wrong' : '') : ''}`} onClick={() => pickMc(o)}><kbd>{i + 1}</kbd><MathText text={o.text} /></button>)}</div>}

          {cur.stage === 'tf' && <div className="ln-tf" role="group" aria-label="True or false">{[[true, 'True', '1'], [false, 'False', '2']].map(([v, label, k]) => <button type="button" key={label} disabled={!!fb} className={`quiz-option ${fb ? (v === cur.truth ? 'correct' : fb.pick === v ? 'wrong' : '') : ''}`} onClick={() => pickTf(v)}><kbd>{k}</kbd>{label}</button>)}</div>}

          {cur.stage === 'write' && <>
            <form className="sc-type" onSubmit={checkWritten}>
              <input autoFocus data-math="1" value={typed} onChange={e => onMathInput(e, setTyped)} placeholder="Type your answer" aria-label="Your answer" disabled={!!fb} autoComplete="off" />
              {!fb && <button className="primary-button" disabled={!typed.trim()}>Check</button>}
            </form>
            {!fb && <MathPad label="Math symbols" />}
          </>}

          {fb && (
            <div className={`sc-feedback ln-fb ${fb.ok ? 'ok' : 'bad'}`} aria-live="polite">
              <strong>{fb.ok ? (fb.overridden ? 'Counted as correct' : 'Correct') : 'Not quite'}</strong>
              {!fb.ok && cur.stage !== 'tf' && <span>Answer: <MathText text={cur.answer} /></span>}
              {!fb.ok && cur.stage === 'tf' && <span>{cur.truth ? 'That was the right pairing.' : 'Right answer: '}{!cur.truth && <MathText text={cur.answer} />}</span>}
              {!fb.ok && cur.stage === 'write' && <button type="button" className="quiet-button" onClick={override}>I was right</button>}
              <button type="button" className="primary-button" onClick={next} autoFocus={!fb.ok}>Continue</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
