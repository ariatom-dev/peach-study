import { useMemo } from 'react'
import Glyph from './Glyph.jsx'
import { addDays, todayKey } from './lib.js'

// Quiz results for the Stats tab: practice tests (ip-test-history) and the short quizzes in Learn (ip-quiz-log / ip-quiz-best).
const read = (k, f) => { try { const v = JSON.parse(window.localStorage.getItem(k)); return v ?? f } catch { return f } }
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
const label = k => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const tone = p => (p >= 80 ? 'good' : p >= 60 ? 'ok' : 'low')

function ScoreLine({ tests }) {
  const W = 640, H = 170, L = 30, R = 10, T = 12, B = 22; const n = tests.length
  const x = i => L + ((W - L - R) * (n <= 1 ? 0.5 : i / (n - 1))); const y = v => T + (H - T - B) * (1 - v / 100)
  const d = tests.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(t.pct).toFixed(1)}`).join(' ')
  return <svg className="qz-line" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Practice test scores over time">
    {[0, 50, 100].map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="g" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
    <line x1={L} x2={W - R} y1={y(80)} y2={y(80)} className="goal" /><text x={W - R} y={y(80) - 5} textAnchor="end" className="goal-t">80% target</text>
    {n > 1 && <path d={`${d} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill="var(--accent)" opacity=".1" />}
    {n > 1 && <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />}
    {tests.map((t, i) => <circle key={t.t} cx={x(i)} cy={y(t.pct)} r="4.5" className={`dot ${tone(t.pct)}`}><title>{`${label(t.day)}: ${t.right}/${t.total} (${t.pct}%)`}</title></circle>)}
    {[0, n - 1].filter((v, i, a) => v >= 0 && a.indexOf(v) === i).map(i => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 && n > 1 ? 'start' : n === 1 ? 'middle' : 'end'} className="ax">{label(tests[i].day)}</text>)}
  </svg>
}

