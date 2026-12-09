import { useMemo, useState } from 'react'
import { buzz } from './lib.js'
import { ENTRIES } from './words.js'
import { A1 } from './articles1.js'
import { A2 } from './articles2.js'
import { LONG } from './longform.js'
import { FAKE } from './fake.js'

// Mini article for a Learn card, then an optional quiz written from that article's key points.
const ARTICLES = { ...A1, ...A2 }
export const longFor = term => LONG[String(term).toLowerCase()] || null
export const articleFor = term => ARTICLES[String(term).toLowerCase()] || null
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const shuffle = (arr, seed) => [...arr].sort((a, b) => hash(`${seed}${a}`) - hash(`${seed}${b}`))

const SWAPS = [['increase', 'decrease'], ['increases', 'decreases'], ['raises', 'lowers'], ['rises', 'falls'], ['more', 'less'], ['higher', 'lower'], ['high', 'low'], ['before', 'after'], ['positive', 'negative'], ['stimulates', 'inhibits'], ['speeds up', 'slows down'], ['into', 'out of'], ['faster', 'slower'], ['gains', 'loses'], ['all', 'none'], ['always', 'never'], ['uses', 'does not use'], ['requires', 'does not require']]
const twist = p => { for (const [x, y] of SWAPS) { const r = new RegExp(`\\b${x}\\b`, 'i'); if (r.test(p)) return p.replace(r, m => (m[0] === m[0].toUpperCase() ? y[0].toUpperCase() + y.slice(1) : y)) } return null }
const words = t => new Set(String(t).toLowerCase().match(/[a-z]{4,}/g) || [])
const overlap = (a, b) => { const A = words(a), B = words(b); let n = 0; A.forEach(w => { if (B.has(w)) n++ }); return n }
const sentences = t => String(t).split(/(?<=[.!?])\s+/).map(x => x.trim()).filter(x => x.length > 25)
const uniq = arr => [...new Set(arr.filter(Boolean))]

// Questions are written from the article: plausible wrong answers (a twisted version of the truth, or a point from a close neighbour), "which is NOT true", a fill-in-the-blank from the detail text, and both directions of term and definition.
export function buildLong(item) {
  const L = longFor(item.term); if (!L) return null
  const pool = (ENTRIES[item.cat] || []).filter(e => e.term.toLowerCase() !== item.term.toLowerCase())
  const near = p => pool.flatMap(e => (longFor(e.term)?.points || articleFor(e.term)?.slice(1) || [])).sort((a, b) => overlap(b, p) - overlap(a, p) || hash(a + item.term) - hash(b + item.term))
  const qs = []
  qs.push({ q: L.scn.q, answer: L.scn.a, opts: shuffle([L.scn.a, ...L.scn.w], `s${item.term}`), why: L.more[0], hard: true })
  const pts = shuffle(L.points, `p${item.term}`)
  pts.slice(0, 3).forEach((p, i) => {
    const fk = shuffle(FAKE[item.term.toLowerCase()] || [], `f${item.term}${i}`); const wrong = uniq([i === 0 ? L.miss : null, ...fk, twist(p), ...near(p).slice(0, 4)]).filter(w => w !== p).slice(0, 3)
    qs.push({ q: `Which statement about “${item.term}” is true?`, answer: p, opts: shuffle([p, ...wrong], `t${item.term}${i}`), why: L.more[Math.min(i + 1, L.more.length - 1)] })
  })
  qs.push({ q: `Which of these is a common misconception about “${item.term}”?`, answer: L.miss, opts: shuffle([L.miss, ...pts.slice(0, 3)], `m${item.term}`), why: `That statement is false. ${L.points[0]}` })
  const f0 = (FAKE[item.term.toLowerCase()] || [])[0]; if (f0) qs.push({ q: `Which of these is NOT true about “${item.term}”?`, answer: f0, opts: shuffle([f0, ...pts.slice(0, 3)], `n${item.term}`), why: `The other three are accurate. ${L.points[0]}` })
  const defs = [...pool].sort((a, b) => overlap(b.text, item.text) - overlap(a.text, item.text)).slice(0, 3)
  if (defs.length >= 3) qs.push({ q: `Which term fits this description? “${item.text}”`, answer: item.term, opts: shuffle([item.term, ...defs.map(d => d.term)], `d${item.term}`), why: `${item.term}: ${item.text}` })
  return qs.filter(q => q.opts.length >= 3)
}

