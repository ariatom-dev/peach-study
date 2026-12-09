import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import ImportLog, { addImportLog } from './ImportLog.jsx'
import { calTemplate, exportCsv, exportIcs, exportJson, newOnes, parseAny, toEvents } from './calio.js'
import { download } from './deckio.js'
import { checklistTemplate, looksLikeChecklist, parseChecklist, tasksToChecklist } from './checklistio.js'
import { normMeta } from './lib.js'

// Import events from a file (.ics, .csv, .json) or pasted lines, preview them, skip duplicates, then add.
export default function CalendarImport({ open, onClose, events, setEvents, labels, onToast, onImportTasks, tasks = [], taskMeta = {} }) {
  const [text, setText] = useState(''); const [name, setName] = useState('')
  const file = useRef(null)
  const [choice, setChoice] = useState(null)
  const [asLists, setAsLists] = useState(false)
  const [err, setErr] = useState(''); const [over, setOver] = useState(false)
  if (!open) return null
  const kind = choice || (looksLikeChecklist(text, name) ? 'checklist' : 'events')
  const items = kind === 'checklist' ? parseChecklist(text, { headingsAsLists: asLists }) : []
  const subCount = items.reduce((n, i) => n + i.subtasks.length, 0)
  const parsed = kind === 'events' ? parseAny(text, name) : []; const fresh = newOnes(parsed, events); const skipped = parsed.length - fresh.length
  const readFile = async f => { if (!f) return; setErr(''); try { const t = await f.text(); if (!t.trim()) { setErr('That file looks empty.'); return } setName(f.name); setText(t) } catch { setErr('I could not read that file. Try another one, or paste its contents below.') } }
  const pick = async e => { const f = e.target.files?.[0]; await readFile(f); e.target.value = '' }
  const add = () => { if (!fresh.length) return; const iid = `imp-${Date.now()}`; addImportLog({ id: iid, at: Date.now(), name: name || 'Pasted events', count: fresh.length }); setEvents(cur => [...cur, ...toEvents(fresh, labels).map(e => ({ ...e, importId: iid }))]); onToast?.(`${fresh.length} event${fresh.length === 1 ? '' : 's'} added to your calendar.`); setText(''); setName(''); onClose() }
  const addTasks = async () => { if (!items.length || !onImportTasks) return; const n = await onImportTasks(items); onToast?.(`${n} task${n === 1 ? '' : 's'} added${subCount ? `, with ${subCount} subtask${subCount === 1 ? '' : 's'}` : ''}.`); setText(''); setName(''); setChoice(null); onClose() }
  return createPortal(
    <div className="ci-modal-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className="ci-modal" role="dialog" aria-label="Import calendar or checklist">
        <div className="ci-modal-head"><strong>Import or export</strong><button type="button" className="quiet-button" onClick={onClose} aria-label="Close">✕</button></div>
        <div className="ci-kind" role="tablist" aria-label="What are you importing?"><button type="button" role="tab" aria-selected={kind === 'events'} className={kind === 'events' ? 'on' : ''} onClick={() => setChoice('events')}>Events</button><button type="button" role="tab" aria-selected={kind === 'checklist'} className={kind === 'checklist' ? 'on' : ''} onClick={() => setChoice('checklist')}>Checklist</button></div>
        {kind === 'checklist' ? <p className="muted">Paste or drop a checklist (.md, .txt or .json). Indented items become subtasks, <code>&gt;</code> lines become notes, and <code>| due 2026-11-10 | !high | #bio | repeat weekly</code> sets the details. Headings are just labels.</p> : <p className="muted">Bring in a calendar file from Google, Apple or Outlook (.ics), a spreadsheet (.csv), or paste lines like <code>2026-11-03 2pm Chemistry exam</code> or <code>Nov 3 | Study group | 90</code>.</p>}
        {kind === 'checklist' && <label className="ci-check"><input type="checkbox" checked={asLists} onChange={e => setAsLists(e.target.checked)} /> Use headings as lists <small className="muted">(off keeps everything in Inbox, so your lists stay tidy)</small></label>}
        <div className={`ci-drop ${over ? 'over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); readFile(e.dataTransfer.files?.[0]) }}>{kind === 'checklist' ? 'Drop a checklist here (.md, .txt, .json)' : 'Drop a calendar file here (.ics, .csv, .json)'}</div>
        {err && <p className="ci-err" role="alert">{err}</p>}
        <div className="ci-modal-row"><button type="button" className="outline-button" onClick={() => file.current?.click()}>Choose a file</button><input ref={file} type="file" hidden onChange={pick} /><button type="button" className="quiet-button" onClick={() => kind === 'checklist' ? download('checklist-template.md', checklistTemplate(), 'text/markdown') : download('calendar-template.csv', calTemplate(), 'text/csv')}>{kind === 'checklist' ? 'Download checklist template' : 'Download CSV template'}</button>{name && <small className="muted">{name}</small>}</div>
        <textarea className="ci-modal-text" value={text} onChange={e => { setText(e.target.value); setName('') }} placeholder="Or paste here…" rows={5} />
        <div className="ci-modal-prev">{kind === 'checklist'
          ? (text.trim()
            ? (items.length
              ? <><b>{items.length} task{items.length === 1 ? '' : 's'}</b><span className="muted">{subCount ? ` · ${subCount} subtask${subCount === 1 ? '' : 's'}` : ''}{items.some(i => i.notes) ? ' · with notes' : ''}</span><ul>{items.slice(0, 6).map((it, i) => <li key={i}><span>{it.done ? 'done' : it.due || 'no date'}</span> {it.text}{it.subtasks.length > 0 && <small className="muted"> ({it.subtasks.length} sub)</small>}{it.list && <small className="muted"> · {it.list}</small>}</li>)}{items.length > 6 && <li className="muted">and {items.length - 6} more</li>}</ul></>
              : <span className="muted">I could not find any checklist items. Start each one with <code>- [ ]</code>.</span>)
            : <span className="muted">Nothing yet.</span>)
          : (text.trim()
            ? (parsed.length
              ? <><b>{fresh.length} new</b>{skipped > 0 && <span className="muted"> · {skipped} already on your calendar</span>}<ul>{fresh.slice(0, 5).map((e, i) => <li key={i}><span>{e.date}{e.time ? ` ${e.time}` : ''}</span> {e.title}</li>)}{fresh.length > 5 && <li className="muted">and {fresh.length - 5} more</li>}</ul></>
              : <span className="muted">I could not find any events. Each needs a title and a date.</span>)
            : <span className="muted">Nothing yet.</span>)}</div>
        <div className="ci-modal-row end"><span className="ci-modal-exp"><button type="button" className="quiet-button" disabled={!events.length} onClick={() => exportIcs(events)}>Export .ics</button><button type="button" className="quiet-button" disabled={!events.length} onClick={() => exportCsv(events)}>Export .csv</button><button type="button" className="quiet-button" disabled={!events.length} onClick={() => exportJson(events)}>Export .json</button><button type="button" className="quiet-button" disabled={!tasks.length} onClick={() => download('peach-checklist.md', tasksToChecklist(tasks, taskMeta, normMeta), 'text/markdown')}>Export checklist</button></span>{kind === 'checklist' ? <button type="button" className="primary-button" disabled={!items.length} onClick={addTasks}>{items.length ? `Add ${items.length} task${items.length === 1 ? '' : 's'}` : 'Add tasks'}</button> : <button type="button" className="primary-button" disabled={!fresh.length} onClick={add}>{fresh.length ? `Add ${fresh.length} event${fresh.length === 1 ? '' : 's'}` : 'Add events'}</button>}</div>
        <ImportLog events={events} setEvents={setEvents} onToast={onToast} compact />
      </div>
    </div>, document.querySelector('.app-shell') || document.body)
}
