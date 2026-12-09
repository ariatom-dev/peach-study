import { usePopDrag } from './popdrag.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useKV } from './synced.js'
import Select from './Select.jsx'
import TimeSelect from './TimeSelect.jsx'
import { addDays, fmt12, minToTime, parseQuick, todayKey, toMin } from './lib.js'
import { CATEGORY_COLORS } from './CalendarOptions.jsx'

// Peach plan (the Peach plan): a compact, phone-sized, time-scaled view of one day in the spirit of Structured. Calendar events and due tasks show up
// here automatically, and you can also add small things (shower, tidy up, lunch) that never touch your calendar.
// Those can repeat, and you can promote any of them to a real calendar event later. Click the timeline to drop
// something in at that time.

const EMPTY = { items: [], done: {}, skips: {}, hideEvents: false, hideTasks: false, hidden: {} }
const uid = () => `dp${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
const REPEATS = [['none', 'Just this day'], ['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekly', 'Every week']]
const DURS = [[0, 'No length'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1.5 hours'], [120, '2 hours']]
const dow = d => new Date(`${d}T12:00:00`).getDay()
export const happensOn = (it, d) => {
  if (it.repeat === 'none' || !it.repeat) return it.date === d
  if (d < it.date) return false
  if (it.repeat === 'daily') return true
  if (it.repeat === 'weekdays') return dow(d) >= 1 && dow(d) <= 5
  if (it.repeat === 'weekly') return dow(d) === dow(it.date)
  return false
}
const durText = m => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`)

// "shower 7:30am 15m every day" -> pieces
export function parseEntry(text, fallbackDate) {
  const p = parseQuick(text)
  let title = p.title, dur = 0, repeat = 'none'
  title = title.replace(/\s(?:for\s+)?(\d{1,3})\s?(hours?|hrs?|h|minutes?|mins?|m)(?=\s|$)/i, (m, n, u) => { const v = +n * (/^h/i.test(u) ? 60 : 1); if (v < 1 || v > 720) return m; dur = v; return ' ' })
  title = title.replace(/\s(every\s?day|daily|each day)(?=\s|$)/i, () => { repeat = 'daily'; return ' ' })
  title = title.replace(/\s(every\s?weekday|weekdays)(?=\s|$)/i, () => { repeat = 'weekdays'; return ' ' })
  title = title.replace(/\s(every\s?week|weekly)(?=\s|$)/i, () => { repeat = 'weekly'; return ' ' })
  return { title: title.replace(/\s+/g, ' ').trim(), time: p.time, dur, repeat, date: /\b(today|tonight|tomorrow|tmrw)\b|\b(on|by|next)\s+(mon|tue|wed|thu|fri|sat|sun)|\b\d{1,2}\/\d{1,2}\b/i.test(text) && p.due ? p.due : fallbackDate }
}

