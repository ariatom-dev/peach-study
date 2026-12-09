import { useMemo, useState } from 'react'
import Glyph from './Glyph.jsx'
import { Face, MOODS } from './InsightsParts.jsx'
import { addDays, buzz, todayKey } from './lib.js'

// Everything you have said in check-ins, in four views: Trends, Calendar (one day at a time), Search, and Your questions.
const KINDS = [['energy', 'Energy'], ['mood', 'Mood'], ['win', 'Wins'], ['hour', 'Next block'], ['avoid', 'Putting off'], ['learn', 'Learned'], ['tomorrow', 'Tomorrow'], ['text', 'Reflections'], ['note', 'Daily notes'], ['goal', 'Daily goals']]
const KIND_NAME = Object.fromEntries(KINDS)
const energyVal = e => { if (!(e.kind === 'energy' || /energy/i.test(e.q || ''))) return 0; const m = /^(\d)\/5/.exec(e.a || ''); return m ? Number(m[1]) : 0 }
const moodVal = e => { if (e.kind !== 'mood') return 0; const m = /^(\d)\/5/.exec(e.a || ''); return m ? Number(m[1]) : 0 }
const partOf = t => { const h = new Date(t).getHours(); return h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : 'Evening' }
const longDay = k => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
const shortDay = k => new Date(`${k}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const clock = t => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const ago = k => { const n = Math.round((new Date(`${todayKey()}T12:00:00`) - new Date(`${k}T12:00:00`)) / 86400000); return n === 0 ? '' : n === 1 ? 'yesterday' : `${n} days ago` }
const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0)
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const WDFULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// A line through only the days that have a value (gaps are bridged, not drawn as zero).
function Trend({ points, color, label }) {
  const W = 640, H = 170, L = 26, R = 10, T = 12, B = 22
  const n = points.length; const x = i => L + ((W - L - R) * (n <= 1 ? 0.5 : i / (n - 1))); const y = v => T + (H - T - B) * (1 - (v - 1) / 4)
  const have = points.map((p, i) => (p.v ? { ...p, x: x(i), y: y(p.v) } : null)).filter(Boolean)
  const d = have.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
  return <svg className="chh-trend" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    {[1, 3, 5].map(v => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="g" /><text x={L - 6} y={y(v) + 4} textAnchor="end">{v}</text></g>)}
    {have.length > 1 && <path d={`${d} L${have[have.length - 1].x},${H - B} L${have[0].x},${H - B} Z`} fill={color} opacity=".1" />}
    {have.length > 1 && <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />}
    {have.map(p => <circle key={p.k} cx={p.x} cy={p.y} r="4" fill="var(--surface)" stroke={color} strokeWidth="2"><title>{`${shortDay(p.k)}: ${p.v.toFixed(1)}`}</title></circle>)}
    {[0, Math.floor((n - 1) / 2), n - 1].filter((v, i, a) => a.indexOf(v) === i).map(i => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="ax">{points[i].k === todayKey() ? 'Today' : shortDay(points[i].k)}</text>)}
  </svg>
}

export default function CheckInHistory({ answers, setAnswers, journal, customs, setCustoms, streak, onAsk }) {
  const today = todayKey()
  const [tab, setTab] = useState('look')
  const [metric, setMetric] = useState('energy')
  const [rng, setRng] = useState(30)
  const [sel, setSel] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [q, setQ] = useState('')
  const [kinds, setKinds] = useState(['learn'])
  const [armed, setArmed] = useState(0)
  const [copied, setCopied] = useState(false)

  const days = useMemo(() => Array.from({ length: rng }, (_, i) => addDays(today, -(rng - 1 - i))), [rng, today])
  const dayInfo = k => {
    const list = answers[k] || []; const j = journal[k] || {}
    const en = list.map(energyVal).filter(Boolean); const mo = list.map(moodVal).filter(Boolean)
    return { n: list.length, energy: avg(en), mood: j.mood || avg(mo), j }
  }
  const points = days.map(k => { const d = dayInfo(k); return { k, v: metric === 'energy' ? d.energy : metric === 'mood' ? d.mood : 0 } })
  const counts = days.map(k => (answers[k] || []).length)
  const maxCount = Math.max(1, ...counts)
  const activeDays = counts.filter(Boolean).length
  const metricAvg = avg(points.map(p => p.v).filter(Boolean))

  // Insights
  const byPart = { Morning: [], Afternoon: [], Evening: [] }; const byDow = Array.from({ length: 7 }, () => [])
  Object.entries(answers).forEach(([k, list]) => list.forEach(e => { const v = energyVal(e); if (v) { byPart[partOf(e.t)].push(v); byDow[new Date(`${k}T12:00:00`).getDay()].push(v) } }))
  const partAvg = Object.entries(byPart).map(([name, a]) => ({ name, v: avg(a), n: a.length }))
  const dowAvg = byDow.map((a, i) => ({ name: WD[i], full: WDFULL[i], v: avg(a), n: a.length }))
  const bestDow = [...dowAvg].filter(d => d.n >= 2).sort((a, b) => b.v - a.v)[0]
  const bestPart = [...partAvg].filter(d => d.n >= 2).sort((a, b) => b.v - a.v)[0]

  // Calendar
  const [yy, mm] = month.split('-').map(Number)
  const first = new Date(yy, mm - 1, 1); const lead = first.getDay(); const dim = new Date(yy, mm, 0).getDate()
  const cells = Array.from({ length: lead + dim }, (_, i) => (i < lead ? null : `${month}-${String(i - lead + 1).padStart(2, '0')}`))
  const shiftMonth = n => { const d = new Date(yy, mm - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }
  const info = dayInfo(sel); const list = answers[sel] || []
  const remove = t => { if (armed !== t) { setArmed(t); buzz(6); window.setTimeout(() => setArmed(a => (a === t ? 0 : a)), 2600); return } setAnswers(cur => ({ ...cur, [sel]: (cur[sel] || []).filter(e => e.t !== t) })); setArmed(0); buzz(10) }

  // Search
  const all = useMemo(() => {
    const out = []
    Object.entries(answers).forEach(([k, l]) => l.forEach(e => out.push({ k, kind: e.kind === 'energy' || e.kind === 'mood' || e.kind === 'win' || e.kind === 'hour' || e.kind === 'avoid' || e.kind === 'learn' || e.kind === 'tomorrow' ? e.kind : 'text', q: e.q, a: e.a, t: e.t })))
    Object.entries(journal).forEach(([k, j]) => { if (j.note) out.push({ k, kind: 'note', q: 'Daily note', a: j.note, t: new Date(`${k}T12:00:00`).getTime() }); if (j.goal) out.push({ k, kind: 'goal', q: j.goalDone ? 'Daily goal (done)' : 'Daily goal', a: j.goal, t: new Date(`${k}T12:00:00`).getTime() + 1 }) })
    return out.sort((a, b) => b.t - a.t)
  }, [answers, journal])
  const term = q.trim().toLowerCase()
  const results = all.filter(r => (!kinds.length || kinds.includes(r.kind)) && (!term || `${r.q} ${r.a}`.toLowerCase().includes(term))).slice(0, 80)
  const grouped = results.reduce((m, r) => { (m[r.k] = m[r.k] || []).push(r); return m }, {})
  const mark = s => { if (!term) return s; const i = String(s).toLowerCase().indexOf(term); return i < 0 ? s : <>{String(s).slice(0, i)}<mark>{String(s).slice(i, i + term.length)}</mark>{String(s).slice(i + term.length)}</> }
  const openDay = k => { setSel(k); setMonth(k.slice(0, 7)); setTab('calendar') }
  const copyRange = async () => {
    const text = days.filter(k => (answers[k] || []).length || journal[k]).reverse().map(k => `${longDay(k)}\n${(journal[k]?.mood ? `- Mood: ${MOODS[journal[k].mood - 1]}\n` : '')}${journal[k]?.goal ? `- Goal: ${journal[k].goal}${journal[k].goalDone ? ' (done)' : ''}\n` : ''}${(answers[k] || []).map(e => `- ${e.q} ${e.a}`).join('\n')}`).join('\n\n') || 'No check-ins in this range.'
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1600) } catch { /* clipboard blocked */ }
  }
  const totalAnswers = Object.values(answers).reduce((n, l) => n + l.length, 0)

  return <div className="chh">
    <div className="chh-top">
      <div className="chh-tabs" role="tablist" aria-label="History views">{[['look', 'Look back'], ['calendar', 'Calendar'], ['trends', 'Trends'], ['questions', 'My questions']].map(([id, l]) => <button type="button" key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}</div>
      <div className="chh-facts"><span><b>{streak}</b> day streak</span><span><b>{totalAnswers}</b> answers saved</span></div>
    </div>

    {tab === 'trends' && <div className="chh-body">
      <div className="chh-bar">
        <div className="chh-seg" role="radiogroup" aria-label="What to chart">{[['energy', 'Energy'], ['mood', 'Mood'], ['answers', 'Activity']].map(([id, l]) => <button type="button" key={id} role="radio" aria-checked={metric === id} className={metric === id ? 'on' : ''} onClick={() => setMetric(id)}>{l}</button>)}</div>
        <div className="chh-seg" role="radiogroup" aria-label="How many days">{[14, 30, 90].map(n => <button type="button" key={n} role="radio" aria-checked={rng === n} className={rng === n ? 'on' : ''} onClick={() => setRng(n)}>{n} days</button>)}</div>
        <button type="button" className="quiet-button" onClick={copyRange}>{copied ? 'Copied ✓' : `Copy ${rng} days`}</button>
      </div>
      {metric === 'answers'
        ? <div className="chh-act" role="img" aria-label="Answers per day">{days.map((k, i) => <button type="button" key={k} title={`${shortDay(k)}: ${counts[i]} answer${counts[i] === 1 ? '' : 's'}`} onClick={() => openDay(k)}><i style={{ height: `${Math.max(counts[i] ? 12 : 4, (counts[i] / maxCount) * 100)}%` }} className={counts[i] ? 'on' : ''} /></button>)}</div>
        : <Trend points={points} color={metric === 'energy' ? 'var(--accent)' : '#74b585'} label={`${metric} over ${rng} days`} />}
      <p className="chh-sum">{metric === 'answers' ? `${activeDays} of ${rng} days with at least one answer.` : metricAvg ? `Average ${metric} ${metricAvg.toFixed(1)} out of 5 across ${points.filter(p => p.v).length} logged days.` : `No ${metric} logged in this range yet.`}</p>
      <div className="chh-cards">
        <div className="chh-card"><h4>Energy by time of day</h4>{partAvg.map(p => <div className="chh-row" key={p.name}><span>{p.name}</span><i><b style={{ width: `${(p.v / 5) * 100}%` }} /></i><em>{p.n ? p.v.toFixed(1) : '–'}</em></div>)}<small>{bestPart ? `You feel most energetic in the ${bestPart.name.toLowerCase()}. Put hard work there.` : 'Answer a few energy questions to see your pattern.'}</small></div>
        <div className="chh-card"><h4>Energy by weekday</h4>{dowAvg.map(p => <div className="chh-row" key={p.name}><span>{p.name}</span><i><b style={{ width: `${(p.v / 5) * 100}%` }} /></i><em>{p.n ? p.v.toFixed(1) : '–'}</em></div>)}<small>{bestDow ? `${bestDow.full}s tend to be your best.` : 'Needs a couple of weeks of data.'}</small></div>
      </div>
    </div>}

    {tab === 'calendar' && <div className="chh-body chh-cal">
      <div className="chh-month">
        <div className="chh-mh"><button type="button" className="jx-nav" aria-label="Previous month" onClick={() => shiftMonth(-1)}><Glyph name="chevdown" size={16} /></button><strong>{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong><button type="button" className="jx-nav next" aria-label="Next month" disabled={month >= today.slice(0, 7)} onClick={() => shiftMonth(1)}><Glyph name="chevdown" size={16} /></button></div>
        <div className="chh-grid" role="grid">{WD.map(w => <span key={w} className="wd">{w[0]}</span>)}{cells.map((k, i) => { if (!k) return <i key={`b${i}`} /> ; const d = dayInfo(k); const future = k > today; return <button type="button" key={k} disabled={future} data-m={d.mood ? Math.round(d.mood) : 0} className={`${k === sel ? 'sel-day' : ''} ${k === today ? 'is-today' : ''} ${d.n || d.j.mood || d.j.note || d.j.goal ? 'has' : ''}`} onClick={() => setSel(k)} aria-label={`${longDay(k)}, ${d.n} answers`}><span>{Number(k.slice(8))}</span>{d.n > 0 && <small>{d.n}</small>}</button> })}</div>
        <div className="chh-key"><span><i data-m="1" />Rough</span><span><i data-m="3" />Okay</span><span><i data-m="5" />Great</span><span className="muted">Colored by mood. Number = answers.</span></div>
      </div>
      <div className="chh-day">
        <h3>{sel === today ? 'Today' : longDay(sel)}</h3>
        <div className="chh-badges">{info.mood > 0 && <span className="chh-b" data-m={Math.round(info.mood)}><Face level={Math.round(info.mood)} size={18} /> {MOODS[Math.round(info.mood) - 1]}</span>}{info.energy > 0 && <span className="chh-b"><Glyph name="bolt" size={14} /> Energy {info.energy.toFixed(1)}</span>}{info.j.goal && <span className={`chh-b ${info.j.goalDone ? 'ok' : ''}`}><Glyph name="check" size={14} /> {info.j.goal}</span>}</div>
        {info.j.note && <p className="chh-note">{info.j.note}</p>}
        {list.length ? <ul className="cj-list">{list.map(e => <li key={e.t}><div><small>{clock(e.t)} · {e.q}</small><p>{e.a}</p></div><button type="button" className={`cj-del ${armed === e.t ? 'armed' : ''}`} onClick={() => remove(e.t)} aria-label={armed === e.t ? 'Tap again to delete this answer' : 'Delete this answer'}>{armed === e.t ? 'Delete?' : <Glyph name="trash" size={15} />}</button></li>)}</ul>
          : !info.j.note && !info.j.goal && !info.j.mood ? <div className="cj-empty"><p className="muted">{sel === today ? 'Nothing logged yet today.' : 'No check-in on this day.'}</p>{sel === today && <button type="button" className="primary-button" onClick={onAsk}>Answer a question</button>}</div> : null}
      </div>
    </div>}

    {tab === 'look' && <div className="chh-body">
      <input className="chh-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search your answers, or just browse" aria-label="Search check-ins" />
      <div className="chh-kinds" role="group" aria-label="Filter by type"><button type="button" aria-pressed={!kinds.length} className={!kinds.length ? 'on' : ''} onClick={() => setKinds([])}>Everything</button>{KINDS.filter(([id]) => id !== 'energy' && id !== 'mood' && id !== 'note' && id !== 'goal').map(([id, l]) => <button type="button" key={id} aria-pressed={kinds.includes(id)} className={kinds.includes(id) ? 'on' : ''} onClick={() => setKinds(c => (c.includes(id) ? c.filter(x => x !== id) : [...c, id]))}>{l}</button>)}</div>
      {results.length ? <div className="chh-res">{Object.entries(grouped).map(([k, rs]) => <section key={k}><button type="button" className="chh-rday" onClick={() => openDay(k)}>{k === today ? 'Today' : longDay(k)}<em>{ago(k)}</em><Glyph name="arrow" size={13} /></button>{rs.map((r, i) => <div className="chh-hit" key={`${r.t}${i}`}><span className="chh-kind">{KIND_NAME[r.kind] || 'Reflection'}</span><p>{mark(r.a)}</p><small>{r.q}</small></div>)}</section>)}</div>
        : <div className="cj-empty"><p className="muted">{all.length ? kinds.length || term ? 'Nothing matches. Try “Everything” or a different word.' : 'Nothing yet.' : 'Nothing here yet. Answer a few questions and what you learned will build up here.'}</p></div>}
    </div>}

    {tab === 'questions' && <div className="chh-body">
      <p className="muted">Your own questions join the check-in at the time of day you pick.</p>
      {customs.length ? <ul className="chh-qs">{customs.map(c => <li key={c.id}><span>{c.q}<small>{{ any: 'Any time', morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' }[c.when] || 'Any time'}</small></span><button type="button" aria-label={`Remove ${c.q}`} onClick={() => setCustoms(cur => cur.filter(x => x.id !== c.id))}><Glyph name="trash" size={15} /></button></li>)}</ul> : <div className="cj-empty"><p className="muted">You have not added any questions yet.</p></div>}
      <button type="button" className="outline-button" onClick={onAsk}><Glyph name="plus" size={14} /> Add a question</button>
    </div>}
  </div>
}
