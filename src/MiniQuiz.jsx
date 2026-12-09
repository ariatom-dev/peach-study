import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MathText } from './math.js'
import { buildQuestion, shuffle } from './quiz.js'
import { buzz, todayKey } from './lib.js'

// A short, friendly quiz from one deck: pick a deck, pick 5 or 10 questions, get instant feedback, finish with a score.
const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const LENGTHS = [5, 10]
const cheer = pct => pct === 100 ? ['Perfect round!', 'Every single one. That deck is yours.'] : pct >= 80 ? ['Great work!', 'You really know this one.'] : pct >= 60 ? ['Solid start.', 'A little more review and it will stick.'] : ['Good practice.', 'Missing them now is how you remember them later.']

// Cards you have not seen or that are due come first, then the rest, so a short quiz is worth your time.
function pickCards(deck, n) {
  const sched = read('ip-card-sched', {}); const today = todayKey()
  const due = []; const rest = []
  deck.cards.forEach(c => { const s = sched[`${deck.id}:${c.id}`]; (!s || s.due <= today ? due : rest).push(c) })
  return [...shuffle(due), ...shuffle(rest)].slice(0, n)
}
function build(deck, n) {
  const cards = deck.cards; const pool = pickCards(deck, n)
  const canMc = cards.length >= 3
  return pool.map((card, i) => buildQuestion(canMc && i % 3 !== 2 ? 'mc' : 'tf', card, cards, 'term'))
}

