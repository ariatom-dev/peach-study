import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, fmt12, minToTime, nextRepeat, normMeta, parseQuick, todayKey } from './lib.js'
import { playSound } from './sounds.js'
import { LunarIcon } from './LunarBits.jsx'
import { PARTS, TAG_PALETTE } from './TasksPage.jsx'
import './LunarTasks.css'

// Tasks for the Lunar look. Everything the classic page does, in the hand-drawn style:
// a shelf of smart lists, lists and tags; quick add with options; cards or a board grouped by date, priority or list;
// and a sticky-note detail panel with notes, subtasks, repeat, tags and calendar scheduling.
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 }
const MARK = { urgent: '!!', high: '!', low: 'low' }
const PRIORITIES = [['urgent', 'urgent'], ['high', 'high'], ['normal', 'normal'], ['low', 'low']]
const DATE_GROUPS = [['overdue', 'overdue'], ['today', 'today'], ['tomorrow', 'tomorrow'], ['upcoming', 'upcoming'], ['none', 'someday']]
const SMART = [['all', 'all tasks'], ['today', 'today'], ['upcoming', 'upcoming'], ['nodate', 'no date'], ['done', 'done']]
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const read = (k, d) => { try { const v = JSON.parse(window.localStorage.getItem(k)); return v ?? d } catch { return d } }
const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h }

