import { useMemo, useState } from 'react'
import { ScheduledSessions } from './Schedule.jsx'
import { MathText, plain } from './math.js'
import { buzz, keyOf } from './lib.js'

// The Study page, organised in tabs instead of one long header:
//   Decks     your library (children)
//   Practice  pick a deck and how to study it (Classic, Learn, Practice test) with presets
//   Progress  due forecast, activity, mastery per deck, hardest cards, test scores
//   Plan      scheduled sessions and a suggested plan for today
// Everything is read from this browser's storage, nothing new is saved except the chosen tab.

const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const TABS = [['decks', 'Decks'], ['practice', 'Practice'], ['progress', 'Progress'], ['plan', 'Plan']]
const KINDS = [
  ['classic', 'Flashcards', 'Flip, type or choose, one card at a time with spaced repetition.'],
  ['learn', 'Learn', 'Flashcards and quiz questions mixed. Adapts to what you miss.'],
  ['test', 'Practice test', 'A graded quiz with an optional timer and a full review.'],
]
export const PRESETS = [
  ['flip', 'Flip cards', 'Classic flashcards'],
  ['mixed', 'Mixed', 'Flip, type and choose, taking turns'],
  ['quiz', 'Quiz style', 'No flipping: type and choose only'],
]


const LEARN_DEF = { size: 7, see: true, mc: true, tf: true, write: true, dir: 'term' }
const TEST_DEF = { count: 10, mc: true, tf: true, write: true, dir: 'term', minutes: 0, source: 'all' }
const DIRS = [['term', 'Term first'], ['def', 'Answer first'], ['mixed', 'Mixed']]
const L_TYPES = [['see', 'Flashcard'], ['mc', 'Multiple choice'], ['tf', 'True or false'], ['write', 'Written']]
const T_TYPES = [['mc', 'Multiple choice'], ['tf', 'True or false'], ['write', 'Written']]
const TIMES = [[0, 'No timer'], [5, '5 min'], [10, '10 min'], [20, '20 min'], [30, '30 min']]

function Opt({ label, hint, children }) { return <div className="sh-opt"><div className="sh-sub">{label}{hint && <small>{hint}</small>}</div>{children}</div> }
function Seg({ value, options, onChange, label }) {
  return <div className="sh-seg" role="radiogroup" aria-label={label}>{options.map(([v, t]) => <button type="button" role="radio" aria-checked={value === v} key={String(v)} className={value === v ? 'on' : ''} onClick={() => { onChange(v); buzz(5) }}>{t}</button>)}</div>
}
function Toggles({ value, options, onChange, label }) {
  const onCount = options.filter(([id]) => value[id]).length
  return <div className="sh-seg multi" role="group" aria-label={label}>{options.map(([id, t]) => <button type="button" key={id} aria-pressed={!!value[id]} className={value[id] ? 'on' : ''} onClick={() => { if (value[id] && onCount <= 1) return; onChange(id); buzz(5) }}>{t}</button>)}</div>
}

const today = () => keyOf(new Date())
const shiftKey = (key, n) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + n); return keyOf(d) }