export function buildQuiz(item) {
  const long = buildLong(item); if (long) return long
  const art = articleFor(item.term); if (!art) return []
  const [more, ...pts] = art
  const pool = (ENTRIES[item.cat] || []).filter(e => e.term.toLowerCase() !== item.term.toLowerCase())
  const others = pool.map(e => ({ e, art: articleFor(e.term) })).filter(x => x.art)
  const nearPts = p => others.flatMap(x => x.art.slice(1)).sort((a, b) => overlap(b, p) - overlap(a, p) || hash(a + item.term) - hash(b + item.term))
  const sents = sentences(more)
  const trues = uniq([...pts, item.text, sents[0]])
  const qs = []
  pts.forEach((p, i) => {
    const t = twist(p); const near = nearPts(p); const close = near.filter(w => overlap(w, p) > 0); const wrong = uniq([t, ...close.slice(0, 3), ...near.slice(0, 3)]).filter(w => w !== p).slice(0, 3)
    qs.push({ q: `Which statement about “${item.term}” is true?`, answer: p, opts: shuffle([p, ...wrong], `a${item.term}${i}`), why: more })
  })
  const falseOne = uniq([twist(pts[0] || ''), twist(pts[1] || ''), twist(item.text), ...nearPts(item.text).slice(0, 2)]).find(f => f && !trues.includes(f))
  if (falseOne && trues.length >= 3) qs.push({ q: `Which of these is NOT true about “${item.term}”?`, answer: falseOne, opts: shuffle([falseOne, ...trues.slice(0, 3)], `n${item.term}`), why: `The other three come straight from the reading. ${trues[0]}` })
  const defs = [...pool].sort((a, b) => overlap(b.text, item.text) - overlap(a.text, item.text) || hash(a.term + item.term) - hash(b.term + item.term)).slice(0, 3)
  if (defs.length >= 2) {
    qs.push({ q: `Which term fits this description? “${item.text}”`, answer: item.term, opts: shuffle([item.term, ...defs.map(d => d.term)], `t${item.term}`), why: `${item.term}: ${item.text}` })
    qs.push({ q: `Which description matches “${item.term}”?`, answer: item.text, opts: shuffle([item.text, ...defs.map(d => d.text)], `x${item.term}`), why: `${item.term}: ${item.text}` })
  }
  const cs = sents.find(x => /\d|[A-Z][a-z]{5,}/.test(x.slice(8)) || x.length > 50)
  if (cs) {
    const cand = (cs.match(/[A-Za-z]{7,}/g) || []).filter(w => !item.term.toLowerCase().includes(w.toLowerCase()))
    const target = cand.sort((a, b) => b.length - a.length)[0]
    if (target) {
      const pool2 = uniq(others.flatMap(x => (x.art[0].match(/[A-Za-z]{7,}/g) || [])).filter(w => w.toLowerCase() !== target.toLowerCase())).sort((a, b) => Math.abs(a.length - target.length) - Math.abs(b.length - target.length) || hash(a + item.term) - hash(b + item.term)).slice(0, 3)
      if (pool2.length >= 2) qs.push({ q: `Fill in the blank: “${cs.replace(target, '_____')}”`, answer: target, opts: shuffle([target, ...pool2], `f${item.term}`), why: cs })
    }
  }
  return qs.filter(q => q.opts.length >= 3)
}

const bestKey = 'ip-quiz-best'
const readBest = () => { try { return JSON.parse(window.localStorage.getItem(bestKey) || '{}') } catch { return {} } }

