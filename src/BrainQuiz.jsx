import { useMemo, useState } from 'react'
import { useKV } from './synced.js'
import { buzz } from './lib.js'
import { ENTRIES } from './words.js'

// Brain exercise: five quick questions built from the Learn library (match the term to its meaning). One round per day counts toward the streak; you can always practice more.
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
export function buildRound(cats, seed, n = 5) {
  const pool = (cats?.length ? cats : Object.keys(ENTRIES)).flatMap(c => ENTRIES[c] || [])
  if (pool.length < 4) return []
  const pick = i => pool[(hash(`${seed}:${i}`)) % pool.length]
  const out = []; const used = new Set()
  for (let i = 0; out.length < n && i < n * 6; i++) {
    const e = pick(i); if (used.has(e.term)) continue; used.add(e.term)
    const same = (ENTRIES[e.cat] || []).filter(x => x.term !== e.term)
    const others = [...same].sort((a, b) => hash(`${seed}${a.term}`) - hash(`${seed}${b.term}`)).slice(0, 2)
    if (others.length < 2) continue
    const opts = [e, ...others].sort((a, b) => hash(`${seed}o${a.term}`) - hash(`${seed}o${b.term}`))
    out.push({ q: e.text, answer: e.term, opts: opts.map(o => o.term), cat: e.cat })
  }
  return out
}
export default function BrainQuiz({ cats, embedded, seed = '', n = 5 }) {
  const [st, setSt] = useKV('ip-brain', { day: '', best: 0, streak: 0, last: '' })
  const s = st || {}
  const [round, setRound] = useState(0)
  const qs = useMemo(() => buildRound(cats, `${seed || dayKey()}#${round}`, n), [round, cats && cats.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0); const [picked, setPicked] = useState(null); const [score, setScore] = useState(0); const [done, setDone] = useState(false)
  const q = qs[i]
  const choose = o => {
    if (picked) return
    setPicked(o); const ok = o === q.answer; buzz(ok ? 8 : 4); if (ok) setScore(v => v + 1)
  }
  const next = () => {
    if (i + 1 >= qs.length) {
      setDone(true)
      const today = dayKey(); const total = score
      setSt(cur => { const c = cur || {}; const y = new Date(); y.setDate(y.getDate() - 1); const yk = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`; const streak = c.last === today ? c.streak || 1 : c.last === yk ? (c.streak || 0) + 1 : 1; return { ...c, last: today, streak, best: Math.max(c.best || 0, total) } })
    } else { setI(i + 1); setPicked(null) }
  }
  const again = () => { setRound(r => r + 1); setI(0); setPicked(null); setScore(0); setDone(false) }
  return (
    <>
      {!embedded && <div className="panel-heading"><div><h2>Brain exercise</h2><p className="muted">Five quick questions from Learn{s.streak ? ` · ${s.streak} day streak` : ''}</p></div></div>}
      {!q ? <p className="muted">Pick a few topics in Learn to start.</p> : done ? <div className="bq-done"><strong>{score} of {qs.length}</strong><p className="muted">{score === qs.length ? 'Perfect round.' : score >= 3 ? 'Nice work.' : 'Good practice. Try another round.'}{s.best ? ` Best: ${s.best}.` : ''}</p><button type="button" className="outline-button" onClick={again}>New round</button></div> : <div className="bq">
        <small className="bq-n">Question {i + 1} of {qs.length}</small>
        <p className="bq-q">Which term means: “{q.q}”</p>
        <div className="bq-opts">{q.opts.map(o => <button type="button" key={o} className={`bq-opt ${picked ? (o === q.answer ? 'right' : o === picked ? 'wrong' : '') : ''}`} onClick={() => choose(o)} disabled={!!picked && o !== picked && o !== q.answer}>{o}</button>)}</div>
        {picked && <button type="button" className="outline-button bq-next" onClick={next}>{i + 1 >= qs.length ? 'See result' : 'Next'}</button>}
      </div>}
    </>
  )
}