export default function QuizStats({ decks = [], range = 30 }) {
  const today = todayKey(); const from = addDays(today, -(range - 1))
  const { all, tests, prev, minis, best } = useMemo(() => {
    const raw = read('ip-test-history', []); const all = (Array.isArray(raw) ? raw : []).filter(t => t && t.total > 0 && t.day).sort((a, b) => a.t - b.t)
    const log = read('ip-quiz-log', []); const minis = (Array.isArray(log) ? log : []).filter(m => m && m.n > 0)
    return { all, tests: all.filter(t => t.day >= from), prev: all.filter(t => t.day < from && t.day >= addDays(from, -range)), minis: minis.filter(m => new Date(m.t).toISOString().slice(0, 10) >= from), best: read('ip-quiz-best', {}) }
  }, [from, range])
  const nameOf = id => (decks.find(d => String(d.id) === String(id)) || {}).name || 'A deck'
  const bestEntries = Object.entries(best || {}).filter(([, v]) => v && v.n > 0).sort((a, b) => b[1].s / b[1].n - a[1].s / a[1].n)
  const hasMini = bestEntries.length > 0

  if (!all.length && !hasMini) return <div className="panel qz"><div className="panel-heading"><div><h2>Quizzes</h2><p className="muted">Scores from practice tests and quick quizzes show up here.</p></div></div>
    <div className="qz-empty"><Glyph name="chart" size={30} /><strong>No quizzes yet</strong><p className="muted">Take a practice test in Study, or the short quiz after a Learn article, and your scores, pace and weak spots build up here.</p></div></div>

  const avgNow = avg(tests.map(t => t.pct)); const avgPrev = avg(prev.map(t => t.pct)); const delta = tests.length && prev.length ? Math.round(avgNow - avgPrev) : null
  const bestT = tests.reduce((b, t) => (!b || t.pct > b.pct ? t : b), null)
  const qTotal = tests.reduce((n, t) => n + t.total, 0); const secs = tests.reduce((n, t) => n + (t.secs || 0), 0)
  const pace = qTotal ? secs / qTotal : 0
  const byDeck = Object.entries(tests.reduce((m, t) => { (m[t.d] = m[t.d] || []).push(t); return m }, {})).map(([id, list]) => {
    const last3 = avg(list.slice(-3).map(t => t.pct)); const before = list.slice(0, -3); const trend = before.length ? last3 - avg(before.slice(-3).map(t => t.pct)) : 0
    return { id, name: nameOf(id), n: list.length, avg: avg(list.map(t => t.pct)), best: Math.max(...list.map(t => t.pct)), last: list[list.length - 1], spark: list.slice(-8), trend }
  }).sort((a, b) => a.avg - b.avg)
  const weakest = byDeck[0]
  const recent = [...tests].reverse().slice(0, 6)
  const miniAvg = minis.length ? avg(minis.map(m => (m.s / m.n) * 100)) : null

  return <div className="panel qz">
    <div className="panel-heading"><div><h2>Quizzes</h2><p className="muted">{tests.length ? `${tests.length} practice test${tests.length === 1 ? '' : 's'} in the last ${range} days${weakest && byDeck.length > 1 ? `. ${weakest.name} is your weakest deck (${Math.round(weakest.avg)}%).` : '.'}` : all.length ? `No practice tests in the last ${range} days. Showing your quick quizzes below.` : 'Your quick quiz scores.'}</p></div></div>
    {tests.length > 0 && <>
      <div className="qz-tiles">
        <div><b>{tests.length}</b><span>tests taken</span></div>
        <div><b>{Math.round(avgNow)}<small>%</small>{delta !== null && <em className={delta >= 0 ? 'up' : 'down'}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}</em>}</b><span>average score</span></div>
        <div><b>{bestT ? bestT.pct : 0}<small>%</small></b><span>best score</span></div>
        <div><b>{pace ? `${Math.round(pace)}s` : '–'}</b><span>per question</span></div>
      </div>
      <ScoreLine tests={all.slice(-20)} />
      <div className="qz-cols">
        <div>
          <h4>By deck</h4>
          <ul className="qz-decks">{byDeck.map(d => <li key={d.id}>
            <div className="qz-dn"><strong>{d.name}</strong><small>{d.n} test{d.n === 1 ? '' : 's'} · best {d.best}% · last {d.last.pct}%</small></div>
            <span className="qz-spark" aria-hidden="true">{d.spark.map(t => <i key={t.t} className={tone(t.pct)} style={{ height: `${Math.max(12, t.pct)}%` }} />)}</span>
            <span className={`qz-pill ${tone(d.avg)}`}>{Math.round(d.avg)}%</span>
            <span className={`qz-tr ${d.trend > 1 ? 'up' : d.trend < -1 ? 'down' : ''}`} title="Last 3 tests compared with the 3 before">{d.trend > 1 ? '▲' : d.trend < -1 ? '▼' : '–'}</span>
          </li>)}</ul>
        </div>
        <div>
          <h4>Recent tests</h4>
          <ul className="qz-recent">{recent.map(t => <li key={t.t}><span className={`qz-pill ${tone(t.pct)}`}>{t.pct}%</span><div><strong>{nameOf(t.d)}</strong><small>{label(t.day)} · {t.right}/{t.total} right{t.secs ? ` · ${mmss(t.secs)}` : ''}</small></div></li>)}</ul>
        </div>
      </div>
    </>}
    {hasMini && <div className="qz-mini">
      <h4>Quick quizzes <small>{miniAvg !== null ? `${minis.length} taken · average ${Math.round(miniAvg)}%` : 'best score per topic'}</small></h4>
      <ul>{bestEntries.slice(0, 8).map(([term, v]) => <li key={term}><span>{term}</span><i><b className={tone((v.s / v.n) * 100)} style={{ width: `${(v.s / v.n) * 100}%` }} /></i><em>{v.s}/{v.n}</em></li>)}</ul>
    </div>}
  </div>
}