function Detail({ row, lists, allTags, tagColor, setTagColor, events, setEvents, patch, onClose, onDelete, onRename, onOpenCalendar, today }) {
  const m = row.m
  const [title, setTitle] = useState(row.text)
  const [tag, setTag] = useState('')
  const [colorFor, setColorFor] = useState(null)
  const [sub, setSub] = useState('')
  const [armed, setArmed] = useState(false)
  const [when, setWhen] = useState({ date: m.due || today, time: '15:00', dur: 60 })
  const linked = events.find(e => String(e.taskId) === row.id || (m.eventId && String(e.id) === m.eventId))
  const addSub = () => { const t = sub.trim(); if (t) { patch({ subtasks: [...m.subtasks, { id: uid(), text: t, done: false }] }); setSub('') } }
  const addTag = () => { const t = tag.trim().replace(/^#/, '').replace(/\s+/g, '-'); if (t && !m.tags.includes(t)) patch({ tags: [...m.tags, t] }); setTag('') }
  const schedule = () => {
    if (!when.date || !when.time) return
    const id = uid()
    setEvents(cur => [...cur, { id, title: row.text, date: when.date, time: when.time, duration: Number(when.dur), kind: 'study', taskId: row.id }])
    patch({ eventId: id, due: m.due || when.date })
  }
  const dayName = d => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  return (
    <aside className="ld lc-hand" aria-label="Task details">
      <div className="ld-scroll">
      <div className="ld-top"><span>task</span><button type="button" onClick={onClose} aria-label="Close details"><LunarIcon name="close" size={22} /></button></div>
      <input className="ld-title" value={title} onChange={e => setTitle(e.target.value)} onBlur={() => { const t = title.trim(); if (t && t !== row.text) onRename(t); else setTitle(row.text) }} aria-label="Task title" maxLength={200} />

      <label>notes</label>
      <textarea rows={3} value={m.notes} onChange={e => patch({ notes: e.target.value })} placeholder="details, links, a plan…" />

      <label>due</label>
      <div className="ld-row">
        <input type="date" value={m.due} onChange={e => patch({ due: e.target.value })} aria-label="Due date" />
        {[['today', today], ['tomorrow', addDays(today, 1)], ['next week', addDays(today, 7)], ['clear', '']].map(([l, d]) => <button type="button" key={l} className={m.due === d && l !== 'clear' ? 'on' : ''} onClick={() => patch({ due: d })}>{l}</button>)}
      </div>

      <label>priority</label>
      <div className="ld-row">{PRIORITIES.map(([id, l]) => <button type="button" key={id} className={m.priority === id ? 'on' : ''} onClick={() => patch({ priority: id })}>{l}</button>)}</div>

      <label>part of day</label>
      <div className="ld-row">{[['', 'none'], ...PARTS.map(p => [p[0], p[1].toLowerCase()])].map(([id, l]) => <button type="button" key={id || 'none'} className={m.part === id ? 'on' : ''} onClick={() => patch({ part: id })}>{l}</button>)}</div>

      <div className="ld-two">
        <div><label>list</label><select value={m.list} onChange={e => patch({ list: e.target.value })}>{lists.map(n => <option key={n}>{n}</option>)}</select></div>
        <div><label>repeat</label><select value={m.repeat} onChange={e => patch({ repeat: e.target.value })}><option value="none">never</option><option value="daily">daily</option><option value="weekdays">weekdays</option><option value="weekly">weekly</option><option value="monthly">monthly</option></select></div>
      </div>

      <label>tags</label>
      <div className="ld-row tags">
        {[...new Set([...allTags, ...m.tags])].map(t => { const on = m.tags.includes(t); return (
          <span className="ld-tag" key={t}>
            <button type="button" className={on ? 'on' : ''} style={{ '--tc': tagColor(t) }} aria-pressed={on} title={on ? 'Remove from this task' : 'Add to this task'} onClick={() => patch({ tags: on ? m.tags.filter(x => x !== t) : [...m.tags, t] })}>#{t}</button>
            <button type="button" className="dot" style={{ background: tagColor(t) }} aria-label={`Colour for ${t}`} onClick={() => setColorFor(colorFor === t ? null : t)} />
          </span>
        ) })}
        <input value={tag} onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} placeholder="+ new tag" aria-label="New tag" />
      </div>
      {colorFor && <div className="ld-row palette" role="group" aria-label={`Colour for ${colorFor}`}>{TAG_PALETTE.map(c => <button type="button" key={c} style={{ background: c }} className={tagColor(colorFor) === c ? 'on' : ''} aria-label={c} onClick={() => { setTagColor(colorFor, c); setColorFor(null) }} />)}</div>}

      <label>subtasks {m.subtasks.length > 0 && <small>{m.subtasks.filter(s => s.done).length}/{m.subtasks.length}</small>}</label>
      <ul className="ld-subs">
        {m.subtasks.map(s => (
          <li key={s.id} className={s.done ? 'done' : ''}>
            <button type="button" className={`lt-check lc-hand sm small ${s.done ? 'on' : ''}`} aria-pressed={s.done} aria-label={s.done ? 'Mark subtask not done' : 'Mark subtask done'} onClick={() => patch({ subtasks: m.subtasks.map(x => x.id === s.id ? { ...x, done: !x.done } : x) })}>{s.done && <LunarIcon name="check" size={14} />}</button>
            <span>{s.text}</span>
            <button type="button" className="x" aria-label="Remove subtask" onClick={() => patch({ subtasks: m.subtasks.filter(x => x.id !== s.id) })}><LunarIcon name="close" size={16} /></button>
          </li>
        ))}
      </ul>
      <input value={sub} onChange={e => setSub(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSub() } }} placeholder="add a subtask, press enter" aria-label="Add subtask" />

      <label>calendar</label>
      {linked ? (
        <div className="ld-linked"><strong>{linked.title}</strong><span>{dayName(linked.date)}, {linked.time ? `${fmt12(linked.time)} to ${fmt12(minToTime(Number(linked.time.slice(0, 2)) * 60 + Number(linked.time.slice(3, 5)) + (linked.duration || 60)))}` : 'all day'}</span><button type="button" onClick={() => onOpenCalendar(linked.date)}>open in calendar</button></div>
      ) : (
        <div className="ld-row">
          <input type="date" value={when.date} onChange={e => setWhen({ ...when, date: e.target.value })} aria-label="Event date" />
          <input type="time" value={when.time} onChange={e => setWhen({ ...when, time: e.target.value })} aria-label="Start time" />
          <select value={when.dur} onChange={e => setWhen({ ...when, dur: e.target.value })} aria-label="Length">{[[30, '30 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <button type="button" onClick={schedule}>add to calendar</button>
        </div>
      )}

      <button type="button" className={`ld-delete ${armed ? 'armed' : ''}`} onClick={() => armed ? onDelete() : setArmed(true)} onBlur={() => setArmed(false)}>{armed ? 'click again to delete' : 'delete task'}</button>
      </div>
    </aside>
  )
}

export default function LunarTasks({ tasks, meta, setMeta, onCreate, onToggle, onDelete, onOpenTrash, trashCount, onRename, events, setEvents, onOpenCalendar, openId, loading, error }) {
  const today = todayKey()
  const [view, setView] = useState(() => read('ip-lunar-tasks-view', 'cards'))
  const [group, setGroup] = useState(() => read('ip-lunar-tasks-group', 'date'))
  const [sel, setSel] = useState(() => read('ip-lunar-tasks-sel', 'smart:all'))
  const [q, setQ] = useState('')
  const [quick, setQuick] = useState('')
  const [draft, setDraft] = useState({})
  const [opts, setOpts] = useState(false)
  const [selected, setSelected] = useState(openId ? String(openId) : null)
  const [editing, setEditing] = useState(null)
  const [draftText, setDraftText] = useState('')
  const [dragId, setDragId] = useState(null)
  const [overCol, setOverCol] = useState(null)
  const [clearArmed, setClearArmed] = useState(false)
  const [extraLists, setExtraLists] = useState(() => read('ip-task-lists', []))
  const [newList, setNewList] = useState('')
  const [tagColors, setTagColors] = useState(() => read('ip-tag-colors', {}))
  const inputRef = useRef(null)

  useEffect(() => { try { const w = window.localStorage; w.setItem('ip-lunar-tasks-view', JSON.stringify(view)); w.setItem('ip-lunar-tasks-group', JSON.stringify(group)); w.setItem('ip-lunar-tasks-sel', JSON.stringify(sel)) } catch { /* optional */ } }, [view, group, sel])
  useEffect(() => { try { window.localStorage.setItem('ip-tag-colors', JSON.stringify(tagColors)) } catch { /* optional */ } }, [tagColors])
  useEffect(() => { try { window.localStorage.setItem('ip-task-lists', JSON.stringify(extraLists)) } catch { /* optional */ } }, [extraLists])
  useEffect(() => { if (openId) setSelected(String(openId)) }, [openId])
  useEffect(() => { const k = e => { if (e.key === 'Escape') setSelected(null) }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [])

  const rows = useMemo(() => tasks.map(t => ({ ...t, id: String(t.id), m: normMeta(meta[String(t.id)]) })), [tasks, meta])
  const lists = useMemo(() => [...new Set(['Inbox', ...extraLists, ...rows.map(r => r.m.list)])], [extraLists, rows])
  const allTags = useMemo(() => [...new Set(rows.flatMap(r => r.m.tags))].sort(), [rows])
  const tagColor = t => tagColors[t] || `hsl(${hue(t)} 55% 72%)`
  const [kind, ...rest] = sel.split(':'); const name = rest.join(':')

  const test = (r, k, n) => k === 'smart' ? (n === 'all' || (n === 'done' ? r.completed : n === 'today' ? !!r.m.due && r.m.due <= today : n === 'upcoming' ? r.m.due > today : n === 'nodate' ? !r.m.due : false)) : k === 'part' ? r.m.part === n : k === 'list' ? r.m.list === n : k === 'tag' ? r.m.tags.includes(n) : true
  const count = (k, n) => rows.filter(r => !r.completed && test(r, k, n)).length
  const pool = rows.filter(r => test(r, kind, name) && (!q.trim() || `${r.text} ${r.m.notes} ${r.m.tags.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase())))
  const showDoneHere = kind === 'smart' && name === 'done'
  const openRows = showDoneHere ? pool : pool.filter(r => !r.completed)
  const doneRows = showDoneHere ? [] : pool.filter(r => r.completed)
  const sorted = list => [...list].sort((a, b) => (a.m.due || '9999').localeCompare(b.m.due || '9999') || RANK[a.m.priority] - RANK[b.m.priority])
  const groupOf = r => group === 'priority' ? r.m.priority : group === 'list' ? r.m.list : !r.m.due ? 'none' : r.m.due < today ? 'overdue' : r.m.due === today ? 'today' : r.m.due === addDays(today, 1) ? 'tomorrow' : 'upcoming'
  const defs = group === 'priority' ? PRIORITIES : group === 'list' ? lists.map(n => [n, n]) : DATE_GROUPS
  const cols = defs.map(([id, label]) => [id, label, sorted(openRows.filter(r => groupOf(r) === id))])
  const cards = view === 'board' ? cols : cols.filter(c => c[2].length)
  const openAll = rows.filter(r => !r.completed)
  const dueToday = openAll.filter(r => r.m.due && r.m.due <= today).length
  const dueText = d => d === today ? 'today' : d === addDays(today, 1) ? 'tomorrow' : new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  const patchRow = (id, p) => setMeta(cur => ({ ...cur, [id]: { ...normMeta(cur[id]), ...p } }))
  const parsed = parseQuick(quick)
  const eff = {
    due: draft.due ?? (parsed.due || (kind === 'smart' && name === 'today' ? today : '')),
    priority: draft.priority ?? parsed.priority,
    list: draft.list ?? (parsed.list || (kind === 'list' ? name : 'Inbox')),
    part: draft.part ?? (kind === 'part' ? name : ''),
    tags: [...new Set([...parsed.tags, ...(kind === 'tag' ? [name] : [])])],
  }
  const submit = async e => {
    e.preventDefault()
    if (!parsed.title) return
    const m = { tags: eff.tags, priority: eff.priority, due: eff.due, list: eff.list, part: eff.part }
    const at = parsed.time; const evId = at ? uid() : ''
    if (at) { m.due = m.due || today; m.eventId = evId }
    setQuick(''); setDraft({}); playSound('add')
    const newId = await onCreate(parsed.title, m)
    if (at && newId) setEvents(cur => [...cur, { id: evId, title: parsed.title, date: m.due, time: at, duration: 60, kind: 'study', taskId: String(newId) }])
    inputRef.current?.focus()
  }
  const toggle = async r => {
    await onToggle(tasks.find(t => String(t.id) === r.id))
    if (!r.completed && r.m.repeat !== 'none' && r.m.due) onCreate(r.text, { ...r.m, due: nextRepeat(r.m.due, r.m.repeat), subtasks: r.m.subtasks.map(s => ({ ...s, done: false })), eventId: '' })
  }
  const saveName = r => { const t = draftText.trim(); setEditing(null); if (t && t !== r.text) onRename(r.id, t) }
  const clearDone = () => { if (!clearArmed) { setClearArmed(true); window.setTimeout(() => setClearArmed(false), 3500); return } rows.filter(r => r.completed).forEach(r => onDelete(tasks.find(t => String(t.id) === r.id)?.id)); setClearArmed(false) }
  const addList = () => { const n = newList.trim(); if (n && !lists.includes(n)) setExtraLists(cur => [...cur, n]); if (n) setSel(`list:${n}`); setNewList('') }
  const drop = col => {
    const id = dragId; setDragId(null); setOverCol(null)
    if (!id) return
    if (group === 'priority') patchRow(id, { priority: col })
    else if (group === 'list') patchRow(id, { list: col })
    else if (col === 'today') patchRow(id, { due: today })
    else if (col === 'tomorrow') patchRow(id, { due: addDays(today, 1) })
    else if (col === 'upcoming') patchRow(id, { due: addDays(today, 7) })
    else if (col === 'none') patchRow(id, { due: '' })
  }

  const row = r => {
    const subDone = r.m.subtasks.filter(s => s.done).length
    return (
      <li key={r.id} className={`lt-row ${r.completed ? 'done' : ''} ${selected === r.id ? 'sel' : ''} ${dragId === r.id ? 'drag' : ''}`} draggable={view === 'board'} onDragStart={() => setDragId(r.id)} onDragEnd={() => { setDragId(null); setOverCol(null) }}>
        <button type="button" className={`lt-check lc-hand sm ${r.completed ? 'on' : ''}`} onClick={() => toggle(r)} aria-label={r.completed ? 'Mark as not done' : 'Mark as done'} aria-pressed={r.completed}>{r.completed && <LunarIcon name="check" size={18} />}</button>
        {editing === r.id
          ? <input className="lt-edit" autoFocus value={draftText} onChange={e => setDraftText(e.target.value)} onBlur={() => saveName(r)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setEditing(null) }} />
          : <button type="button" className="lt-text" onClick={() => setSelected(selected === r.id ? null : r.id)} onDoubleClick={() => { setEditing(r.id); setDraftText(r.text) }} title="Click for details, double-click to rename">{r.text}</button>}
        <span className="lt-meta">
          {r.m.subtasks.length > 0 && <small className="lt-sub">{subDone}/{r.m.subtasks.length}</small>}
          {r.m.repeat !== 'none' && <small className="lt-sub">repeats</small>}
          {MARK[r.m.priority] && !r.completed && <b className={`lt-mark ${r.m.priority}`}>{MARK[r.m.priority]}</b>}
          {r.m.tags.slice(0, 2).map(t => <em key={t} className="lt-tag" style={{ '--tc': tagColor(t) }}>#{t}</em>)}
          {r.m.due && <small className={`lt-due ${r.m.due < today && !r.completed ? 'late' : ''}`}>{dueText(r.m.due)}</small>}
        </span>
      </li>
    )
  }

  const chips = [eff.due && dueText(eff.due), parsed.time, eff.priority !== 'normal' && eff.priority, eff.part, ...eff.tags.map(t => `#${t}`), eff.list !== 'Inbox' && `@${eff.list}`].filter(Boolean)
  const selectedRow = rows.find(r => r.id === selected)
  const heading = kind === 'smart' ? (SMART.find(s => s[0] === name) || [])[1] : name

  return (
    <section className={`lt ${selectedRow ? 'has-detail' : ''}`} aria-label="Tasks">
      <header className="lt-head">
        <h1 className="lt-title">tasks</h1>
        <p className="lt-status">{openAll.length ? `${openAll.length} open${dueToday ? `, ${dueToday} due today` : ''}` : 'nothing open. enjoy it.'}</p>
        <svg className="lt-squig hd" viewBox="0 0 200 14" aria-hidden="true"><path d="M3 8 C24 2 44 12 68 6 C92 1 112 11 136 6 C158 2 178 10 197 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        <button type="button" className="lt-btn lc-hand sm lt-bin" onClick={onOpenTrash}>bin{trashCount > 0 ? ` (${trashCount})` : ''}</button>
      </header>

      <div className="lt-layout">
        <nav className="lt-shelf" aria-label="Task lists">
          <div className="lt-shelf-group">
            {SMART.map(([id, label]) => <button type="button" key={id} className={`lt-chip ${sel === `smart:${id}` ? 'on' : ''}`} onClick={() => setSel(`smart:${id}`)}>{label}<small>{id === 'done' ? rows.filter(r => r.completed).length : count('smart', id)}</small></button>)}
          </div>
          <strong className="lt-shelf-title">day parts</strong>
          <div className="lt-shelf-group">
            {PARTS.map(([id, label]) => <button type="button" key={id} className={`lt-chip ${sel === `part:${id}` ? 'on' : ''}`} onClick={() => setSel(`part:${id}`)}>{label.toLowerCase()}<small>{count('part', id)}</small></button>)}
          </div>
          <strong className="lt-shelf-title">lists</strong>
          <div className="lt-shelf-group">
            {lists.map(n => <button type="button" key={n} className={`lt-chip ${sel === `list:${n}` ? 'on' : ''}`} onClick={() => setSel(`list:${n}`)}>{n.toLowerCase()}<small>{count('list', n)}</small></button>)}
            <input className="lt-newlist" value={newList} onChange={e => setNewList(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addList() }} onBlur={addList} placeholder="+ new list" aria-label="New list" maxLength={40} />
          </div>
          {allTags.length > 0 && <>
            <strong className="lt-shelf-title">tags</strong>
            <div className="lt-shelf-group">{allTags.map(t => <button type="button" key={t} className={`lt-chip ${sel === `tag:${t}` ? 'on' : ''}`} onClick={() => setSel(`tag:${t}`)}><i style={{ background: tagColor(t) }} />{t}<small>{count('tag', t)}</small></button>)}</div>
          </>}
        </nav>

        <div className="lt-main">
          <form className="lt-add lc-hand" onSubmit={submit}>
            <input ref={inputRef} value={quick} onChange={e => setQuick(e.target.value)} placeholder="add a task… try “read ch 4 tomorrow !high #bio”" aria-label="New task" autoComplete="off" />
            <button type="button" className={`lt-opt ${opts ? 'on' : ''}`} onClick={() => setOpts(v => !v)} aria-expanded={opts}>options</button>
            <button type="submit" className="lt-go lc-hand sm" disabled={!parsed.title} aria-label="Add task"><LunarIcon name="plus" size={22} /></button>
            {opts && (
              <div className="lt-opts">
                <div>{[['today', today], ['tomorrow', addDays(today, 1)], ['next week', addDays(today, 7)], ['no date', '']].map(([l, d]) => <button type="button" key={l} className={eff.due === d ? 'on' : ''} onClick={() => setDraft(x => ({ ...x, due: d }))}>{l}</button>)}</div>
                <div>{PRIORITIES.map(([id, l]) => <button type="button" key={id} className={eff.priority === id ? 'on' : ''} onClick={() => setDraft(x => ({ ...x, priority: id }))}>{l}</button>)}</div>
                <div>{[['', 'any time'], ...PARTS.map(p => [p[0], p[1].toLowerCase()])].map(([id, l]) => <button type="button" key={id || 'any'} className={eff.part === id ? 'on' : ''} onClick={() => setDraft(x => ({ ...x, part: id }))}>{l}</button>)}</div>
                <div><select value={eff.list} onChange={e => setDraft(x => ({ ...x, list: e.target.value }))} aria-label="List">{lists.map(n => <option key={n}>{n}</option>)}</select></div>
              </div>
            )}
            {quick && chips.length > 0 && <div className="lt-chips">{chips.map(c => <span key={c}>{c}</span>)}</div>}
          </form>

          <div className="lt-bar">
            <strong className="lt-now">{heading}</strong>
            <input className="lt-search" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="search" aria-label="Search tasks" />
            <span className="lt-seg" role="group" aria-label="Group by">{[['date', 'by day'], ['priority', 'by priority'], ['list', 'by list']].map(([id, l]) => <button type="button" key={id} className={group === id ? 'on' : ''} onClick={() => setGroup(id)}>{l}</button>)}</span>
            <span className="lt-seg" role="group" aria-label="View">{[['cards', 'cards'], ['board', 'board']].map(([id, l]) => <button type="button" key={id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{l}</button>)}</span>
            {rows.some(r => r.completed) && <button type="button" className={`lt-clear ${clearArmed ? 'armed' : ''}`} onClick={clearDone}>{clearArmed ? 'click again to clear' : 'clear done'}</button>}
          </div>

          {loading && <p className="lt-note">loading your tasks…</p>}
          {error && <p className="lt-note">{String(error)}</p>}

          <div className={`lt-grid ${view}`}>
            {cards.map(([id, label, list], i) => (
              <div key={id} className={`lt-card lc-hand ${id} ${overCol === id ? 'over' : ''}`} style={{ animationDelay: `${i * 50}ms` }} onDragOver={e => { if (view === 'board') { e.preventDefault(); setOverCol(id) } }} onDragLeave={() => setOverCol(null)} onDrop={() => view === 'board' && drop(id)}>
                <strong className="lt-card-title">{label}<small>{list.length}</small></strong>
                {list.length ? <ul className="lt-list">{list.map(row)}</ul> : <p className="lt-empty">drop a task here</p>}
              </div>
            ))}
            {!cards.length && !loading && <div className="lt-card lc-hand empty"><strong className="lt-card-title">{q ? 'nothing found' : 'all clear'}</strong><p className="lt-note">{q ? 'Try a different word.' : 'Add a task above. Dates like “tomorrow” or “on friday” are picked up for you.'}</p></div>}
          </div>

          {doneRows.length > 0 && (
            <div className="lt-card lc-hand donecard"><strong className="lt-card-title">done<small>{doneRows.length}</small></strong><ul className="lt-list">{doneRows.slice(0, 30).map(row)}</ul></div>
          )}
        </div>
      </div>

      {selectedRow && <Detail key={selectedRow.id} row={selectedRow} lists={lists} allTags={allTags} tagColor={tagColor} setTagColor={(t, c) => setTagColors(cur => ({ ...cur, [t]: c }))} events={events} setEvents={setEvents} patch={p => patchRow(selectedRow.id, p)} onClose={() => setSelected(null)} onDelete={() => { onDelete(tasks.find(t => String(t.id) === selectedRow.id)?.id); setSelected(null) }} onRename={t => onRename(selectedRow.id, t)} onOpenCalendar={onOpenCalendar} today={today} />}
    </section>
  )
}