function useStats(decks) {
  return useMemo(() => {
    const sched = read('ip-card-sched', {}); const log = read('ip-review-log', []); const learn = read('ip-learn', {}); const tests = read('ip-test-history', [])
    const t0 = today()
    const perDeck = decks.map(deck => {
      let m = 0, l = 0, n = 0, due = 0
      deck.cards.forEach(c => { const s = sched[`${deck.id}:${c.id}`]; if (!s) { n++; due++ } else { if (s.interval >= 7) m++; else l++; if (s.due <= t0) due++ } })
      const lp = learn[deck.id] || {}; const learned = deck.cards.filter(c => (lp[c.id]?.lvl || 0) >= 3).length
      const mine = tests.filter(x => x.d === deck.id)
      return { deck, m, l, n, due, learned, last: mine.length ? mine[mine.length - 1].pct : null, best: mine.reduce((a, x) => Math.max(a, x.pct), 0), tests: mine.length }
    })
    const days = Array.from({ length: 14 }, (_, i) => { const key = shiftKey(t0, i - 13); return { key, n: 0, miss: 0 } })
    const byKey = Object.fromEntries(days.map(d => [d.key, d]))
    log.forEach(e => { const d = byKey[keyOf(new Date(e.t))]; if (d) { d.n++; if (e.r === 'again') d.miss++ } })
    const forecast = Array.from({ length: 7 }, (_, i) => ({ key: shiftKey(t0, i), n: 0 }))
    Object.entries(sched).forEach(([k, s]) => { const deckId = k.split(':')[0]; if (!decks.some(d => d.id === deckId)) return; const f = forecast.find(x => x.key === s.due); if (f) f.n++ })
    forecast[0].n = perDeck.reduce((a, p) => a + p.due, 0)
    const since = Date.now() - 30 * 86400000; const misses = {}
    log.filter(e => e.t >= since && e.r === 'again').forEach(e => { const k = `${e.d}:${e.c}`; misses[k] = (misses[k] || 0) + 1 })
    const hard = Object.entries(misses).map(([k, n]) => { const [d, c] = k.split(':'); const deck = decks.find(x => x.id === d); const card = deck?.cards.find(x => x.id === c); return card ? { k, n, card, deck } : null }).filter(Boolean).sort((a, b) => b.n - a.n).slice(0, 6)
    const studyDays = new Set(read('ip-study-days', []))
    let streak = 0; let k = t0; if (!studyDays.has(k)) k = shiftKey(k, -1); while (studyDays.has(k) && streak < 400) { streak++; k = shiftKey(k, -1) }
    const reviewedToday = days[days.length - 1].n
    return { perDeck, days, forecast, hard, streak, reviewedToday, recent: tests.slice(-5).reverse() }
  }, [decks])
}

function MasteryBar({ m, l, n }) {
  return <span className="mastery-bar" title={`${m} mastered, ${l} learning, ${n} new`}><i className="m" style={{ flex: m }} /><i className="l" style={{ flex: l }} /><i className="n" style={{ flex: n || (m + l ? 0 : 1) }} /></span>
}

