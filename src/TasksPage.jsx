import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, fmt12, minToTime, normMeta, nextRepeat, parseQuick, suggestNext, todayKey, toMin } from './lib.js'
import Select from './Select.jsx'
import { playSound } from './sounds.js'
import DatePicker from './DatePicker.jsx'
import TaskPreview from './TaskPreview.jsx'

export const TAG_PALETTE = ['#e8825f', '#d9a441', '#7a9a5b', '#3f9c8f', '#4a86c8', '#7d6bc4', '#b8639a', '#c0564f', '#8a7566', '#4d4d55']
export const PARTS = [['morning', 'Morning', '☀'], ['afternoon', 'Afternoon', '◐'], ['evening', 'Evening', '☾']]
const tagHue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h }
const PRIORITIES = [['urgent', 'Urgent'], ['high', 'High'], ['normal', 'Normal'], ['low', 'Low']]
const RANK = { urgent: 0, high: 1, normal: 2, low: 3 }
const read = (key, fallback) => { try { return JSON.parse(window.localStorage.getItem(key)) ?? fallback } catch { return fallback } }
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const Check = () => <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 8.4l2.9 2.9 5.6-6.2" /></svg>

export default function TasksPage({ tasks, meta, setMeta, onCreate, onToggle, onDelete, onRename, events, setEvents, onOpenCalendar, openId, loading, error, initialSel, onFocusTask }) {
  const today = todayKey()
  const [view, setView] = useState(() => read('ip-tasks-view', 'list'))
  const [group, setGroup] = useState(() => read('ip-tasks-group', 'date'))
  const [sel, setSel] = useState(() => initialSel || read('ip-tasks-sel', 'smart:all'))
  const [query, setQuery] = useState('')
  const [quick, setQuick] = useState('')
  const EMPTY_DRAFT = { due: '', priority: 'normal', list: '', tags: [], part: '' } // due: '' = not chosen, 'none' = explicitly no date
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [draftTag, setDraftTag] = useState('')
  const [showOpts, setShowOpts] = useState(() => read('ip-task-composer-open', typeof window !== 'undefined' && window.innerWidth > 720))
  const quickRef = useRef(null)
  const [selectedId, setSelectedId] = useState(openId ? String(openId) : null)
  const [mode, setMode] = useState('preview') // 'preview' = the read-only card, 'edit' = the editor in the side panel
  useEffect(() => { setMode('preview') }, [selectedId])
  const [extraLists, setExtraLists] = useState(() => read('ip-task-lists', []))
  const [newList, setNewList] = useState('')
  const [showDone, setShowDone] = useState(false)
  const [delList, setDelList] = useState(null)
  const [delId, setDelId] = useState(null)
  const [clearArmed, setClearArmed] = useState(false)
  const [overCol, setOverCol] = useState(null)
  const [tagColors, setTagColors] = useState(() => read('ip-tag-colors', {}))
  useEffect(() => { try { window.localStorage.setItem('ip-tag-colors', JSON.stringify(tagColors)) } catch { /* optional */ } }, [tagColors])
  const tagColor = t => tagColors[t] || `hsl(${tagHue(t)} 62% 46%)`
  const setTagColor = (t, c) => setTagColors(cur => { const n = { ...cur }; if (c) n[t] = c; else delete n[t]; return n })
  useEffect(() => { try { const w = window.localStorage; w.setItem('ip-tasks-view', JSON.stringify(view)); w.setItem('ip-tasks-group', JSON.stringify(group)); w.setItem('ip-tasks-sel', JSON.stringify(sel)); w.setItem('ip-task-lists', JSON.stringify(extraLists)); w.setItem('ip-task-composer-open', JSON.stringify(showOpts)) } catch { /* optional */ } }, [view, group, sel, extraLists, showOpts])
  useEffect(() => { if (openId) setSelectedId(String(openId)) }, [openId])

  const rows = useMemo(() => tasks.map(t => ({ ...t, id: String(t.id), m: normMeta(meta[String(t.id)]) })), [tasks, meta])
  const listNames = useMemo(() => ['Inbox', ...new Set([...rows.map(r => r.m.list), ...extraLists].filter(n => n && n !== 'Inbox'))], [rows, extraLists])
  const tagNames = useMemo(() => [...new Set(rows.flatMap(r => r.m.tags))].sort(), [rows])
  const [kind, ...restSel] = sel.split(':'); const name = restSel.join(':')
  const open = rows.filter(r => !r.completed)
  const counts = { today: open.filter(r => r.m.due && r.m.due <= today).length, upcoming: open.filter(r => r.m.due > today).length, nodate: open.filter(r => !r.m.due).length, all: open.length, done: rows.length - open.length, morning: open.filter(r => r.m.part === 'morning').length, afternoon: open.filter(r => r.m.part === 'afternoon').length, evening: open.filter(r => r.m.part === 'evening').length }
  const matches = r => {
    if (kind === 'smart') { if (PARTS.some(p => p[0] === name)) return r.m.part === name; if (name === 'done') return r.completed; if (name === 'today') return !!r.m.due && r.m.due <= today; if (name === 'upcoming') return r.m.due > today; if (name === 'nodate') return !r.m.due; return true }
    if (kind === 'list') return r.m.list === name
    if (kind === 'tag') return r.m.tags.includes(name)
    return true
  }
  const q = query.trim().toLowerCase()
  const searched = r => !q || `${r.text} ${r.m.notes} ${r.m.tags.join(' ')}`.toLowerCase().includes(q)
  const pool = rows.filter(r => matches(r) && searched(r))
  const openRows = name === 'done' && kind === 'smart' ? pool : pool.filter(r => !r.completed)
  const doneRows = kind === 'smart' && ['today', 'upcoming', 'nodate', 'done'].includes(name) ? [] : pool.filter(r => r.completed)
  const effGroup = view === 'board' && group === 'none' ? 'date' : group
  const groupOf = r => effGroup === 'date' ? (!r.m.due ? 'none' : r.m.due < today ? 'overdue' : r.m.due === today ? 'today' : r.m.due === addDays(today, 1) ? 'tomorrow' : 'upcoming') : effGroup === 'priority' ? r.m.priority : effGroup === 'list' ? r.m.list : 'all'
  const groupDefs = effGroup === 'date' ? [['overdue', 'Overdue'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['upcoming', 'Upcoming'], ['none', 'No date']] : effGroup === 'priority' ? PRIORITIES : effGroup === 'list' ? listNames.map(n => [n, n]) : [['all', '']]
  const sorted = list => [...list].sort((a, b) => (a.m.due || '9999').localeCompare(b.m.due || '9999') || RANK[a.m.priority] - RANK[b.m.priority])
  const heading = kind === 'smart' ? { morning: 'Morning list', afternoon: 'Afternoon list', evening: 'Evening list', today: 'Today', upcoming: 'Upcoming', nodate: 'No date', all: 'All tasks', done: 'Completed' }[name] : kind === 'list' ? name : `#${name}`
  const patch = (id, p) => setMeta(cur => ({ ...cur, [id]: { ...normMeta(cur[id]), ...p } }))
  const dueText = d => d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  const removeList = n => { rows.filter(r => r.m.list === n).forEach(r => patch(r.id, { list: 'Inbox' })); setExtraLists(l => l.filter(x => x !== n)); if (sel === `list:${n}`) setSel('smart:all'); setDelList(null) }
  const complete = async r => { await onToggle(tasks.find(t => String(t.id) === r.id)); if (!r.completed && r.m.repeat !== 'none' && r.m.due) onCreate(r.text, { ...r.m, due: nextRepeat(r.m.due, r.m.repeat), subtasks: r.m.subtasks.map(s => ({ ...s, done: false })), eventId: '' }) }
  const parsed = parseQuick(quick)
  // Phrase memory for typing suggestions: current tasks plus the last things you added (even if deleted since).
  const [phrases, setPhrases] = useState(() => read('ip-task-phrases', []))
  const history = useMemo(() => [...rows.map(r => r.text), ...phrases], [rows, phrases])
  const [focusedQuick, setFocusedQuick] = useState(false)
  const ghost = focusedQuick ? suggestNext(quick, history) : ''
  const acceptGhost = () => { if (!ghost) return false; setQuick(quick + ghost + ' '); return true }
  // What a new task will get: buttons first, then anything typed in the sentence, then the view you are in. Nothing chosen = Inbox, no date.
  const defaultList = kind === 'list' ? name : 'Inbox'
  const eff = (() => {
    const m = { tags: [...new Set([...draft.tags, ...parsed.tags])], priority: parsed.priority !== 'normal' ? parsed.priority : draft.priority, due: parsed.due || (draft.due === 'none' ? '' : draft.due), list: parsed.list || draft.list || defaultList, part: draft.part || (kind === 'smart' && PARTS.some(p => p[0] === name) ? name : '') }
    if (kind === 'tag' && !m.tags.includes(name)) m.tags.push(name)
    if (!m.due && draft.due !== 'none') { if (kind === 'smart' && name === 'today') m.due = today; if (kind === 'smart' && name === 'upcoming') m.due = addDays(today, 1) }
    return m
  })()
  const nothingAssigned = !eff.due && eff.priority === 'normal' && eff.tags.length === 0 && eff.list === 'Inbox'
  const submitQuick = async e => {
    e.preventDefault()
    if (!parsed.title) return
    const m = { ...eff }
    if (m.list && !listNames.includes(m.list)) setExtraLists(l => [...l, m.list])
    const at = parsed.time, evId = at ? uid() : ''
    if (at) { m.due = m.due || today; m.eventId = evId }
    setPhrases(cur => { const next = [parsed.title, ...cur.filter(x => x !== parsed.title)].slice(0, 300); try { window.localStorage.setItem('ip-task-phrases', JSON.stringify(next)) } catch { /* optional */ } return next })
    setQuick(''); setDraft(EMPTY_DRAFT); setDraftTag('')
    playSound('add')
    const newId = await onCreate(parsed.title, m)
    if (at && newId) setEvents(cur => [...cur, { id: evId, title: parsed.title, date: m.due, time: at, duration: 60, kind: 'study', taskId: String(newId) }])
    quickRef.current?.focus()
  }
  const toggleDraftTag = t => setDraft(d => ({ ...d, tags: d.tags.includes(t) ? d.tags.filter(x => x !== t) : [...d.tags, t] }))
  const addDraftTag = () => { const t = draftTag.trim().replace(/^#/, '').replace(/\s+/g, '-'); if (t) setDraft(d => d.tags.includes(t) ? d : { ...d, tags: [...d.tags, t] }); setDraftTag('') }
  const dropOn = (id, key) => {
    if (effGroup === 'date') { if (key === 'today') patch(id, { due: today }); else if (key === 'tomorrow') patch(id, { due: addDays(today, 1) }); else if (key === 'upcoming') patch(id, { due: addDays(today, 7) }); else if (key === 'none') patch(id, { due: '' }) }
    else if (effGroup === 'priority') patch(id, { priority: key })
    else if (effGroup === 'list') patch(id, { list: key })
  }

  const rowEl = r => {
    const subs = r.m.subtasks; const linked = events.some(e => String(e.taskId) === r.id || (r.m.eventId && String(e.id) === r.m.eventId))
    return (
      <div key={r.id} className={`t-row ${r.completed ? 'done' : ''} ${selectedId === r.id ? 'selected' : ''}`} draggable onDragStart={e => e.dataTransfer.setData('text/taskrow', r.id)} onClick={() => setSelectedId(r.id)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setSelectedId(r.id) }}>
        <button type="button" className={`t-check p-${r.m.priority} ${r.completed ? 'on' : ''}`} aria-label={r.completed ? 'Mark as not done' : 'Mark as done'} onClick={e => { e.stopPropagation(); complete(r) }}><Check /></button>
        <span className="t-main">
          <span className="t-title">{r.text}</span>
          <span className="t-meta">
            {r.m.due && <i className={`t-chip due ${!r.completed && r.m.due < today ? 'late' : r.m.due === today ? 'now' : ''}`}>{dueText(r.m.due)}</i>}
            {subs.length > 0 && <i className="t-chip">{subs.filter(s => s.done).length}/{subs.length}</i>}
            {r.m.repeat !== 'none' && <i className="t-chip">Repeats</i>}
            {linked && <i className="t-chip">On calendar</i>}
            {kind !== 'list' && r.m.list !== 'Inbox' && <i className="t-chip">{r.m.list}</i>}
            {r.m.tags.slice(0, 3).map(tag => <i className="tpill" style={{ '--tc': tagColor(tag) }} key={tag}>{tag}</i>)}
          </span>
        </span>
        <button type="button" className={`t-row-del ${delId === r.id ? 'armed' : ''}`} aria-label={delId === r.id ? 'Click again to delete this task' : 'Delete task'} title={delId === r.id ? 'Click again to delete' : 'Delete task'} onClick={e => { e.stopPropagation(); if (delId === r.id) { onDelete(tasks.find(t => String(t.id) === r.id)?.id); setDelId(null); if (selectedId === r.id) setSelectedId(null) } else setDelId(r.id) }} onBlur={() => setDelId(null)}>{delId === r.id ? 'Delete?' : <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>}</button>
      </div>
    )
  }

  const selected = rows.find(r => r.id === selectedId)
  return (
    <section className="tasks-shell">
      <aside className="t-side" aria-label="Task lists">
        <nav>
          {[['today', 'Today'], ['upcoming', 'Upcoming'], ['nodate', 'No date'], ['all', 'All tasks'], ['done', 'Completed']].map(([id, label]) => <button type="button" key={id} className={sel === `smart:${id}` ? 'active' : ''} onClick={() => setSel(`smart:${id}`)}><span>{label}</span><em>{counts[id]}</em></button>)}
        </nav>
        <div className="t-side-head">Routines</div>
        <nav>{PARTS.map(([id, label]) => <button type="button" key={id} className={sel === `smart:${id}` ? 'active' : ''} onClick={() => setSel(`smart:${id}`)}><span>{label}</span><em>{counts[id]}</em></button>)}</nav>
        <div className="t-side-head">Lists</div>
        <nav>
          {listNames.map(n => <div className={`t-listrow ${n === 'Inbox' ? 'solo' : ''}`} key={n}><button type="button" className={sel === `list:${n}` ? 'active' : ''} onClick={() => setSel(`list:${n}`)}><span>{n}</span><em>{open.filter(r => r.m.list === n).length}</em></button>{n !== 'Inbox' && <button type="button" className={`t-listx ${delList === n ? 'armed' : ''}`} aria-label={delList === n ? `Confirm: move ${n} tasks to Inbox and remove the list` : `Remove list ${n}`} title={delList === n ? 'Click again: tasks move to Inbox' : 'Remove list (tasks go to Inbox)'} onClick={() => delList === n ? removeList(n) : setDelList(n)} onBlur={() => setDelList(null)}>{delList === n ? 'Remove?' : '×'}</button>}</div>)}
          <form className="t-newlist" onSubmit={e => { e.preventDefault(); const n = newList.trim(); if (n) { setExtraLists(l => [...new Set([...l, n])]); setSel(`list:${n}`); setNewList('') } }}><input value={newList} onChange={e => setNewList(e.target.value)} placeholder="New list" aria-label="New list name" maxLength={40} /></form>
        </nav>
        {tagNames.length > 0 && <><div className="t-side-head">Tags</div><nav>{tagNames.map(tg => <button type="button" key={tg} className={`t-tagfolder ${sel === `tag:${tg}` ? 'active' : ''}`} style={{ '--tc': tagColor(tg) }} onClick={() => setSel(`tag:${tg}`)}><span><i className="tdot" />{tg}</span><em>{open.filter(r => r.m.tags.includes(tg)).length}</em></button>)}</nav></>}
      </aside>

      <div className="t-main-pane">
        <div className="t-head">
          <div><h1>{heading}</h1><p className="muted">{openRows.length} {openRows.length === 1 ? 'task' : 'tasks'}{counts.today > 0 && kind === 'smart' && name === 'all' ? ` · ${counts.today} due today or late` : ''}</p>{kind === 'smart' && name === 'done' && rows.some(r => r.completed) && <button type="button" className={`quiet-button clear-done ${clearArmed ? 'armed' : ''}`} onClick={() => { if (clearArmed) { rows.filter(r => r.completed).forEach(r => onDelete(tasks.find(t => String(t.id) === r.id)?.id)); setClearArmed(false) } else setClearArmed(true) }} onBlur={() => setClearArmed(false)}>{clearArmed ? `Delete ${rows.filter(r => r.completed).length} completed tasks?` : 'Delete all completed'}</button>}</div>
          <div className="t-tools">
            <input type="search" className="t-search" placeholder="Search tasks" aria-label="Search tasks" value={query} onChange={e => setQuery(e.target.value)} />
            <Select aria-label="Group tasks by" value={group} onChange={e => setGroup(e.target.value)}><option value="none">No grouping</option><option value="date">Group by date</option><option value="priority">Group by priority</option><option value="list">Group by list</option></Select>
            <div className="inline-view-switch"><button type="button" className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')}>List</button><button type="button" className={view === 'board' ? 'selected' : ''} onClick={() => setView('board')}>Board</button></div>
          </div>
        </div>
        <form className="t-compose" onSubmit={submitQuick}>
          <div className="t-quick">
            <div className="t-quick-field">
              <input id="quick-task" ref={quickRef} value={quick} onChange={e => setQuick(e.target.value)} onFocus={() => setFocusedQuick(true)} onBlur={() => setFocusedQuick(false)} onKeyDown={e => { if ((e.key === 'Tab' && !e.shiftKey) || (e.key === 'ArrowRight' && e.currentTarget.selectionStart === quick.length)) { if (ghost) { e.preventDefault(); acceptGhost() } } }} placeholder="What do you need to do?" aria-label="New task" maxLength={200} autoComplete="off" autoCorrect="off" spellCheck="false" />
              {ghost && <><span className="t-ghost" aria-hidden="true"><i>{quick}</i><b>{ghost}</b></span><button type="button" className="t-ghost-key" tabIndex={-1} onMouseDown={e => { e.preventDefault(); acceptGhost() }} aria-label={`Accept suggestion: ${ghost}`}>Tab ↹</button></>}
            </div>
            <button className="primary-button" disabled={!parsed.title}>{nothingAssigned ? 'Add to Inbox' : 'Add task'}</button>
          </div>
          <div className="t-compose-bar">
            <button type="button" className="t-opts-toggle" aria-expanded={showOpts} onClick={() => setShowOpts(v => !v)}>{showOpts ? 'Hide details' : 'Add details'}<span aria-hidden="true">{showOpts ? ' ▴' : ' ▾'}</span></button>
            <p className={`t-parse ${nothingAssigned ? 'inbox' : ''}`} aria-live="polite">{!parsed.title ? 'Just type a task and press Enter. Details are optional.' : nothingAssigned ? 'Nothing assigned: this goes to your Inbox so you can sort it later.' : <>Will add “{parsed.title}”{eff.due ? ` · due ${dueText(eff.due)}` : ''}{parsed.time ? ` at ${fmt12(parsed.time)} (goes on your calendar)` : ''}{eff.priority !== 'normal' ? ` · ${eff.priority} priority` : ''}{` · in ${eff.list}`}{eff.tags.length ? ` · ${eff.tags.map(x => '#' + x).join(' ')}` : ''}</>}</p>
          </div>
          {showOpts && <div className="t-opts">
            <div className="t-opt-group"><span className="t-opt-label">Due</span><div className="t-opt-btns">
              {[['Today', today], ['Tomorrow', addDays(today, 1)], ['Next week', addDays(today, 7)]].map(([l, d]) => <button type="button" key={l} className={`t-opt ${draft.due === d ? 'on' : ''}`} aria-pressed={draft.due === d} onClick={() => setDraft(x => ({ ...x, due: x.due === d ? '' : d }))}>{l}</button>)}
              <DatePicker className="t-opt-date" aria-label="Pick a due date" placeholder="Pick a date" value={draft.due && draft.due !== 'none' ? draft.due : ''} onChange={e => setDraft(x => ({ ...x, due: e.target.value }))} />
              <button type="button" className={`t-opt ${draft.due === 'none' ? 'on' : ''}`} aria-pressed={draft.due === 'none'} onClick={() => setDraft(x => ({ ...x, due: x.due === 'none' ? '' : 'none' }))}>No date</button>
            </div></div>
            <div className="t-opt-group"><span className="t-opt-label">Priority</span><div className="t-opt-btns t-segs">
              {PRIORITIES.map(([id, label]) => <button type="button" key={id} className={`t-seg ${draft.priority === id ? 'on' : ''}`} aria-pressed={draft.priority === id} onClick={() => setDraft(x => ({ ...x, priority: id }))}>{label}</button>)}
            </div></div>
            <div className="t-opt-group"><span className="t-opt-label">List</span><div className="t-opt-btns t-opt-list">
              <Select aria-label="List for the new task" value={eff.list} onChange={e => setDraft(x => ({ ...x, list: e.target.value }))}>{listNames.map(n => <option key={n} value={n}>{n === 'Inbox' ? 'Inbox (sort later)' : n}</option>)}</Select>
            </div></div>
            <div className="t-opt-group"><span className="t-opt-label">Routine</span><div className="t-opt-btns t-segs">{[['', 'None'], ...PARTS.map(p => [p[0], p[1]])].map(([id, l]) => <button type="button" key={id || 'none'} className={`t-opt ${draft.part === id ? 'on' : ''}`} aria-pressed={draft.part === id} onClick={() => setDraft(d => ({ ...d, part: id }))}>{l}</button>)}</div></div>
            <div className="t-opt-group"><span className="t-opt-label">Tags</span><div className="t-opt-btns">
              {[...new Set([...tagNames, ...draft.tags])].slice(0, 10).map(t => <button type="button" key={t} style={{ '--tc': tagColor(t) }} className={`tpill btn ${draft.tags.includes(t) ? 'on' : ''}`} aria-pressed={draft.tags.includes(t)} onClick={() => toggleDraftTag(t)}>{t}</button>)}
              <input className="t-opt-tag" value={draftTag} onChange={e => setDraftTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addDraftTag() } }} onBlur={addDraftTag} placeholder="+ New tag" aria-label="New tag for the task" maxLength={30} />
            </div></div>
          </div>}
        </form>
        {error && <p className="notice error-notice">{error}</p>}
        {loading ? <p className="empty-state">Loading your tasks…</p> : openRows.length === 0 && doneRows.length === 0 ? (
          <div className="t-empty"><strong>{q ? 'No tasks match your search.' : kind === 'smart' && name === 'today' ? 'Nothing due today.' : 'No tasks here yet.'}</strong><span>Type one above and press Enter; it lands in your Inbox. Or use the buttons for a date, priority, list or tags (typing “tomorrow #bio !high” works too).</span></div>
        ) : view === 'list' ? (
          <div className="t-groups">
            {groupDefs.map(([key, label]) => { const items = sorted(openRows.filter(r => groupOf(r) === key)); if (!items.length) return null; return <section key={key} className="t-group"><h3 className={`t-group-title ${key === 'overdue' ? 'late' : ''}`}>{label && <>{label}<em>{items.length}</em></>}</h3>{items.map(r => rowEl(r))}</section> })}
          </div>
        ) : (
          <BoardScroller>
            {groupDefs.map(([key, label]) => { const items = sorted(openRows.filter(r => groupOf(r) === key)); return <section key={key} className={`t-col ${overCol === key ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOverCol(key) }} onDragLeave={() => setOverCol(null)} onDrop={e => { e.preventDefault(); setOverCol(null); const id = e.dataTransfer.getData('text/taskrow'); if (id) dropOn(id, key) }}><h3 className={`t-group-title ${key === 'overdue' ? 'late' : ''}`}>{label}<em>{items.length}</em></h3>{items.map(r => rowEl(r))}{!items.length && <p className="t-col-empty">Drop tasks here</p>}</section> })}
          </BoardScroller>
        )}
        {doneRows.length > 0 && <div className="t-done"><button type="button" className="quiet-button" onClick={() => setShowDone(v => !v)}>{showDone ? 'Hide' : 'Show'} completed ({doneRows.length})</button>{showDone && doneRows.map(r => rowEl(r))}</div>}
      </div>

      {selected && mode === 'preview' && <TaskPreview key={selected.id} row={selected} tagColor={tagColor} events={events} today={today} onEdit={() => setMode('edit')} onClose={() => setSelectedId(null)} onToggle={() => complete(selected)} onToggleSub={id => patch(selected.id, { subtasks: selected.m.subtasks.map(x => x.id === id ? { ...x, done: !x.done } : x) })} onFocus={() => { onFocusTask?.(selected.id); setSelectedId(null) }} onDelete={() => { onDelete(tasks.find(t => String(t.id) === selected.id)?.id); setSelectedId(null) }} onOpenCalendar={onOpenCalendar} />}
      {selected && mode === 'edit' && <TaskDetail key={selected.id} row={selected} onPreview={() => setMode('preview')} allTags={tagNames} tagColor={tagColor} setTagColor={setTagColor} lists={listNames} events={events} setEvents={setEvents} patch={p => patch(selected.id, p)} onClose={() => setSelectedId(null)} onDelete={() => { onDelete(tasks.find(t => String(t.id) === selected.id)?.id); setSelectedId(null) }} onRename={t => onRename(selected.id, t)} onOpenCalendar={onOpenCalendar} today={today} />}
    </section>
  )
}

// Task board with real left/right buttons (no bottom scrollbar), edge fades, and auto-scroll while you drag a task.
function BoardScroller({ children }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ l: false, r: false })
  const measure = () => { const el = ref.current; if (!el) return; setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft < el.scrollWidth - el.clientWidth - 4 }) }
  useEffect(() => { measure(); const el = ref.current; const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null; ro?.observe(el); window.addEventListener('resize', measure); return () => { ro?.disconnect(); window.removeEventListener('resize', measure) } }, [children])
  const go = dir => { const el = ref.current; const col = el.querySelector('.t-col'); const step = (col?.getBoundingClientRect().width || 280) + 14; el.scrollBy({ left: dir * step, behavior: 'smooth' }) }
  const dragNudge = e => { const el = ref.current; const r = el.getBoundingClientRect(); const z = 70; if (e.clientX < r.left + z) el.scrollLeft -= 22; else if (e.clientX > r.right - z) el.scrollLeft += 22 }
  return (
    <div className={`t-board-wrap ${edge.l ? 'fade-l' : ''} ${edge.r ? 'fade-r' : ''}`}>
      <button type="button" className="t-board-nav left" aria-label="Scroll columns left" disabled={!edge.l} onClick={() => go(-1)} onDragOver={e => { e.preventDefault(); ref.current.scrollLeft -= 22 }}>‹</button>
      <div className="t-board" ref={ref} onScroll={measure} onDragOver={dragNudge}>{children}</div>
      <button type="button" className="t-board-nav right" aria-label="Scroll columns right" disabled={!edge.r} onClick={() => go(1)} onDragOver={e => { e.preventDefault(); ref.current.scrollLeft += 22 }}>›</button>
    </div>
  )
}

function TaskDetail({ row, onPreview, allTags, tagColor, setTagColor, lists, events, setEvents, patch, onClose, onDelete, onRename, onOpenCalendar, today }) {
  const m = row.m
  const [title, setTitle] = useState(row.text)
  const [tag, setTag] = useState('')
  const [colorFor, setColorFor] = useState(null)
  const [sub, setSub] = useState('')
  const [armed, setArmed] = useState(false)
  const [when, setWhen] = useState({ date: m.due || today, h: 3, min: 0, ap: 'PM', dur: 60 })
  const linked = events.find(e => String(e.taskId) === row.id || (m.eventId && String(e.id) === m.eventId))
  const addSub = () => { const t = sub.trim(); if (t) { patch({ subtasks: [...m.subtasks, { id: uid(), text: t, done: false }] }); setSub('') } }
  const addTag = () => { const t = tag.trim().replace(/^#/, '').replace(/\s+/g, '-'); if (t && !m.tags.includes(t)) patch({ tags: [...m.tags, t] }); setTag('') }
  const schedule = () => {
    const time = minToTime(((when.h % 12) + (when.ap === 'PM' ? 12 : 0)) * 60 + Number(when.min))
    const id = uid()
    setEvents(cur => [...cur, { id, title: row.text, date: when.date, time, duration: Number(when.dur), kind: 'study', taskId: row.id }])
    patch({ eventId: id, due: m.due || when.date })
  }
  return (
    <aside className="t-detail" aria-label="Task details">
      <div className="t-detail-top"><span className="td-kicker">Editing task</span><span className="td-actions"><button type="button" className="outline-button td-prev" onClick={onPreview}>Preview</button><button type="button" className="icon-button" aria-label="Close details" onClick={onClose}>×</button></span></div>
      <input className="t-title-input" value={title} onChange={e => setTitle(e.target.value)} onBlur={() => { const t = title.trim(); if (t && t !== row.text) onRename(t); else setTitle(row.text) }} aria-label="Task title" maxLength={200} />
      <label>Notes</label>
      <textarea rows={4} value={m.notes} onChange={e => patch({ notes: e.target.value })} placeholder="Add details, links or a plan" />
      <div className="t-grid">
        <div><label>Due date</label><DatePicker value={m.due} placeholder="No due date" onChange={e => patch({ due: e.target.value })} /><div className="t-quick-dates">{[['Today', today], ['Tomorrow', addDays(today, 1)], ['Next week', addDays(today, 7)]].map(([l, d]) => <button type="button" key={l} onClick={() => patch({ due: d })}>{l}</button>)}{m.due && <button type="button" onClick={() => patch({ due: '' })}>Clear</button>}</div></div>
        <div><label>List</label><Select value={m.list} onChange={e => patch({ list: e.target.value })}>{lists.map(n => <option key={n}>{n}</option>)}</Select><label>Repeat</label><Select value={m.repeat} onChange={e => patch({ repeat: e.target.value })}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></Select></div>
      </div>
      <label>Priority</label>
      <div className="segmented-settings">{[['urgent', 'Urgent'], ['high', 'High'], ['normal', 'Normal'], ['low', 'Low']].map(([id, l]) => <button type="button" key={id} className={m.priority === id ? 'selected' : ''} onClick={() => patch({ priority: id })}>{l}</button>)}</div>
      <label>Routine</label>
      <div className="segmented-settings">{[['', 'None'], ...PARTS.map(p => [p[0], p[1]])].map(([id, l]) => <button type="button" key={id || 'none'} className={m.part === id ? 'selected' : ''} onClick={() => patch({ part: id })}>{l}</button>)}</div>
      <label>Tags</label>
      <div className="t-tags">
        {[...new Set([...allTags, ...m.tags])].map(t => { const on = m.tags.includes(t); return <span className="tpill-wrap" key={t}><button type="button" className={`tpill btn ${on ? 'on' : ''}`} style={{ '--tc': tagColor(t) }} aria-pressed={on} title={on ? 'Remove from this task' : 'Add to this task'} onClick={() => patch({ tags: on ? m.tags.filter(x => x !== t) : [...m.tags, t] })}>{on ? '✓ ' : ''}{t}</button><button type="button" className="tpill-dot" style={{ '--tc': tagColor(t) }} aria-label={`Change color of ${t}`} title="Change color" onClick={() => setColorFor(colorFor === t ? null : t)} /></span> })}
        <input value={tag} onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} placeholder="+ New tag" aria-label="New tag" />
      </div>
      {colorFor && <div className="tag-colors" role="group" aria-label={`Color for ${colorFor}`}><span className="muted">{colorFor}</span>{TAG_PALETTE.map(c => <button type="button" key={c} className={tagColor(colorFor) === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => { setTagColor(colorFor, c); setColorFor(null) }} />)}<button type="button" className="quiet-button" onClick={() => { setTagColor(colorFor, ''); setColorFor(null) }}>Reset</button></div>}
      <label>Subtasks {m.subtasks.length > 0 && <span className="muted">({m.subtasks.filter(s => s.done).length}/{m.subtasks.length})</span>}</label>
      <div className="t-subs">{m.subtasks.map(s => <div className="t-sub" key={s.id}><button type="button" className={`t-check small ${s.done ? 'on' : ''}`} aria-label={s.done ? 'Mark subtask not done' : 'Mark subtask done'} onClick={() => patch({ subtasks: m.subtasks.map(x => x.id === s.id ? { ...x, done: !x.done } : x) })}><Check /></button><span className={s.done ? 'done' : ''}>{s.text}</span><button type="button" className="t-x" aria-label="Remove subtask" onClick={() => patch({ subtasks: m.subtasks.filter(x => x.id !== s.id) })}>×</button></div>)}
        <input value={sub} onChange={e => setSub(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSub() } }} placeholder="Add a subtask and press Enter" aria-label="Add subtask" /></div>
      <label>Calendar</label>
      {linked ? <div className="linked-box"><strong>{linked.title}</strong><span>{new Date(`${linked.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, {linked.time ? `${fmt12(linked.time)} to ${fmt12(minToTime(toMin(linked.time) + (linked.duration || 60)))}` : 'all day'}</span><div className="t-linked-actions"><button type="button" className="outline-button" onClick={() => onOpenCalendar(linked.date)}>Open in calendar</button><button type="button" className="quiet-button" onClick={() => { setEvents(cur => cur.filter(e => e.id !== linked.id)); patch({ eventId: '' }) }}>Unschedule</button></div></div> : (
        <div className="t-schedule"><DatePicker aria-label="Event date" required value={when.date} onChange={e => setWhen({ ...when, date: e.target.value })} />
          <div className="time-selects"><Select aria-label="Hour" value={when.h} onChange={e => setWhen({ ...when, h: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => i + 1).map(h => <option key={h}>{h}</option>)}</Select><span>:</span><Select aria-label="Minute" value={when.min} onChange={e => setWhen({ ...when, min: Number(e.target.value) })}>{[0, 15, 30, 45].map(x => <option key={x} value={x}>{String(x).padStart(2, '0')}</option>)}</Select><Select aria-label="AM or PM" value={when.ap} onChange={e => setWhen({ ...when, ap: e.target.value })}><option>AM</option><option>PM</option></Select></div>
          <Select aria-label="Length" value={when.dur} onChange={e => setWhen({ ...when, dur: e.target.value })}>{[[30, '30 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <button type="button" className="outline-button" onClick={schedule}>Add to calendar</button></div>)}
      <button type="button" className={`quiet-button t-delete ${armed ? 'armed' : ''}`} onClick={() => armed ? onDelete() : setArmed(true)} onBlur={() => setArmed(false)}>{armed ? 'Click again to delete' : 'Delete task'}</button>
    </aside>
  )
}
