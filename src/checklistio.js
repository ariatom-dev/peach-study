// Checklist import and export. A checklist is a plain-text outline that keeps its structure:
// tasks, sub-checklists, notes, dates, priorities, tags, lists and repeats.
//
//   # Biochem week 5                      a heading is just a label; it only becomes a list if "Use headings as lists" is ticked
//   - [ ] Read chapter 7 | due 2026-11-10 | !high | #bio | repeat weekly | morning
//     - [ ] Skim the headings             indented items are subtasks (sub-checklist)
//     - [x] Make flashcards
//       - [ ] Glycolysis                  a third level is flattened into the subtask text
//     > A note about this task            "> ", "note:" or any indented plain line is a note
//   - [x] Email professor tomorrow        natural dates, !priority, #tags and @List work in the title too
//
// JSON works too: { "checklists": [ { "title": "List", "items": [ { "text": "…", "done": false, "due": "2026-11-10",
//   "priority": "high", "tags": ["bio"], "notes": "…", "repeat": "weekly", "part": "morning", "subtasks": ["a", { "text": "b", "done": true }] } ] } ] }
import { parseQuick } from './lib.js'
import { parseDate } from './calio.js'

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const BULLET = /^(\s*)(?:[-*+•]|\d+[.)])\s+(?:\[( |x|X|✓|✔)?\]\s*)?(.*)$/
const PRI = ['urgent', 'high', 'normal', 'low']
const REPEAT = ['daily', 'weekdays', 'weekly', 'monthly']
const PARTS = ['morning', 'afternoon', 'evening']
const indentOf = s => s.replace(/\t/g, '  ').length