export default function MiniQuiz({ decks, startDeckId, onClose, onStudy, onToast }) {
  const usable = useMemo(() => decks.filter(d => d.cards.length >= 2), [decks])
  const [deckId, setDeckId] = useState(() => (usable.some(d => d.id === startDeckId) ? startDeckId : usable[0]?.id))
  const [len, setLen] = useState(() => read('ip-miniquiz-len', 5))
  const [qs, setQs] = useState(null); const [i, setI] = useState(0); const [pick, setPick] = useState(null)
  const [results, setResults] = useState([]); const [streak, setStreak] = useState(0); const [best, setBest] = useState(0)
  const deck = usable.find(d => d.id === deckId)
  const box = useRef(null)
  const n = deck ? Math.min(len, deck.cards.length) : 0

  const start = (cards) => {
    if (!deck) return
    const list = cards ? cards.map((card, k) => buildQuestion(deck.cards.length >= 3 && k % 3 !== 2 ? 'mc' : 'tf', card, deck.cards, 'term')) : build(deck, n)
    try { window.localStorage.setItem('ip-miniquiz-len', JSON.stringify(len)) } catch { /* optional */ }
    setQs(list); setI(0); setPick(null); setResults([]); setStreak(0); setBest(0)
  }
  const q = qs ? qs[i] : null
  const done = qs && results.length === qs.length
  const score = results.filter(r => r.ok).length

  const answer = (value, ok) => {
    if (pick !== null || !q) return
    setPick(value); buzz(ok ? 8 : 4)
    const next = ok ? streak + 1 : 0; setStreak(next); setBest(b => Math.max(b, next))
    setResults(r => [...r, { q, ok }])
  }
  const advance = () => {
    if (!qs) return
    if (i + 1 >= qs.length) {
      const s = results.filter(r => r.ok).length
      try { const lg = read('ip-quiz-log', []); lg.push({ term: deck.name, s, n: qs.length, t: Date.now() }); window.localStorage.setItem('ip-quiz-log', JSON.stringify(lg.slice(-200))) } catch { /* optional */ }
      try { const all = read('ip-quiz-best', {}); const prev = all[deck.id]; if (!prev || s / qs.length >= prev.s / prev.n) { all[deck.id] = { s, n: qs.length }; window.localStorage.setItem('ip-quiz-best', JSON.stringify(all)) } } catch { /* optional */ }
      setI(i + 1)
    } else { setI(i + 1); setPick(null) }
  }
  const showEnd = done && i >= qs.length

  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') { onClose(); return }
      if (!q || showEnd) return
      if (pick !== null) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance() } return }
      if (q.stage === 'mc') { const k = Number(e.key); if (k >= 1 && k <= q.options.length) answer(q.options[k - 1].id, q.options[k - 1].right) }
      else if (q.stage === 'tf') { if (e.key.toLowerCase() === 't') answer('t', q.truth); else if (e.key.toLowerCase() === 'f') answer('f', !q.truth) }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  })
  useEffect(() => { box.current?.focus() }, [])

  const missed = results.filter(r => !r.ok)
  const answered = pick !== null
  const shell = document.querySelector('.app-shell') || document.body

  return createPortal(
    <div className="mq-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="mq" role="dialog" aria-modal="true" aria-label="Mini quiz" ref={box} tabIndex={-1}>
        <div className="mq-head"><strong>Mini quiz</strong>{qs && !showEnd && <span className="mq-streak" title="Right in a row">{streak > 1 ? '🔥 ' : ''}{streak} in a row</span>}<button type="button" className="quiet-button" onClick={onClose} aria-label="Close">✕</button></div>

        {!usable.length && <div className="mq-empty"><strong>You need a deck with at least 2 cards.</strong><p className="muted">Make a deck, add a few cards, then come back for a quick quiz.</p><button type="button" className="primary-button" onClick={onClose}>Got it</button></div>}

        {usable.length > 0 && !qs && <div className="mq-setup">
          <p className="muted">A quick round to warm up your memory. Cards you have not seen or that are due come first.</p>
          <div className="mq-label">Deck</div>
          <div className="mq-decks" role="radiogroup" aria-label="Deck">{usable.map(d => <button type="button" role="radio" aria-checked={d.id === deckId} key={d.id} className={d.id === deckId ? 'on' : ''} onClick={() => setDeckId(d.id)}><b>{d.name}</b><small>{d.cards.length} cards</small></button>)}</div>
          <div className="mq-label">Questions</div>
          <div className="mq-len" role="radiogroup" aria-label="Number of questions">{LENGTHS.map(l => <button type="button" role="radio" aria-checked={len === l} key={l} className={len === l ? 'on' : ''} disabled={deck && deck.cards.length < l && l !== LENGTHS[0]} onClick={() => setLen(l)}>{l}</button>)}</div>
          <button type="button" className="primary-button mq-go" disabled={!deck} onClick={() => start()}>Start · {n} question{n === 1 ? '' : 's'}</button>
        </div>}

        {qs && !showEnd && q && <div className="mq-play">
          <div className="mq-prog" aria-label={`Question ${i + 1} of ${qs.length}`}>{qs.map((_, k) => <i key={k} className={k < results.length ? (results[k].ok ? 'ok' : 'bad') : k === i ? 'now' : ''} />)}</div>
          <div className="mq-count">{deck.name} · {i + 1} of {qs.length}</div>
          {q.stage === 'mc' ? <>
            <div className="mq-prompt"><MathText text={q.prompt} /></div>
            <div className="mq-opts">{q.options.map((o, k) => <button type="button" key={o.id} className={`mq-opt ${answered ? (o.right ? 'right' : pick === o.id ? 'wrong' : 'dim') : ''}`} disabled={answered} onClick={() => answer(o.id, o.right)}><kbd>{k + 1}</kbd><span><MathText text={o.text} /></span></button>)}</div>
          </> : <>
            <div className="mq-prompt"><MathText text={q.prompt} /></div>
            <div className="mq-tf-ans"><small>Is this the right answer?</small><div><MathText text={q.shown} /></div></div>
            <div className="mq-opts mq-two">{[['t', 'True', q.truth], ['f', 'False', !q.truth]].map(([id, label, right]) => <button type="button" key={id} className={`mq-opt ${answered ? (right ? 'right' : pick === id ? 'wrong' : 'dim') : ''}`} disabled={answered} onClick={() => answer(id, right)}><kbd>{id.toUpperCase()}</kbd><span>{label}</span></button>)}</div>
          </>}
          <div className={`mq-fb ${answered ? 'show' : ''}`} aria-live="polite">{answered && <>
            <strong className={results[results.length - 1].ok ? 'ok' : 'bad'}>{results[results.length - 1].ok ? ['Yes!', 'Nice.', 'Correct.', 'You got it.'][i % 4] : 'Not quite.'}</strong>
            {!results[results.length - 1].ok && <span>Answer: <b><MathText text={q.answer} /></b></span>}
            <button type="button" className="primary-button" onClick={advance} autoFocus>{i + 1 >= qs.length ? 'See score' : 'Next'} <kbd>↵</kbd></button></>}</div>
        </div>}

        {showEnd && <div className="mq-end">
          <div className="mq-ring" style={{ '--p': Math.round(score / qs.length * 100) }}><b>{score}<small>/{qs.length}</small></b></div>
          <h3>{cheer(Math.round(score / qs.length * 100))[0]}</h3>
          <p className="muted">{cheer(Math.round(score / qs.length * 100))[1]}{best > 2 ? ` Best streak: ${best}.` : ''}</p>
          {missed.length > 0 && <div className="mq-missed"><div className="mq-label">To review</div>{missed.map((r, k) => <div key={k}><span><MathText text={r.q.prompt} /></span><b><MathText text={r.q.answer} /></b></div>)}</div>}
          <div className="mq-actions">
            <button type="button" className="primary-button" onClick={() => start()}>Another round</button>
            {missed.length > 0 && <button type="button" className="outline-button" onClick={() => start(missed.map(r => deck.cards.find(c => c.id === r.q.id)).filter(Boolean))}>Retry the {missed.length} missed</button>}
            <button type="button" className="outline-button" onClick={() => { onClose(); onStudy?.(deck.id) }}>Study this deck</button>
            <button type="button" className="quiet-button" onClick={() => { setQs(null); setResults([]) }}>Pick another deck</button>
          </div>
        </div>}
      </div>
    </div>, shell)
}