export default function Reader({ item, onDone }) {
  const art = articleFor(item.term); const long = longFor(item.term)
  const [best, setBest] = useState(() => readBest()[item.term] || null)
  const [log, setLog] = useState([])
  const [quiz, setQuiz] = useState(false)
  const qs = useMemo(() => buildQuiz(item), [item.term]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0); const [pick, setPick] = useState(null); const [score, setScore] = useState(0); const [end, setEnd] = useState(false); const [missed, setMissed] = useState([])
  const q = qs[i]
  const choose = o => { if (pick) return; setPick(o); setLog(l => [...l, o === q.answer]); if (o === q.answer) setScore(s => s + 1); else setMissed(m => [...m, { q: q.q, answer: q.answer }]); buzz(o === q.answer ? 8 : 4) }
  const next = () => { if (i + 1 >= qs.length) { setEnd(true); onDone?.(score); try { const lg = JSON.parse(window.localStorage.getItem('ip-quiz-log') || '[]'); lg.push({ term: item.term, s: score, n: qs.length, t: Date.now() }); window.localStorage.setItem('ip-quiz-log', JSON.stringify(lg.slice(-200))) } catch { /* optional */ } try { const all = readBest(); const prev = all[item.term]; if (!prev || score > prev.s) { all[item.term] = { s: score, n: qs.length }; window.localStorage.setItem(bestKey, JSON.stringify(all)); setBest(all[item.term]) } } catch { /* optional */ } } else { setI(i + 1); setPick(null) } }
  const again = () => { setI(0); setPick(null); setScore(0); setEnd(false); setMissed([]); setLog([]) }
  return (
    <article className="wd-article">
      {!quiz && <><b>About {item.term}</b>
      <p>{item.text}</p></>}
      {!quiz && (art ? <>
        {long ? long.more.map(p => <p key={p.slice(0, 30)}>{p}</p>) : <p>{art[0]}</p>}
        <b>Key points</b>
        <ul className="wd-rel-list">{(long ? long.points : art.slice(1)).map(p => <li key={p}>{p}</li>)}</ul>
        {long && <><b>Common misconception</b><p className="wd-miss">{long.miss} <em>(This is false.)</em></p></>}
      </> : <p className="muted">A longer write-up for this one is coming.</p>)}
      {art && !quiz && <button type="button" className="outline-button" onClick={() => setQuiz(true)}>Take the mini quiz</button>}
      {quiz && <button type="button" className="quiet-button" onClick={() => { setQuiz(false); again() }}>← Back to the article</button>}
      {quiz && qs.length > 0 && (end ? <div className="bq-done"><div className="bq-score" style={{ '--p': Math.round(score / qs.length * 100) }}><b>{Math.round(score / qs.length * 100)}%</b></div><strong>{score} of {qs.length} correct</strong><div className="bq-dots done">{log.map((ok, k) => <i key={k} className={ok ? 'ok' : 'no'} />)}</div><p className="muted">{score === qs.length ? 'Perfect. You know this one well.' : score >= qs.length - 2 ? 'Strong grasp. Review the missed ones below.' : score >= Math.ceil(qs.length / 2) ? 'Getting there. Read the key points, then retake it.' : 'Not yet. Read the article again, then retake it.'}{best && <> Best: {Math.max(best.s, score)}/{qs.length}.</>}</p>
        {missed.length > 0 && <ul className="bq-review">{missed.map(m => <li key={m.q}><small>{m.q}</small><span>{m.answer}</span></li>)}</ul>}
        <button type="button" className="outline-button" onClick={again}>Try again</button></div> : <div className="bq">
        <div className="bq-top"><small className="bq-n">Question {i + 1} of {qs.length}{q.hard ? ' · applied' : ''}</small><div className="bq-dots">{qs.map((_, k) => <i key={k} className={k < log.length ? (log[k] ? 'ok' : 'no') : k === i ? 'now' : ''} />)}</div></div>
        <p className="bq-q">{q.q}</p>
        <div className="bq-opts">{q.opts.map(o => <button type="button" key={o} className={`bq-opt ${pick ? (o === q.answer ? 'right' : o === pick ? 'wrong' : '') : ''}`} onClick={() => choose(o)} disabled={!!pick && o !== pick && o !== q.answer}>{o}</button>)}</div>
        {pick && <p className={`bq-why ${pick === q.answer ? 'ok' : 'no'}`}><b>{pick === q.answer ? 'Right.' : 'Not quite.'}</b> {q.why}</p>}
        {pick && <button type="button" className="outline-button bq-next" onClick={next}>{i + 1 >= qs.length ? 'See result' : 'Next'}</button>}
      </div>)}
    </article>
  )
}