export function looksLikeChecklist(text, name = '') {
  const t = String(text || '')
  if (!t.trim()) return false
  if (/\.(ics|csv)$/i.test(name)) return false
  if (/^\s*[{[]/.test(t)) { try { const j = JSON.parse(t); return !!(j && (j.checklists || j.tasks || (Array.isArray(j) && j[0] && (j[0].text || j[0].items)))) } catch { return false } }
  return /^\s*(?:[-*+•]|\d+[.)])\s+\[[ xX✓✔]?\]/m.test(t) || (/\.(md|markdown)$/i.test(name) && /^\s*[-*+]\s+\S/m.test(t))
}

function blank(list) { return { text: '', done: false, due: '', priority: 'normal', tags: [], list: list || '', part: '', repeat: 'none', notes: '', subtasks: [] } }

function applyFields(item, raw) {
  const q = parseQuick(raw.split('|')[0].trim())
  item.text = q.title || raw.split('|')[0].trim()
  if (q.due) item.due = q.due
  if (q.priority && q.priority !== 'normal') item.priority = q.priority
  if (q.tags.length) item.tags = [...new Set([...item.tags, ...q.tags])]
  if (q.list) item.list = q.list
  raw.split('|').slice(1).forEach(seg => {
    const s = seg.trim(); const low = s.toLowerCase(); let m
    if (!s) return
    if ((m = /^(?:due|by|on)\s+(.+)$/i.exec(s))) { const d = parseDate(m[1]); if (d) item.due = d; else { const p = parseQuick(m[1]); if (p.due) item.due = p.due } }
    else if (parseDate(s)) item.due = parseDate(s)
    else if ((m = /^(?:repeat|every)\s+(\w+)/i.exec(s)) && REPEAT.includes(m[1].toLowerCase())) item.repeat = m[1].toLowerCase()
    else if (REPEAT.includes(low)) item.repeat = low
    else if (PARTS.includes(low)) item.part = low
    else if ((m = /^(?:priority\s+)?!?(urgent|high|normal|low)$/i.exec(s))) item.priority = m[1].toLowerCase()
    else if ((m = /^notes?:\s*(.*)$/i.exec(s))) item.notes = [item.notes, m[1]].filter(Boolean).join('\n')
    else {
      const t = s.replace(/(^|\s)#([\w-]+)/g, (_, sp, tag) => { item.tags.push(tag); return sp }).replace(/(^|\s)@([\w-]+)/g, (_, sp, l) => { item.list = l; return sp }).trim()
      if (t) item.notes = [item.notes, t].filter(Boolean).join('\n')
    }
  })
  item.tags = [...new Set(item.tags)]
}

function fromJson(text, opts = {}) {
  let j; try { j = JSON.parse(text) } catch { return [] }
  const lists = Array.isArray(j) ? [{ items: j }] : j.checklists || (j.tasks ? [{ items: j.tasks }] : [])
  const out = []
  lists.forEach(L => (L.items || L.tasks || []).forEach(x => {
    const it = blank(opts.headingsAsLists ? (x.list || L.title || L.name || '') : '')
    it.text = String(x.text || x.title || '').trim(); if (!it.text) return
    it.done = !!(x.done || x.completed); it.due = parseDate(x.due) || ''
    it.priority = PRI.includes(x.priority) ? x.priority : 'normal'; it.tags = Array.isArray(x.tags) ? x.tags.map(t => String(t).replace(/^#/, '')) : []
    it.notes = String(x.notes || x.note || ''); it.repeat = REPEAT.includes(x.repeat) ? x.repeat : 'none'; it.part = PARTS.includes(x.part) ? x.part : ''
    it.subtasks = (Array.isArray(x.subtasks) ? x.subtasks : Array.isArray(x.items) ? x.items : []).map(s => typeof s === 'string' ? { id: uid(), text: s, done: false } : { id: uid(), text: String(s.text || s.title || '').trim(), done: !!(s.done || s.completed) }).filter(s => s.text)
    out.push(it)
  }))
  return out
}

export function parseChecklist(text, opts = {}) {
  const t = String(text || '').trim()
  if (/^[{[]/.test(t)) return fromJson(t, opts)
  const items = []; let list = ''; let cur = null; let last = null; let base = null; const stack = []
  const addNote = (n, ni) => {
    if (!cur || !n) return
    // A note indented deeper than the subtask above it belongs to that subtask; otherwise it belongs to the task.
    const line = last && last.sub && ni > last.ind ? `${last.sub.text}: ${n}` : n
    cur.notes = [cur.notes, line].filter(Boolean).join('\n')
  }
  t.split(/\r?\n/).forEach(rawLine => {
    if (!rawLine.trim()) return
    let m
    if ((m = /^\s{0,3}#{1,6}\s+(.*)$/.exec(rawLine))) { list = opts.headingsAsLists ? m[1].trim() : ''; cur = null; last = null; base = null; stack.length = 0; return }
    if ((m = BULLET.exec(rawLine))) {
      const ind = indentOf(m[1]); const done = /x|✓|✔/i.test(m[2] || ''); const body = m[3].trim()
      if (!body) return
      if (base === null) base = ind
      if (!cur || ind <= base) {
        const it = blank(list); applyFields(it, body); it.done = done
        if (!it.text) return
        items.push(it); cur = it; last = { task: it }; stack.length = 0; stack.push({ ind, text: it.text })
        return
      }
      while (stack.length > 1 && stack[stack.length - 1].ind >= ind) stack.pop()
      const path = stack.slice(1).map(s => s.text)
      const label = body.split('|')[0].trim()
      const sub = { id: uid(), text: [...path, label].join(' › '), done }
      cur.subtasks.push(sub); last = { sub, ind }; stack.push({ ind, text: label })
      return
    }
    const note = /^\s*(?:>\s?|notes?:\s*)(.*)$/i.exec(rawLine)
    if (note) { addNote(note[1].trim(), indentOf(rawLine.match(/^\s*/)[0])); return }
    if (cur && indentOf(rawLine.match(/^\s*/)[0]) > base) addNote(rawLine.trim(), indentOf(rawLine.match(/^\s*/)[0]))
  })
  return items
}

export const checklistTemplate = () => [
  '# Biochem week 5',
  '- [ ] Read chapter 7 | due 2026-11-10 | !high | #bio | repeat weekly | morning',
  '  - [ ] Skim the headings',
  '  - [x] Make flashcards',
  '    - [ ] Glycolysis',
  '  > Chapter 7 covers glycolysis and the citric acid cycle.',
  '- [ ] Email professor tomorrow !urgent #admin',
  '- [x] Buy index cards',
  '',
  '# Lab',
  '- [ ] Finish lab report by friday',
  '  note: Ask about the control group.',
].join('\n')

export function tasksToChecklist(tasks, meta, normMeta) {
  const byList = {}
  tasks.forEach(t => { const m = normMeta(meta[String(t.id)]); if (m.trashed) return; (byList[m.list] = byList[m.list] || []).push({ t, m }) })
  const lines = []
  Object.keys(byList).sort().forEach(L => {
    lines.push(`# ${L}`)
    byList[L].forEach(({ t, m }) => {
      const bits = [t.text]
      if (m.due) bits.push(`due ${m.due}`)
      if (m.priority !== 'normal') bits.push(`!${m.priority}`)
      if (m.tags.length) bits.push(m.tags.map(x => `#${x}`).join(' '))
      if (m.repeat !== 'none') bits.push(`repeat ${m.repeat}`)
      if (m.part) bits.push(m.part)
      lines.push(`- [${t.completed ? 'x' : ' '}] ${bits.join(' | ')}`)
      m.subtasks.forEach(s => lines.push(`  - [${s.done ? 'x' : ' '}] ${s.text}`))
      if (m.notes) m.notes.split('\n').forEach(n => lines.push(`  > ${n}`))
    })
    lines.push('')
  })
  return lines.join('\n')
}