function Practice({ decks, activeDeckId, stats, onStart }) {
  const first = stats.perDeck.slice().sort((a, b) => b.due - a.due)[0]?.deck.id
  const [sel, setSel] = useState(activeDeckId && decks.some(d => d.id === activeDeckId) ? activeDeckId : first)
  const [kind, setKind] = useState(() => read('ip-hub-kind', 'classic'))
  const [preset, setPreset] = useState(() => read('ip-hub-preset', 'mixed'))
  const [q, setQ] = useState('')
  const [lo, setLo] = useState(() => ({ ...LEARN_DEF, ...read('ip-learn-opts', {}) }))
  const [to, setTo] = useState(() => ({ ...TEST_DEF, ...read('ip-test-opts', {}) }))
  const patchL = p => setLo(c => { const n = { ...c, ...p }; save('ip-learn-opts', n); return n })
  const patchT = p => setTo(c => { const n = { ...c, ...p }; save('ip-test-opts', n); return n })
  const row = stats.perDeck.find(p => p.deck.id === sel) || stats.perDeck[0]
  const list = stats.perDeck.filter(p => !q.trim() || `${p.deck.name} ${p.deck.subject || ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const save = (k, v) => { try { window.localStorage.setItem(k, JSON.stringify(v)) } catch { /* optional */ } }
  if (!decks.length) return <div className="t-empty"><strong>No decks yet.</strong><span>Create a deck in the Decks tab, then come back here to practise.</span></div>
  return (
    <div className="sh-practice">
      <div className="sh-col sh-decks">
        <div className="sh-col-head"><h2>1 · Pick a deck</h2><input type="search" className="t-search" placeholder="Search decks" aria-label="Search decks" value={q} onChange={e => setQ(e.target.value)} /></div>
        <div className="sh-decklist" role="listbox" aria-label="Decks">
          {list.map(p => (
            <button type="button" role="option" aria-selected={sel === p.deck.id} key={p.deck.id} className={`sh-deck ${sel === p.deck.id ? 'on' : ''}`} onClick={() => { setSel(p.deck.id); buzz(5) }}>
              <span className="sh-deck-main"><strong>{p.deck.name}</strong><small>{p.deck.subject || 'No subject'} · {p.deck.cards.length} {p.deck.cards.length === 1 ? 'card' : 'cards'}</small></span>
              <span className="sh-deck-side">{p.due > 0 ? <em>{p.due} due</em> : <small>caught up</small>}<MasteryBar m={p.m} l={p.l} n={p.n} /></span>
            </button>
          ))}
          {!list.length && <p className="muted">No deck matches.</p>}
        </div>
      </div>
      <div className="sh-col sh-how">
        <div className="sh-col-head"><h2>2 · How do you want to study?</h2></div>
        <div className="sh-kinds" role="radiogroup" aria-label="Study type">
          {KINDS.map(([id, title, text]) => <button type="button" role="radio" aria-checked={kind === id} key={id} className={`sh-kind k-${id} ${kind === id ? 'on' : ''}`} onClick={() => { setKind(id); save('ip-hub-kind', id); buzz(5) }}><strong>{title}</strong><span>{text}</span></button>)}
        </div>
        <div className="sh-options" key={kind}>
          {kind === 'classic' && <Opt label="Style"><div className="sh-presets" role="radiogroup" aria-label="Flashcard style">
            {PRESETS.map(([id, title, text]) => <button type="button" role="radio" aria-checked={preset === id} key={id} className={preset === id ? 'on' : ''} onClick={() => { setPreset(id); save('ip-hub-preset', id); buzz(5) }}><strong>{title}</strong><small>{text}</small></button>)}
          </div></Opt>}
          {kind === 'learn' && <>
            <Opt label="Cards per round"><Seg label="Cards per round" value={lo.size} options={[5, 7, 10, 15, 20].map(n => [n, String(n)])} onChange={v => patchL({ size: v })} /></Opt>
            <Opt label="Question types" hint="A card climbs through the ones you keep on"><Toggles label="Question types" value={lo} options={L_TYPES} onChange={id => patchL({ [id]: !lo[id] })} /></Opt>
            <Opt label="Show first"><Seg label="Show first" value={lo.dir} options={DIRS} onChange={v => patchL({ dir: v })} /></Opt>
          </>}
          {kind === 'test' && <>
            <Opt label="Cards"><Seg label="Cards" value={to.source} options={[['all', 'All cards'], ['flagged', 'Flagged only']]} onChange={v => patchT({ source: v })} /></Opt>
            <Opt label="Questions"><Seg label="Number of questions" value={to.count && to.count < (row?.deck.cards.length || 0) ? to.count : 0} options={[...[5, 10, 20, 30].filter(n => n < (row?.deck.cards.length || 0)).map(n => [n, String(n)]), [0, 'All']]} onChange={v => patchT({ count: v })} /></Opt>
            <Opt label="Question types"><Toggles label="Question types" value={to} options={T_TYPES} onChange={id => patchT({ [id]: !to[id] })} /></Opt>
            <Opt label="Show first"><Seg label="Show first" value={to.dir} options={DIRS} onChange={v => patchT({ dir: v })} /></Opt>
            <Opt label="Timer"><Seg label="Timer" value={to.minutes} options={TIMES} onChange={v => patchT({ minutes: v })} /></Opt>
          </>}
        </div>
        <div className="sh-go">
          <div className="sh-go-info"><strong>{row?.deck.name}</strong><span className="muted">{row ? `${row.due} due · ${row.m} mastered · ${row.l} learning · ${row.n} new` : ''}</span></div>
          <button type="button" className="primary-button" disabled={!row?.deck.cards.length} onClick={() => { if (kind !== 'classic') { try { window.sessionStorage.setItem('ip-hub-go', row.deck.id) } catch { /* optional */ } } onStart(row.deck.id, kind, kind === 'classic' ? preset : '') }}>{kind === 'classic' ? 'Start flashcards' : kind === 'learn' ? 'Start Learn' : 'Start test'}</button>
        </div>
      </div>
    </div>
  )
}

function Progress({ stats, onOpenDeck }) {
  const maxDay = Math.max(1, ...stats.days.map(d => d.n)); const maxF = Math.max(1, ...stats.forecast.map(d => d.n))
  const wd = key => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })
  const totals = stats.perDeck.reduce((a, p) => ({ m: a.m + p.m, all: a.all + p.deck.cards.length, due: a.due + p.due }), { m: 0, all: 0, due: 0 })
  return (
    <div className="sh-progress">
      <div className="sh-stats">
        <div><b>{stats.reviewedToday}</b><small>reviewed today</small></div>
        <div><b>{totals.due}</b><small>due now</small></div>
        <div><b>{stats.streak}</b><small>day streak</small></div>
        <div><b>{totals.all ? Math.round((totals.m / totals.all) * 100) : 0}%</b><small>mastered overall</small></div>
      </div>
      <div className="sh-cols">
        <section className="panel sh-card"><h3>Last 14 days</h3>
          <div className="sh-bars" role="img" aria-label="Cards reviewed per day, last 14 days">{stats.days.map(d => <span key={d.key} title={`${wd(d.key)} ${d.key}: ${d.n} reviewed, ${d.miss} missed`}><i style={{ height: `${Math.max(4, (d.n / maxDay) * 100)}%` }} className={d.n ? '' : 'empty'} /><small>{wd(d.key).slice(0, 1)}</small></span>)}</div>
        </section>
        <section className="panel sh-card"><h3>Coming up</h3>
          <div className="sh-bars fc" role="img" aria-label="Cards due over the next 7 days">{stats.forecast.map((d, i) => <span key={d.key} title={`${i === 0 ? 'Today' : wd(d.key)}: ${d.n} due`}><i style={{ height: `${Math.max(4, (d.n / maxF) * 100)}%` }} className={d.n ? '' : 'empty'} /><small>{i === 0 ? 'Now' : wd(d.key).slice(0, 1)}</small></span>)}</div>
          <p className="muted sh-note">Cards you have never studied count as due now.</p>
        </section>
      </div>
      <section className="panel sh-card"><h3>Decks</h3>
        <div className="sh-rows">
          {stats.perDeck.map(p => (
            <button type="button" key={p.deck.id} className="sh-prow" onClick={() => onOpenDeck(p.deck.id)}>
              <span className="sh-prow-name"><strong>{p.deck.name}</strong><small>{p.deck.cards.length} cards{p.due ? ` · ${p.due} due` : ''}</small></span>
              <MasteryBar m={p.m} l={p.l} n={p.n} />
              <span className="sh-prow-meta"><small>Learn</small><b>{p.deck.cards.length ? Math.round((p.learned / p.deck.cards.length) * 100) : 0}%</b></span>
              <span className="sh-prow-meta"><small>Test</small><b>{p.last === null ? '–' : `${p.last}%`}</b></span>
            </button>
          ))}
          {!stats.perDeck.length && <p className="muted">No decks yet.</p>}
        </div>
      </section>
      <div className="sh-cols">
        <section className="panel sh-card"><h3>Hardest cards <small className="muted">last 30 days</small></h3>
          {stats.hard.length ? stats.hard.map(h => <button type="button" key={h.k} className="sh-hard" onClick={() => onOpenDeck(h.deck.id)}><span><strong><MathText text={h.card.term} /></strong><small>{h.deck.name}</small></span><em>{h.n}× missed</em></button>) : <p className="muted">Nothing missed lately. Nice.</p>}
        </section>
        <section className="panel sh-card"><h3>Recent tests</h3>
          {stats.recent.length ? stats.recent.map(t => { const deck = stats.perDeck.find(p => p.deck.id === t.d)?.deck; return <div key={t.t} className="sh-test"><span><strong>{deck ? plain(deck.name) : 'Deleted deck'}</strong><small>{new Date(t.t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {t.right}/{t.total}</small></span><b className={t.pct >= 80 ? 'good' : t.pct < 50 ? 'low' : ''}>{t.pct}%</b></div> }) : <p className="muted">Take a practice test and your scores will show here.</p>}
        </section>
      </div>
    </div>
  )
}

function Plan({ stats, calendarEvents, decks, onStart, onDelete, onSchedule }) {
  const todo = stats.perDeck.filter(p => p.due > 0).sort((a, b) => b.due - a.due)
  const minutes = p => Math.max(5, Math.round(p.due * 0.5 / 5) * 5)
  return (
    <div className="sh-plan">
      <section className="panel sh-card">
        <div className="sh-card-head"><h3>Suggested for today</h3></div>
        {todo.length ? todo.map(p => (
          <div key={p.deck.id} className="sh-sug"><span><strong>{p.deck.name}</strong><small>{p.due} cards · about {minutes(p)} min</small></span><button type="button" className="outline-button" onClick={() => onSchedule(p.deck.id)}>Schedule</button><button type="button" className="primary-button" onClick={() => onStart(p.deck.id, 'classic', 'mixed')}>Study now</button></div>
        )) : <p className="muted">{decks.length ? 'Everything is up to date. Come back tomorrow, or practise anyway from the Practice tab.' : 'Create a deck to get a daily plan.'}</p>}
      </section>
      <section className="sh-sched">
        <div className="sh-card-head"><h3>Scheduled sessions</h3><button type="button" className="outline-button" onClick={() => onSchedule(decks[0]?.id)} disabled={!decks.length}>Schedule study</button></div>
        <ScheduledSessions events={calendarEvents} decks={decks} onStart={id => onStart(id, 'classic', 'mixed')} onDelete={onDelete} onSchedule={() => onSchedule(decks[0]?.id)} limit={8} title="Coming up" />
      </section>
    </div>
  )
}

export default function StudyHub({ decks, activeDeckId, setActiveDeckId, calendarEvents, onDeleteEvent, onSchedule, onStart, children }) {
  const [tab, setTab] = useState(() => { const t = read('ip-study-tab', 'decks'); return TABS.some(x => x[0] === t) ? t : 'decks' })
  const stats = useStats(decks)
  const pick = t => { setTab(t); buzz(5); try { window.localStorage.setItem('ip-study-tab', JSON.stringify(t)) } catch { /* optional */ } }
  const dueTotal = stats.perDeck.reduce((a, p) => a + p.due, 0)
  const best = stats.perDeck.slice().sort((a, b) => b.due - a.due)[0]
  return (
    <div className="sh">
      <div className="sh-bar">
        <div className="sh-title"><h1>Study</h1><span className="muted">{decks.length ? `${dueTotal} cards due · ${stats.streak} day streak` : 'No decks yet'}</span></div>
        <div className="sh-tabs" role="tablist" aria-label="Study sections" style={{ '--n': TABS.length, '--i': Math.max(0, TABS.findIndex(x => x[0] === tab)) }}><span className="sh-ind" aria-hidden="true" />{TABS.map(([id, label]) => <button type="button" role="tab" aria-selected={tab === id} key={id} className={tab === id ? 'on' : ''} onClick={() => pick(id)}>{label}</button>)}</div>
        <button type="button" className="primary-button sh-start" disabled={!best} onClick={() => onStart(best.deck.id, 'classic', 'mixed')} title={best ? `Study ${best.deck.name}` : undefined}>Study now</button>
      </div>
      <div className="sh-body" key={tab} role="tabpanel">
        {tab === 'decks' && children}
        {tab === 'practice' && <Practice decks={decks} activeDeckId={activeDeckId} stats={stats} onStart={onStart} />}
        {tab === 'progress' && <Progress stats={stats} onOpenDeck={id => { setActiveDeckId(id); pick('decks') }} />}
        {tab === 'plan' && <Plan stats={stats} calendarEvents={calendarEvents} decks={decks} onStart={onStart} onDelete={onDeleteEvent} onSchedule={onSchedule} />}
      </div>
    </div>
  )
}