const TL0 = { view: 'timeline', hp: 58, look: 'soft', dens: 'cozy', fs: 'm', lines: true, free: true, times: true, range: 'auto', start: 7, end: 21 }
const EDURS = [15, 30, 45, 60, 90, 120, 180, 240]
const QUICK = ['Morning routine 7am 30m', 'Study block 2pm 1h', 'Walk 20m', 'Lunch 12:30pm 45m']
const hourLabel = h => (h === 0 || h === 24 ? '12 AM' : h === 12 ? 'Noon' : h < 12 ? `${h} AM` : `${h - 12} PM`)
const leftText = m => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`)

// The title keeps its own draft so typing always works, and saves as you type, on Enter and when you leave the field.
function TitleField({ value, onCommit }) {
  const [v, setV] = useState(value)
  const t = useRef(0)
  useEffect(() => () => window.clearTimeout(t.current), [])
  const save = x => { window.clearTimeout(t.current); onCommit(x.trim() ? x : 'Untitled') }
  return <input className="dpl-ed-title" value={v} maxLength={120} aria-label="Title" autoComplete="off" onChange={e => { setV(e.target.value); const x = e.target.value; window.clearTimeout(t.current); t.current = window.setTimeout(() => { if (x.trim()) onCommit(x) }, 350) }} onBlur={e => save(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { save(e.currentTarget.value); e.currentTarget.blur() } }} />
}

export default function DayPlan({ date, events, dueTasks, onOpenEvent, onOpenTask, onToggleTask, onAddEvent, onMoveEvent, onDate, onClose, onTalk, onDeleteEvent, onDeleteTask, onUpdateEvent, onEditTask, allTasks = [], onMakeTask, floating = false, page = '', dayStart = 7, dayEnd = 21 }) {
  const [plan, setPlan] = useKV('ip-dayplan', EMPTY)
  const items = plan.items || [], done = plan.done || {}, skips = plan.skips || {}
  const today = todayKey(); const isToday = date === today
  const [text, setText] = useState('')
  const [repeat, setRepeat] = useState('none')
  const [editId, setEditId] = useState('')
  const [ghost, setGhost] = useState(null)                  // { min, text } while placing something on the timeline
  const [now, setNow] = useState(() => new Date())
  const editorRef = useRef(null), scrollRef = useRef(null), gridRef = useRef(null), rootRef = useRef(null)
  const [rmId, setRmId] = useState('')                       // which item the remove/delete sheet is open for
  // Escape closes the open sheet first (not the whole Peach plan behind it); a dropdown that is open gets the key before the sheet does
  useEffect(() => {
    if (!editId && !rmId) return undefined
    const onKey = e => { if (e.key !== 'Escape' || document.querySelector('.sel-menu')) return; e.stopPropagation(); e.preventDefault(); setEditId(''); setRmId('') }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [editId, rmId])
  const [undo, setUndo] = useState(null)                     // { label, fn } shown for a few seconds after a delete
  // Window size and mini mode are kept per device
  const [ui, setUi] = useState(() => { const d = { w: 380, h: 0, mini: false }; try { return { ...d, ...JSON.parse(window.localStorage.getItem('ip-peach-ui') || '{}') } } catch { return d } })
  useEffect(() => { try { window.localStorage.setItem('ip-peach-ui', JSON.stringify(ui)) } catch { /* private mode */ } }, [ui])
  const [tl, setTlState] = useState(() => { try { return { ...TL0, ...JSON.parse(window.localStorage.getItem('ip-peach-tl') || '{}') } } catch { return TL0 } })
  useEffect(() => { try { window.localStorage.setItem('ip-peach-tl', JSON.stringify(tl)) } catch { /* private mode */ } }, [tl])
  const setTl = pt => setTlState(t => ({ ...t, ...pt }))
  const [tlOpen, setTlOpen] = useState(false)
  const HP = tl.hp, MINPX = tl.dens === 'compact' ? 28 : 34
  const minMin = Math.ceil(((MINPX / HP) * 60) / 5) * 5          // shortest block we draw, so a short event is never smaller than its text
  // Floating mode: drag the header (or the grip) to move the popup. The spot is remembered per page, except on the Focus page.
  const pop = usePopDrag(() => rootRef.current?.closest('.peach-dock') || null, 'peach', page, floating)
  const moveStart = e => { if (floating) pop.start(e) }
  const grip = floating ? <span className="pop-grip" title="Drag to move. Double-click to put it back." aria-hidden="true" onDoubleClick={pop.reset}><i /><i /><i /><i /><i /><i /></span> : null
  const W = ui.mini ? 290 : Math.min(Math.max(ui.w || 380, 280), 760)
  useEffect(() => { document.documentElement.style.setProperty('--peach-w', `${W}px`); return () => document.documentElement.style.removeProperty('--peach-w') }, [W])
  useEffect(() => { if (!undo) return; const id = window.setTimeout(() => setUndo(null), 7000); return () => window.clearTimeout(id) }, [undo])
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
  // drag the left edge (width) or a corner (width and height); the dock is anchored right, so dragging left makes it wider
  const resizeStart = (e, mode) => {
    const root = rootRef.current; if (!root) return
    e.preventDefault(); const r = root.getBoundingClientRect(); const st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }
    document.body.classList.add('dpl-resizing')
    const mv = ev => {
      const w = Math.round(clamp(st.w + (st.x - ev.clientX), 280, Math.min(760, window.innerWidth - 24)))
      const h = mode === 'l' ? null : Math.round(clamp(st.h + (mode === 'tl' ? st.y - ev.clientY : ev.clientY - st.y), 380, window.innerHeight - 24))
      setUi(u => ({ ...u, w, ...(h ? { h } : {}) }))
    }
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); document.body.classList.remove('dpl-resizing') }
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up)
  }
  const sizeTo = (w, h) => setUi(u => ({ ...u, mini: false, w, h }))
  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 30000); return () => window.clearInterval(id) }, [])
  useEffect(() => { setGhost(null) }, [date])
  useEffect(() => { if (editId) setRmId('') }, [editId])

  const patch = p => setPlan(cur => ({ ...EMPTY, ...cur, ...p }))
  const isDone = key => (done[date] || []).includes(key)
  const setDone = (key, on) => setPlan(cur => { const c = { ...EMPTY, ...cur }; const list = new Set(c.done?.[date] || []); on ? list.add(key) : list.delete(key); const dn = { ...(c.done || {}) }; if (list.size) dn[date] = [...list]; else delete dn[date]; return { ...c, done: dn } })
  const update = (id, p) => setPlan(cur => ({ ...EMPTY, ...cur, items: (cur.items || []).map(x => x.id === id ? { ...x, ...p } : x) }))
  const remove = id => { setPlan(cur => ({ ...EMPTY, ...cur, items: (cur.items || []).filter(x => x.id !== id) })); setEditId('') }

  const hiddenToday = (plan.hidden || {})[date] || []
  const hide = x => { patch({ hidden: { ...(plan.hidden || {}), [date]: [...hiddenToday, x.key] } }); setRmId('') }
  const unhideAll = () => { const h = { ...(plan.hidden || {}) }; delete h[date]; patch({ hidden: h }) }
  const delPlan = x => { const it = x.it; remove(it.id); setRmId(''); setUndo({ label: `Deleted “${it.title}”`, fn: () => setPlan(cur => ({ ...EMPTY, ...cur, items: [...(cur.items || []), it] })) }) }
  const delEvent = x => { const ev = x.ev; onDeleteEvent?.(ev.id); setRmId(''); setUndo({ label: `Deleted “${ev.title}” from your calendar`, fn: () => onAddEvent(ev) }) }
  const delTask = x => { onDeleteTask?.(x.task.id); setRmId(''); setUndo({ label: `Moved “${x.task.text}” to Recently deleted`, fn: null }) }
  const skipDay = x => { patch({ skips: { ...skips, [x.it.id]: [...(skips[x.it.id] || []), date] } }); setRmId('') }

  const addItem = (raw, rep, fallbackTime = '') => {
    const p = parseEntry(raw, date); if (!p.title) return false
    const time = p.time || fallbackTime
    const it = { id: uid(), title: p.title.slice(0, 120), time, dur: p.dur || (fallbackTime && !p.time ? 30 : 0), repeat: p.repeat !== 'none' ? p.repeat : rep, date: p.date, color: '' }
    setPlan(cur => ({ ...EMPTY, ...cur, items: [...(cur.items || []), it] }))
    return true
  }
  const add = e => { e.preventDefault(); if (addItem(text, repeat)) setText('') }

  // everything that happens on this day, as one list
  const entries = useMemo(() => {
    const out = []
    const taskOf = id => allTasks.find(t => String(t.id) === String(id)) || dueTasks.find(t => String(t.id) === String(id))
    const live = items.filter(it => happensOn(it, date) && !(skips[it.id] || []).includes(date) && !(it.taskId && allTasks.length && !taskOf(it.taskId)))   // a block whose task was deleted disappears
    const linked = new Set(live.filter(it => it.taskId).map(it => String(it.taskId)))
    const onEvent = new Set(events.filter(ev => ev.date === date && ev.taskId).map(ev => String(ev.taskId)))   // a task that already has its calendar event is shown once
    live.forEach(it => { const tk = it.taskId ? taskOf(it.taskId) : undefined; out.push({ key: `p:${it.id}`, kind: 'plan', it, task: tk, title: tk ? tk.text : it.title, time: it.time, dur: it.dur, color: it.color }) })
    const hid = (plan.hidden || {})[date] || []
    if (!plan.hideEvents) events.filter(ev => ev.date === date && !hid.includes(`e:${ev.id}`)).forEach(ev => out.push({ key: `e:${ev.id}`, kind: 'event', ev, title: ev.title, time: ev.time || '', dur: ev.time ? (ev.duration || 60) : 0, cls: `ev-${ev.kind || 'event'}` }))
    if (!plan.hideTasks) dueTasks.filter(t => !hid.includes(`t:${t.id}`) && !linked.has(String(t.id)) && !onEvent.has(String(t.id))).forEach(t => out.push({ key: `t:${t.id}`, kind: 'task', task: t, title: t.text, time: '', dur: 0, cls: 'ev-task' }))
    return out
  }, [items, events, dueTasks, allTasks, date, skips, plan.hideEvents, plan.hideTasks, plan.hidden])

  const anytime = entries.filter(x => !x.time)
  const timed = useMemo(() => entries.filter(x => x.time).sort((a, b) => toMin(a.time) - toMin(b.time)), [entries])
  const checked = x => x.task ? !!x.task.completed : isDone(x.key)
  const toggle = x => { if (x.task) onToggleTask(x.task); else setDone(x.key, !isDone(x.key)) }
  const doneCount = entries.filter(checked).length
  const pct = entries.length ? Math.round((doneCount / entries.length) * 100) : 0
  const nowMin = now.getHours() * 60 + now.getMinutes()

  const promote = x => {
    const it = x.it; if (!it.time) return
    onAddEvent({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, title: it.title, date, time: it.time, duration: it.dur || 30, kind: 'event' })
    if (it.repeat === 'none') remove(it.id); else setPlan(cur => ({ ...EMPTY, ...cur, skips: { ...(cur.skips || {}), [it.id]: [...((cur.skips || {})[it.id] || []), date] } }))
    setEditId('')
  }

  // ---- timeline geometry: blocks sit at their real time; overlapping ones share the width
  const laid = useMemo(() => {
    const arr = timed.map(x => { const s = toMin(x.time); return { x, s, e: s + Math.max(x.dur || 0, minMin) } })
    const out = []; let group = [], groupEnd = -1
    const flush = () => {
      const cols = []
      group.forEach(g => { let c = cols.findIndex(end => end <= g.s); if (c < 0) { c = cols.length; cols.push(0) } cols[c] = g.e; g.col = c })
      // each block uses its own column, then stretches right across any columns that are free beside it
      group.forEach(g => { g.cols = cols.length; let span = 1; for (let c = g.col + 1; c < cols.length; c++) { if (group.some(o => o !== g && o.col === c && o.s < g.e && g.s < o.e)) break; span++ } g.span = span })
      out.push(...group); group = []
    }
    arr.forEach(g => { if (group.length && g.s >= groupEnd) { flush(); groupEnd = -1 } group.push(g); groupEnd = Math.max(groupEnd, g.e) })
    if (group.length) flush()
    return out
  }, [timed, minMin])
  const first = laid.length ? laid[0].s : 8 * 60
  const last = laid.length ? Math.max(...laid.map(g => g.e)) : 18 * 60
  // The visible day follows your calendar's start/end of day, and stretches only if something falls outside it.
  const rs = tl.range === 'full' ? 0 : tl.range === 'custom' ? tl.start : dayStart
  const re = tl.range === 'full' ? 24 : tl.range === 'custom' ? Math.max(tl.end, tl.start + 1) : dayEnd
  const startMin = Math.max(0, Math.min(rs * 60, laid.length ? Math.floor((first - 45) / 60) * 60 : rs * 60))
  const endMin = Math.min(24 * 60, Math.max(re * 60, laid.length ? Math.ceil((last + 45) / 60) * 60 : re * 60))
  const totalPx = ((endMin - startMin) / 60) * HP
  const yOf = m => ((m - startMin) / 60) * HP
  const hours = Array.from({ length: (endMin - startMin) / 60 + 1 }, (_, i) => startMin / 60 + i)
  const zoomTo = hp => {
    const nh = clamp(Math.round(hp), 36, 160); const sc = scrollRef.current, g = gridRef.current
    if (!sc || !g) return setTl({ hp: nh })
    const center = startMin + ((sc.scrollTop + sc.clientHeight / 2 - g.offsetTop) / HP) * 60
    setTl({ hp: nh }); window.requestAnimationFrame(() => { sc.scrollTop = Math.max(0, g.offsetTop + ((center - startMin) / 60) * nh - sc.clientHeight / 2) })
  }
  const fitDay = () => { const sc = scrollRef.current; if (!sc) return; zoomTo(clamp((sc.clientHeight - 120) / ((endMin - startMin) / 60), 36, 160)); window.requestAnimationFrame(() => sc.scrollTo({ top: 0, behavior: 'smooth' })) }
  const jumpNow = () => { const sc = scrollRef.current, g = gridRef.current; if (sc && g) sc.scrollTo({ top: Math.max(0, g.offsetTop + yOf(clamp(nowMin, startMin, endMin)) - sc.clientHeight / 3), behavior: 'smooth' }) }
  const gaps = useMemo(() => { const out = []; let end = null; laid.forEach(g => { if (end != null && g.s - end >= 90) out.push({ from: end, len: g.s - end }); end = Math.max(end ?? 0, g.e) }); return out }, [laid])

  // ---- smart planning: find free time, place anytime things into it, move overdue things on, show how full the day is
  const findSlot = (busy, from, len, to) => {
    let cur = from; const b = [...busy].sort((x, y) => x.s - y.s)
    for (const i of b) { if (i.e <= cur) continue; if (cur + len <= i.s - 5) return cur; cur = Math.ceil(Math.max(cur, i.e + 10) / 15) * 15 }
    return cur + len <= to ? cur : null
  }
  const dayFrom = Math.ceil(Math.max(isToday ? nowMin + 5 : 0, rs * 60) / 15) * 15, dayTo = re * 60
  const planCandidates = anytime.filter(x => !checked(x) && x.kind !== 'event' && (x.kind === 'task' || x.it.repeat === 'none'))
  const [auto, setAuto] = useState(null)
  const buildAuto = (list = planCandidates) => {
    const busy = laid.map(g => ({ s: g.s, e: g.e })); const proposals = [], unplaced = []
    list.forEach(x => { const len = x.kind === 'plan' ? (x.it.dur || 30) : 30; const sl = findSlot(busy, dayFrom, len, dayTo); if (sl == null) unplaced.push(x); else { proposals.push({ x, s: sl, len }); busy.push({ s: sl, e: sl + len }) } })
    return { proposals, unplaced }
  }
  const applyAuto = a => {
    if (!a.proposals.length) { setAuto(null); return }
    const prev = plan
    setPlan(cur => { let its = [...(cur.items || [])]; a.proposals.forEach(p => { const t = minToTime(p.s); if (p.x.kind === 'plan') its = its.map(i => i.id === p.x.it.id ? { ...i, time: t, dur: p.len } : i); else its.push({ id: uid(), title: p.x.title.slice(0, 120), time: t, dur: p.len, repeat: 'none', date, color: '', taskId: p.x.task.id }) }); return { ...EMPTY, ...cur, items: its } })
    setAuto(null); setUndo({ label: `Scheduled ${a.proposals.length} item${a.proposals.length === 1 ? '' : 's'} into free time`, fn: () => setPlan(prev) })
  }
  const scheduleOne = x => { const a = buildAuto([x]); if (a.proposals.length) applyAuto(a); else setUndo({ label: 'No free slot left in this day', fn: null }) }
  const overdue = entries.filter(x => x.kind === 'plan' && x.it.repeat === 'none' && !checked(x) && (date < today || (isToday && x.time && toMin(x.time) + (x.dur || 0) < nowMin)))
  const moveOverdue = () => {
    const target = date < today ? today : addDays(today, 1); const ids = new Set(overdue.map(x => x.it.id)); const prev = plan
    setPlan(cur => ({ ...EMPTY, ...cur, items: (cur.items || []).map(i => ids.has(i.id) ? { ...i, date: target, ...(target === today ? { time: '' } : {}) } : i) }))
    setUndo({ label: `Moved ${ids.size} to ${target === today ? 'today' : 'tomorrow'}`, fn: () => setPlan(prev) })
  }
  const merged = useMemo(() => { const iv = laid.filter(g => g.x.dur).map(g => ({ s: g.s, e: g.s + g.x.dur })).sort((a, b) => a.s - b.s); const out = []; iv.forEach(i => { const l = out[out.length - 1]; if (l && i.s <= l.e) l.e = Math.max(l.e, i.e); else out.push({ ...i }) }); return out }, [laid])
  const plannedMin = merged.reduce((n, i) => n + (i.e - i.s), 0)
  const freeFrom = Math.min(dayTo, Math.max(rs * 60, isToday ? nowMin : 0))
  const freeMin = Math.max(0, dayTo - freeFrom - merged.reduce((n, i) => n + Math.max(0, Math.min(i.e, dayTo) - Math.max(i.s, freeFrom)), 0))
  const overlaps = laid.filter(g => g.cols > 1).length
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(date, i - 3))
  const dayCount = d => items.filter(it => happensOn(it, d) && !(skips[it.id] || []).includes(d)).length + events.filter(ev => ev.date === d).length

  // "Happening now" / "Up next" (today only)
  const open = isToday ? laid.filter(g => !checked(g.x)) : []
  const cur = open.find(g => g.x.dur && g.s <= nowMin && nowMin < g.s + g.x.dur)
  const nxt = !cur ? open.find(g => g.s > nowMin) : null
  const hero = cur || nxt
  useEffect(() => { const sc = scrollRef.current, g = gridRef.current; if (!sc || !g) return; sc.scrollTo({ top: isToday ? Math.max(0, g.offsetTop + yOf(Math.min(Math.max(nowMin, startMin), endMin)) - 150) : 0, behavior: 'smooth' }) }, [date]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- drag a block up or down to change its time (snaps to 15 minutes). Touch needs a short press first so scrolling still works.
  const [drag, setDrag] = useState(null)                  // { key, s } while a block is being moved
  const dragRef = useRef(null), suppressClick = useRef(false)
  useEffect(() => {
    if (!drag) return
    const stop = e => e.preventDefault()
    document.addEventListener('touchmove', stop, { passive: false })
    return () => document.removeEventListener('touchmove', stop)
  }, [!!drag]) // eslint-disable-line react-hooks/exhaustive-deps
  const startDrag = (e, g) => {
    if (e.button > 0 || e.target.closest('.t-check, .dpl-rmbtn, .dpl-rz') || !gridRef.current) return
    const r = gridRef.current.getBoundingClientRect(); const ppm = r.height / (endMin - startMin)
    const d = { id: e.pointerId, x: g.x, y0: e.clientY, s0: g.s, s: g.s, dur: g.e - g.s, ppm, grab: e.clientY - r.top - (g.s - startMin) * ppm, moved: false, active: e.pointerType !== 'touch', timer: 0 }
    dragRef.current = d
    if (!d.active) d.timer = window.setTimeout(() => { d.active = true; try { navigator.vibrate?.(8) } catch { /* optional */ } setDrag({ key: d.x.key, s: d.s0 }) }, 240)
    d.el = e.currentTarget
  }
  const moveDrag = e => {
    const d = dragRef.current; if (!d || e.pointerId !== d.id || !gridRef.current) return
    if (!d.active) { if (Math.abs(e.clientY - d.y0) > 8) { window.clearTimeout(d.timer); dragRef.current = null } return }   // finger moved before the hold: it's a scroll
    if (!d.moved && Math.abs(e.clientY - d.y0) < 7) return
    if (!d.moved) { try { d.el?.setPointerCapture(d.id) } catch { /* optional */ } }   // capture only once it is a real drag, so a plain click still reaches the buttons
    d.moved = true
    const r = gridRef.current.getBoundingClientRect()
    const raw = startMin + (e.clientY - r.top - d.grab) / d.ppm
    d.s = Math.min(endMin - d.dur, Math.max(startMin, Math.round(raw / 15) * 15))
    setDrag({ key: d.x.key, s: d.s })
    const sc = scrollRef.current
    if (sc) { const b = sc.getBoundingClientRect(); if (e.clientY < b.top + 34) sc.scrollTop -= 10; else if (e.clientY > b.bottom - 34) sc.scrollTop += 10 }
  }
  const endDrag = e => {
    const d = dragRef.current; if (!d || e.pointerId !== d.id) return
    window.clearTimeout(d.timer); dragRef.current = null
    if (d.moved) {
      if (d.s !== d.s0) { suppressClick.current = true; window.setTimeout(() => { suppressClick.current = false }, 0) }
      if (e.type !== 'pointercancel' && d.s !== d.s0) { const t = minToTime(d.s); if (d.x.kind === 'plan') update(d.x.it.id, { time: t }); else if (d.x.kind === 'event') onMoveEvent?.(d.x.ev.id, t) }
    }
    setDrag(null)
  }

  // ---- drag the bottom edge of a block to change its length (snaps to 5 minutes)
  const [rz, setRz] = useState(null); const rzRef = useRef(null)
  const startRz = (e, g) => {
    e.stopPropagation(); if (!gridRef.current) return
    const r = gridRef.current.getBoundingClientRect(); const d = { id: e.pointerId, y0: e.clientY, d0: g.e - g.s, dur: g.e - g.s, ppm: r.height / (endMin - startMin), x: g.x, moved: false }
    rzRef.current = d; setRz({ key: g.x.key, dur: d.d0 }); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* optional */ }
  }
  const moveRz = e => {
    const d = rzRef.current; if (!d || e.pointerId !== d.id) return
    d.moved = true; d.dur = clamp(Math.round((d.d0 + (e.clientY - d.y0) / d.ppm) / 5) * 5, 5, Math.max(5, Math.min(720, endMin - toMin(d.x.time)))); setRz({ key: d.x.key, dur: d.dur })
  }
  const endRz = e => {
    const d = rzRef.current; if (!d || e.pointerId !== d.id) return
    rzRef.current = null; suppressClick.current = true; window.setTimeout(() => { suppressClick.current = false }, 0)
    if (e.type !== 'pointercancel' && d.moved && d.dur !== d.d0) { if (d.x.kind === 'plan') update(d.x.it.id, { dur: d.dur }); else if (d.x.kind === 'event') onUpdateEvent?.(d.x.ev.id, { duration: d.dur }) }
    setRz(null)
  }

  const onGrid = e => {
    if (e.target.closest('.dpl-card, .dpl-ghost')) return
    const r = e.currentTarget.getBoundingClientRect(); if (!r.height) return
    const frac = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    const m = Math.min(endMin - 15, startMin + Math.round((frac * (endMin - startMin)) / 15) * 15)
    setEditId(''); setGhost({ min: m, text: '' })
  }
  const submitGhost = e => { e.preventDefault(); if (addItem(ghost.text, 'none', minToTime(ghost.min))) setGhost(null) }

  const tagOf = x => x.kind === 'event' ? <i className="dpl-tag">Calendar</i> : x.kind === 'task' ? <i className="dpl-tag">Task due</i> : x.task ? <i className="dpl-tag">Task</i> : x.it.repeat !== 'none' ? <i className="dpl-tag">{x.it.repeat === 'daily' ? 'Daily' : x.it.repeat === 'weekdays' ? 'Weekdays' : 'Weekly'}</i> : null
  const timeText = x => (x.time ? `${fmt12(x.time)}${x.dur ? ` – ${fmt12(minToTime(toMin(x.time) + x.dur))}` : ''}` : '')
  const bodyClick = x => suppressClick.current ? null : x.kind === 'event' ? setEditId(editId === x.key ? '' : x.key) : x.kind === 'task' ? setEditId(editId === x.key ? '' : x.key) : setEditId(editId === x.it.id ? '' : x.it.id)

  const card = (x, style, cls = '', g = null) => {
    const c = checked(x)
    return (
      <div key={x.key} title={x.dur || x.time ? `${x.title}${timeText(x) ? ` · ${timeText(x)}` : ''}` : x.title} className={`dpl-card ${x.kind} ${x.cls || ''} ${c ? 'done' : ''} ${editId && (editId === x.key || (x.kind === 'plan' && editId === x.it.id)) ? 'editing' : ''} ${cls}`} style={{ ...(x.color ? { '--k': x.color } : {}), ...style }} onClick={e => { if (e.target.closest('.t-check, .dpl-rmbtn, .dpl-sched, .dpl-rz, .dpl-body')) return; bodyClick(x) }} {...(g ? { onPointerDown: e => startDrag(e, g), onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag } : {})}>
        <button type="button" className={`t-check ${c ? 'on' : ''}`} aria-label={c ? 'Mark as not done' : 'Mark as done'} onClick={() => toggle(x)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 8.4l2.9 2.9 5.6-6.2" /></svg></button>
        <button type="button" className="dpl-body" onClick={() => bodyClick(x)}>
          <strong>{x.title}</strong>
          <span>{tagOf(x)}{timeText(x) && <em>{timeText(x)}{x.dur ? ` · ${durText(x.dur)}` : ''}</em>}</span>
        </button>
        {!x.time && x.kind !== 'event' && (x.kind === 'task' || x.it.repeat === 'none') && !c && <button type="button" className="dpl-sched" title="Put it in the next free time" onClick={e => { e.stopPropagation(); scheduleOne(x) }}>Schedule</button>}
        {g && x.kind !== 'task' && <span className="dpl-rz" aria-hidden="true" title="Drag to change length" onPointerDown={e => startRz(e, g)} onPointerMove={moveRz} onPointerUp={endRz} onPointerCancel={endRz} />}
        <button type="button" className="dpl-rmbtn" aria-label={`Remove or delete ${x.title}`} title="Remove or delete" onClick={e => { e.stopPropagation(); setEditId(''); setRmId(rmId === x.key ? '' : x.key) }}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg></button>
      </div>
    )
  }

  const rming = rmId ? entries.find(x => x.key === rmId) : null
  const checkedNow = entries.filter(x => !checked(x))
  const upcoming = [...checkedNow].sort((a, b) => (a.time ? toMin(a.time) : 9999) - (b.time ? toMin(b.time) : 9999))
  const editingEv = editId ? entries.find(x => x.kind === 'event' && x.key === editId) : null
  const editingTask = editId ? entries.find(x => x.kind === 'task' && x.key === editId) : null
  const editing = editId ? entries.find(x => x.kind === 'plan' && x.it.id === editId) : null
  const shortDate = new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
  const rel = date === today ? 'Today' : date === addDays(today, 1) ? 'Tomorrow' : date === addDays(today, -1) ? 'Yesterday' : ''
  const go = n => onDate?.(addDays(date, n))

  const ic = d => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
  const hdrBtns = <div className="dpl-hbtns">
    {onTalk && <button type="button" className="dpl-ib" aria-label="Talk to Peach" title="Talk to Peach" onClick={() => onTalk('myplan')}>{ic('M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z')}</button>}
    <button type="button" className="dpl-ib" aria-label={ui.mini ? 'Expand Peach plan' : 'Shrink to mini Peach plan'} title={ui.mini ? 'Expand' : 'Mini version'} onClick={() => setUi(u => ({ ...u, mini: !u.mini }))}>{ui.mini ? ic('M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5') : ic('M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5')}</button>
    {onClose && <button type="button" className="dpl-ib" aria-label="Close Peach plan" title="Close" onClick={onClose}>{ic('M7 7l10 10M17 7L7 17')}</button>}
  </div>
  const undoBar = undo && <div className="dpl-undo" role="status"><span>{undo.label}</span>{undo.fn && <button type="button" onClick={() => { undo.fn(); setUndo(null) }}>Undo</button>}<button type="button" className="dpl-x" aria-label="Dismiss" onClick={() => setUndo(null)}>×</button></div>

  if (ui.mini) {
    const shown = upcoming.slice(0, 4)
    return (
      <div className="dayplan peach mini" ref={rootRef} style={{ width: W, maxWidth: '100%' }}>
        <header className={`dpl-top ${floating ? 'movable' : ''}`} onPointerDown={moveStart} onDoubleClick={e => { if (floating && !e.target.closest('button')) pop.reset() }}>{grip}
          <div className="dpl-brand"><div><strong>{shortDate}</strong>{rel && <small>{rel}</small>}</div></div>
          <div className="dpl-ring" style={{ '--p': pct }} role="img" aria-label={`${doneCount} of ${entries.length} done`}><span>{pct}%</span></div>
          {hdrBtns}
        </header>
        {hero && <div className={`dpl-mini-now ${cur ? 'live' : ''}`}><span>{cur ? <><i className="dpl-pulse" />Now</> : `In ${leftText(hero.s - nowMin)}`}</span><strong>{hero.x.title}</strong>{cur && <small>{leftText(hero.s + hero.x.dur - nowMin)} left</small>}</div>}
        <div className="dpl-mini-list">
          {shown.map(x => <div key={x.key} className={`dpl-mini-row ${x.kind}`} style={x.color ? { '--k': x.color } : undefined}>
            <button type="button" className="t-check" aria-label="Mark as done" onClick={() => toggle(x)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.8 8.4l2.9 2.9 5.6-6.2" /></svg></button>
            <span className="dpl-mini-time">{x.time ? fmt12(x.time) : 'Anytime'}</span>
            <button type="button" className="dpl-mini-t" onClick={() => bodyClick(x)}><strong>{x.title}</strong></button>
          </div>)}
          {!shown.length && <p className="muted dpl-empty">{entries.length ? 'All done for today.' : 'A clear day.'}</p>}
          {upcoming.length > shown.length && <button type="button" className="dpl-link dpl-more" onClick={() => setUi(u => ({ ...u, mini: false }))}>+{upcoming.length - shown.length} more</button>}
        </div>
        <form className="dpl-add mini" onSubmit={add}><input value={text} onChange={e => setText(e.target.value)} placeholder="Add something…" aria-label="Add to your day" maxLength={160} /><button className="dpl-plus" disabled={!text.trim()} aria-label="Add">+</button></form>
        {undoBar}
      </div>
    )
  }

  const listItems = [...entries].sort((a, b) => (a.time ? toMin(a.time) : -1) - (b.time ? toMin(b.time) : -1))
  return (
    <div className={`dayplan peach tlk-${tl.look} tld-${tl.dens} tlf-${tl.fs} ${tl.lines ? '' : 'tl-nolines'} ${tl.times ? '' : 'tl-notimes'}`} ref={rootRef} style={{ width: W, maxWidth: '100%', ...(ui.h ? { height: Math.min(ui.h, window.innerHeight - 24), minHeight: 380 } : {}) }}>
      <span className="dpl-edge" onPointerDown={e => resizeStart(e, 'l')} onDoubleClick={() => sizeTo(380, 0)} title="Drag to resize. Double-click to reset." aria-hidden="true" />
      <span className="dpl-grip tl" onPointerDown={e => resizeStart(e, 'tl')} onDoubleClick={() => sizeTo(380, 0)} aria-hidden="true" />
      <span className="dpl-grip bl" onPointerDown={e => resizeStart(e, 'bl')} onDoubleClick={() => sizeTo(380, 0)} aria-hidden="true" />
      <header className={`dpl-top ${floating ? 'movable' : ''}`} onPointerDown={moveStart} onDoubleClick={e => { if (floating && !e.target.closest('button')) pop.reset() }}>{grip}
        <div className="dpl-brand"><div><strong><button type="button" className="dpl-todaylink" onClick={() => onDate?.(today)} title="Jump to today">{shortDate}</button></strong>{rel && <small>{rel}</small>}</div></div>
        <div className="dpl-ring" style={{ '--p': pct }} role="img" aria-label={`${doneCount} of ${entries.length} done`}><span>{pct}%</span></div>
        {hdrBtns}
      </header>

      <div className="dpl-weekbar"><button type="button" className="dpl-arrow" aria-label="Previous day" onClick={() => go(-1)}>‹</button><div className="dpl-week" role="group" aria-label="Days">{weekDays.map(d => { const n = dayCount(d); const dt = new Date(`${d}T12:00:00`); return <button type="button" key={d} className={`dpl-wd ${d === date ? 'on' : ''} ${d === today ? 'today' : ''}`} onClick={() => onDate?.(d)} aria-label={dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} aria-pressed={d === date}><small>{dt.toLocaleDateString(undefined, { weekday: 'narrow' })}</small><b>{dt.getDate()}</b><i className={n ? 'has' : ''} /></button> })}</div><button type="button" className="dpl-arrow" aria-label="Next day" onClick={() => go(1)}>›</button></div>
      <div className="dpl-nextbar">
        {date === today ? <button type="button" className="dpl-next primary" onClick={() => onDate?.(addDays(today, 1))}>Plan tomorrow →</button> : <button type="button" className="dpl-next" onClick={() => onDate?.(today)}>← Back to today</button>}
        {date === today && entries.some(x => x.kind === 'plan' && !isDone(x.key) && (!x.it.repeat || x.it.repeat === 'none')) && <button type="button" className="dpl-next" onClick={() => { entries.filter(x => x.kind === 'plan' && !isDone(x.key) && (!x.it.repeat || x.it.repeat === 'none')).forEach(x => update(x.it.id, { date: addDays(date, 1) })); setUndo({ label: 'Moved unfinished items to tomorrow', fn: null }) }}>Move unfinished to tomorrow</button>}
      </div>

      <div className="dpl-tabs">
        <div className="dpl-seg2" role="tablist" aria-label="View">{[['timeline', 'Timeline'], ['list', 'List']].map(([v, l]) => <button type="button" role="tab" aria-selected={tl.view === v} key={v} className={tl.view === v ? 'on' : ''} onClick={() => setTl({ view: v })}>{l}</button>)}</div>
        <div className="dpl-tools">
          {tl.view === 'timeline' && <>
            <button type="button" className="dpl-ib sm" aria-label="Zoom out" title="Zoom out" disabled={HP <= 36} onClick={() => zoomTo(HP * 0.8)}>{ic('M7 12h10')}</button>
            <button type="button" className="dpl-ib sm" aria-label="Zoom in" title="Zoom in" disabled={HP >= 160} onClick={() => zoomTo(HP * 1.25)}>{ic('M12 7v10M7 12h10')}</button>
            <button type="button" className="dpl-ib sm" aria-label="Fit the day on screen" title="Fit the whole day" onClick={fitDay}>{ic('M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4')}</button>
            {isToday && <button type="button" className="dpl-pill" onClick={jumpNow} title="Scroll to the current time">Now</button>}
          </>}
          <button type="button" className={`dpl-ib ${tlOpen ? 'on' : ''}`} aria-label="View settings" aria-expanded={tlOpen} title="View settings" onClick={() => { setRmId(''); setTlOpen(o => !o) }}>{ic('M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4')}</button>
        </div>
      </div>
      <div className="dpl-scroll" ref={scrollRef}>
      {(entries.length > 0 || isToday) && <p className="dpl-sumline"><b>{plannedMin ? leftText(plannedMin) : '0 min'}</b> planned · <b>{leftText(freeMin)}</b> {isToday ? 'free left' : 'free'}{overlaps > 0 ? <span className="warn"> · {overlaps} overlapping</span> : null}</p>}
      {(planCandidates.length > 0 || overdue.length > 0) && <div className="dpl-smart">{planCandidates.length > 0 && <button type="button" className="dpl-act" onClick={() => setAuto(buildAuto())}>Plan my day<small>{planCandidates.length} to place</small></button>}{overdue.length > 0 && <button type="button" className="dpl-act" onClick={moveOverdue}>Move {overdue.length} unfinished<small>to {date < today ? 'today' : 'tomorrow'}</small></button>}</div>}
      {hero && <div className={`dpl-hero ${cur ? 'live' : ''} ${hero.x.kind} ${hero.x.cls || ''}`} style={hero.x.color ? { '--k': hero.x.color } : undefined}>
        <div className="dpl-hero-text">
          <span className="dpl-hero-label">{cur ? <><i className="dpl-pulse" />Happening now</> : `Up next · in ${leftText(hero.s - nowMin)}`}</span>
          <strong>{hero.x.title}</strong>
          <small>{timeText(hero.x)}{hero.x.dur ? ` · ${durText(hero.x.dur)}` : ''}{cur ? ` · ${leftText(hero.s + hero.x.dur - nowMin)} left` : ''}</small>
          {cur && <div className="dpl-hero-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(((nowMin - hero.s) / hero.x.dur) * 100)}><i style={{ width: `${Math.min(100, ((nowMin - hero.s) / hero.x.dur) * 100)}%` }} /></div>}
        </div>
        <button type="button" className="dpl-hero-btn" onClick={() => toggle(hero.x)}>Mark done</button>
      </div>}

      {!text && !entries.length && <div className="dpl-quick" aria-label="Quick ideas">{QUICK.map(q => <button type="button" key={q} onClick={() => setText(q)}>{q.replace(/\s\d.*$/, '')}</button>)}</div>}

      {tl.view === 'timeline' && anytime.length > 0 && <section className="dpl-section"><h3>Anytime <small>{anytime.filter(checked).length}/{anytime.length}</small></h3><div className="dpl-anytime">{anytime.map(x => card(x, undefined, 'row'))}</div></section>}

      {tl.view === 'timeline' && <section className="dpl-section">
        {!timed.length && <p className="dpl-hint">Tap an empty spot on the timeline to add something.</p>}
        <div className="dpl-grid" ref={gridRef} style={{ height: totalPx }} onClick={onGrid} role="group" aria-label="Day timeline">
          {hours.map(h => <div className={`dpl-hour ${isToday && Math.abs(nowMin - h * 60) < 20 ? 'under-now' : ''}`} key={h} style={{ top: yOf(h * 60) }}>{h < 24 && <span>{hourLabel(h)}</span>}</div>)}
          {isToday && nowMin > startMin && <div className="dpl-past" style={{ height: yOf(Math.min(nowMin, endMin)) }} />}
          {HP >= 84 && hours.filter(h => h < 24 && h * 60 + 30 < endMin).map(h => <div className="dpl-half" key={`hf${h}`} style={{ top: yOf(h * 60 + 30) }} />)}
          {isToday && nowMin >= startMin && nowMin <= endMin && <div className="dpl-now" style={{ top: yOf(nowMin) }}><span>{`${Math.floor(nowMin / 60) % 12 || 12}:${String(nowMin % 60).padStart(2, '0')}`}</span><i /></div>}
          <div className="dpl-lane">
            {tl.free && gaps.map(g => <div className="dpl-free" key={g.from} style={{ top: yOf(g.from) + (g.len / 60) * HP / 2 - 10 }}>Free · {durText(g.len)}</div>)}
            {laid.map(g => { const dg = drag && drag.key === g.x.key; const rg = rz && rz.key === g.x.key; const len = rg ? Math.max(rz.dur, minMin) : g.e - g.s; const gx = dg ? { ...g.x, time: minToTime(drag.s) } : rg ? { ...g.x, dur: rz.dur } : g.x; const hpx = Math.max(MINPX, (len / 60) * HP - 3); return card(gx, { top: yOf(dg ? drag.s : g.s) + 1, height: hpx, left: `${(g.col / g.cols) * 100}%`, width: `calc(${(100 * (g.span || 1)) / g.cols}% - 4px)` }, `block ${g.cols > 1 ? 'multi' : ''} ${g.cols >= 3 ? 'narrow' : ''} ${hpx < 56 ? 'tight' : ''} ${hpx < 44 ? 'tiny' : ''} ${dg ? 'dragging' : ''} ${rg ? 'rzing' : ''}`, g) })}
            {ghost && <form className="dpl-ghost" style={{ top: yOf(ghost.min) + 1 }} onSubmit={submitGhost}>
              <span>{fmt12(minToTime(ghost.min))}</span>
              <input autoFocus value={ghost.text} onChange={e => setGhost({ ...ghost, text: e.target.value })} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setGhost(null) } }} placeholder="What's happening? e.g. “gym 1h”" maxLength={160} aria-label="New item" />
              <button className="primary-button" disabled={!ghost.text.trim()}>Add</button>
              <button type="button" className="dpl-x" aria-label="Cancel" onClick={() => setGhost(null)}>×</button>
            </form>}
          </div>
        </div>
      </section>}

      {tl.view === 'list' && <section className="dpl-section"><div className="dpl-anytime">{listItems.map(x => card(x, undefined, 'row'))}</div></section>}

      {!entries.length && !ghost && <p className="muted dpl-empty">A clear day. Type above, or tap the timeline.{onTalk && <> Or <button type="button" className="dpl-link" onClick={() => onTalk('plan', date)}>ask Peach to plan it</button>.</>}</p>}
      <div className="dpl-foot">
        {hiddenToday.length > 0 && <p className="muted dpl-note">{hiddenToday.length} hidden for this day. <button type="button" className="dpl-link" onClick={unhideAll}>Show</button></p>}
        <p className="muted dpl-note">Plan items stay here, not on the calendar. Open one to add it there.</p>
      </div>
      </div>
      <form className="dpl-add" onSubmit={add}>
        <input value={text} onChange={e => setText(e.target.value)} placeholder="Add something…  “shower 7:30am 15m”" aria-label="Add to your day" maxLength={160} />
        <button className="dpl-plus" disabled={!text.trim()} aria-label="Add">+</button>
        {text.trim() && <Select aria-label="Repeat" className="dpl-rep" value={repeat} onChange={e => setRepeat(e.target.value)}>{REPEATS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
      </form>
      {/* the edit sheets sit outside the scrolling timeline so they stay put when it is scrolled */}
      {editingTask && (() => {
        const t = editingTask.task
        return <><div className="dpl-scrim" onClick={() => setEditId('')} /><div className="dpl-sheet dpl-edsheet" role="dialog" aria-label="Edit task" ref={editorRef}>
          <div className="dpl-ed-top"><span className="dpl-sheet-kind">Task</span><button type="button" className="dpl-x" aria-label="Close" onClick={() => setEditId('')}>×</button></div>
          <TitleField key={t.id} value={t.text} onCommit={v => onEditTask?.(t.id, { title: v })} />
          <div className="dpl-ed-block"><b>Due</b><div className="dpl-chips">{[[date, date === today ? 'Today' : 'This day'], [addDays(date, 1), 'Next day'], [addDays(date, 2), 'In 2 days'], [addDays(date, 7), 'Next week']].map(([d, l]) => <button type="button" key={l} className={`dpl-chip-btn ${t.due === d ? 'on' : ''}`} onClick={() => { onEditTask?.(t.id, { due: d }); setEditId('') }}>{l}</button>)}<button type="button" className="dpl-chip-btn" onClick={() => { onEditTask?.(t.id, { due: '' }); setEditId('') }}>No date</button></div></div>
          <div className="dpl-ed-block"><b>Actions</b><div className="dpl-chips more">
            <button type="button" className="dpl-chip-btn" onClick={() => onOpenTask(t.id)}>Open in Tasks</button>
            <button type="button" className="dpl-chip-btn" onClick={() => { onToggleTask(t); setEditId('') }}>{t.completed ? 'Mark not done' : 'Mark done'}</button>
          </div></div>
          <div className="dpl-ed-foot">
            <button type="button" className="dpl-del" onClick={() => { delTask(editingTask); setEditId('') }}>Delete</button>
            <button type="button" className="dpl-done" onClick={() => setEditId('')}>Done</button>
          </div>
        </div></>
      })()}

      {(editingEv || editing) && (() => {
        const isEv = !!editingEv; const o = isEv ? editingEv.ev : editing.it
        const set = pt => isEv ? onUpdateEvent?.(o.id, pt) : update(o.id, pt)
        const lens = isEv ? [15, 30, 45, 60, 90, 120, 180] : [0, 15, 30, 45, 60, 90, 120, 180]
        const len = isEv ? (o.duration || 60) : (o.dur || 0)
        const lenKey = isEv ? 'duration' : 'dur'
        const col = isEv ? '' : o.color
        return <><div className="dpl-scrim" onClick={() => setEditId('')} /><div className="dpl-sheet dpl-edsheet" role="dialog" aria-label={isEv ? 'Edit calendar event' : 'Edit plan item'} style={col ? { '--k': col } : undefined} ref={editorRef}>
          <span className="dpl-sheet-grab" aria-hidden="true" />
          <div className="dpl-ed-top"><span className="dpl-sheet-kind">{isEv ? 'Calendar event' : o.taskId ? 'Task block' : 'Peach plan item'}</span><button type="button" className="dpl-x" aria-label="Close" onClick={() => setEditId('')}>×</button></div>
          <TitleField key={o.id} value={o.title} onCommit={t => set({ title: t })} />
          <div className="dpl-ed-block"><b>Starts</b>{o.time ? <div className="dpl-ed-time"><TimeSelect value={o.time} onChange={t => set({ time: t })} label="Start" />{!isEv && <button type="button" className="dpl-chip-btn" onClick={() => set({ time: '' })}>Anytime</button>}</div> : <button type="button" className="dpl-chip-btn on" onClick={() => set({ time: minToTime(Math.max(0, Math.ceil((isToday ? nowMin : 9 * 60) / 15) * 15)) })}>Set a time</button>}</div>
          {o.time && <div className="dpl-ed-block"><b>Length</b><div className="dpl-chips">{lens.map(v => <button type="button" key={v} className={`dpl-chip-btn ${len === v ? 'on' : ''}`} onClick={() => set({ [lenKey]: v })}>{v ? durText(v) : 'None'}</button>)}{!lens.includes(len) && <button type="button" className="dpl-chip-btn on">{durText(len)}</button>}</div></div>}
          {!isEv && <div className="dpl-ed-block"><b>Repeats</b><div className="dpl-chips">{REPEATS.map(([v, l]) => <button type="button" key={v} className={`dpl-chip-btn ${(o.repeat || 'none') === v ? 'on' : ''}`} onClick={() => set({ repeat: v, date: v === 'none' ? date : o.date })}>{l}</button>)}</div></div>}
          {!isEv && <div className="dpl-ed-block"><b>Color</b><div className="dpl-swatches" role="radiogroup" aria-label="Color"><button type="button" role="radio" aria-checked={!o.color} className={`dpl-none ${!o.color ? 'on' : ''}`} onClick={() => set({ color: '' })} aria-label="Default color">∅</button>{CATEGORY_COLORS.map(c => <button type="button" key={c} role="radio" aria-checked={o.color === c} className={o.color === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => set({ color: c })} />)}</div></div>}
          <div className="dpl-ed-block"><b>Actions</b><div className="dpl-chips more">
            {isEv ? <button type="button" className="dpl-chip-btn" onClick={() => onOpenEvent(o)}>Open in calendar</button>
              : <>{o.time && <button type="button" className="dpl-chip-btn" onClick={() => promote(editing)}>Add to calendar</button>}{o.repeat === 'none' || !o.repeat ? <button type="button" className="dpl-chip-btn" onClick={() => { update(o.id, { date: addDays(date, 1) }); setEditId('') }}>Move to tomorrow</button> : <button type="button" className="dpl-chip-btn" onClick={() => { patch({ skips: { ...skips, [o.id]: [...(skips[o.id] || []), date] } }); setEditId('') }}>Skip this day</button>}</>}
            {!isEv && !o.taskId && onMakeTask && <button type="button" className="dpl-chip-btn" onClick={async () => { const id = await onMakeTask(o.title, date); if (id) update(o.id, { taskId: id }) }}>Also add to Tasks</button>}
          </div></div>
          <div className="dpl-ed-foot">
            <button type="button" className="dpl-del" onClick={() => { if (isEv) { delEvent(editingEv); setEditId('') } else remove(o.id) }}>{isEv ? 'Delete event' : o.repeat && o.repeat !== 'none' ? 'Delete routine' : 'Delete'}</button>
            <button type="button" className="dpl-done" onClick={() => setEditId('')}>Done</button>
          </div>
        </div></>
      })()}

      {rming && <><div className="dpl-scrim" onClick={() => setRmId('')} /><div className="dpl-sheet" role="dialog" aria-label="Remove or delete">
        <span className="dpl-sheet-grab" aria-hidden="true" />
        <div><span className="dpl-sheet-kind">{rming.kind === 'event' ? 'Calendar event' : rming.kind === 'task' ? 'Task' : 'Peach plan item'}</span><strong className="dpl-rm-title">{rming.title}</strong></div>
        <div className="dpl-sheet-actions">
          {rming.kind !== 'plan' && <button type="button" className="dpl-sbtn" onClick={() => hide(rming)}>Remove from this plan<small>Only hides it here for today</small></button>}
          {rming.kind === 'plan' && rming.it.repeat !== 'none' && <button type="button" className="dpl-sbtn" onClick={() => skipDay(rming)}>Skip this day<small>The routine stays on other days</small></button>}
          <button type="button" className="dpl-sbtn danger" onClick={() => rming.kind === 'event' ? delEvent(rming) : rming.kind === 'task' ? delTask(rming) : delPlan(rming)}>{rming.kind === 'event' ? 'Delete event' : rming.kind === 'task' ? 'Delete task' : rming.it.repeat !== 'none' ? 'Delete routine' : 'Delete'}<small>{rming.kind === 'event' ? 'Removes it from your calendar' : rming.kind === 'task' ? 'Moves it to Recently deleted' : 'You can undo right after'}</small></button>
          <button type="button" className="dpl-sbtn quiet" onClick={() => setRmId('')}>Cancel</button>
        </div>
      </div></>}
      {tlOpen && <><div className="dpl-scrim" onClick={() => setTlOpen(false)} /><div className="dpl-sheet" role="dialog" aria-label="View settings">
        <span className="dpl-sheet-grab" aria-hidden="true" />
        <strong className="dpl-rm-title">View settings</strong>
        <div className="dpl-opt"><b>Show</b><div className="dpl-seg"><button type="button" aria-pressed={!plan.hideEvents} className={!plan.hideEvents ? 'on' : ''} onClick={() => patch({ hideEvents: !plan.hideEvents })}>Calendar events</button><button type="button" aria-pressed={!plan.hideTasks} className={!plan.hideTasks ? 'on' : ''} onClick={() => patch({ hideTasks: !plan.hideTasks })}>Tasks due</button></div></div>
        <div className="dpl-opt"><b>Window size</b><div className="dpl-seg">{[['Small', 310, 520], ['Medium', 380, 0], ['Large', 520, 780]].map(([l, w, h]) => <button type="button" key={l} className={ui.w === w && (ui.h || 0) === h ? 'on' : ''} onClick={() => sizeTo(w, h)}>{l}</button>)}<button type="button" onClick={() => { setTlOpen(false); setUi(u => ({ ...u, mini: true })) }}>Mini</button></div></div>
        {[['Blocks', 'look', [['soft', 'Soft'], ['solid', 'Solid'], ['outline', 'Outline']]], ['Density', 'dens', [['cozy', 'Cozy'], ['compact', 'Compact']]], ['Text size', 'fs', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]], ['Day range', 'range', [['auto', 'Calendar'], ['full', '24 hours'], ['custom', 'Custom']]]].map(([label, key, opts]) => <div className="dpl-opt" key={key}><b>{label}</b><div className="dpl-seg" role="radiogroup" aria-label={label}>{opts.map(([v, l]) => <button type="button" role="radio" aria-checked={tl[key] === v} key={v} className={tl[key] === v ? 'on' : ''} onClick={() => setTl({ [key]: v })}>{l}</button>)}</div></div>)}
        {tl.range === 'custom' && <div className="dpl-opt"><b>From / to</b><div className="dpl-seg-sel"><Select aria-label="Start hour" value={tl.start} onChange={e => setTl({ start: Number(e.target.value), end: Math.max(tl.end, Number(e.target.value) + 1) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</Select><Select aria-label="End hour" value={Math.max(tl.end, tl.start + 1)} onChange={e => setTl({ end: Number(e.target.value) })}>{Array.from({ length: 24 - tl.start }, (_, i) => tl.start + 1 + i).map(h => <option key={h} value={h}>{hourLabel(h)}</option>)}</Select></div></div>}
        <div className="dpl-opt"><b>Timeline shows</b><div className="dpl-seg">{[['lines', 'Hour lines'], ['free', 'Free time'], ['times', 'Times']].map(([k, l]) => <button type="button" key={k} aria-pressed={tl[k]} className={tl[k] ? 'on' : ''} onClick={() => setTl({ [k]: !tl[k] })}>{l}</button>)}</div></div>
        <div className="dpl-sheet-actions row"><button type="button" className="dpl-sbtn quiet" onClick={() => setTlState(t => ({ ...TL0, view: t.view }))}>Reset look</button><button type="button" className="dpl-sbtn primary" onClick={() => setTlOpen(false)}>Done</button></div>
      </div></>}
      {auto && <><div className="dpl-scrim" onClick={() => setAuto(null)} /><div className="dpl-sheet" role="dialog" aria-label="Plan my day">
        <span className="dpl-sheet-grab" aria-hidden="true" />
        <strong className="dpl-rm-title">Here is a plan for your free time</strong>
        <ul className="dpl-auto">{[...auto.proposals].sort((a, b) => a.s - b.s).map(p => <li key={p.x.key}><b>{fmt12(minToTime(p.s))}</b><span>{p.x.title}</span><small>{durText(p.len)}</small></li>)}{auto.unplaced.map(x => <li key={x.key} className="no"><b>—</b><span>{x.title}</span><small>no room today</small></li>)}</ul>
        <div className="dpl-sheet-actions row"><button type="button" className="dpl-sbtn quiet" onClick={() => setAuto(null)}>Cancel</button><button type="button" className="dpl-sbtn primary" disabled={!auto.proposals.length} onClick={() => applyAuto(auto)}>Add to my day</button></div>
      </div></>}
      {undoBar}
    </div>
  )
}
