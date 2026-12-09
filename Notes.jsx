import { useEffect, useMemo, useRef, useState } from 'react'
import { addDays, esc, htmlToText, legacyBodyToHtml, noteColor, noteKind, notePinned, noteTaskId, stripHtml, textToHtml, todayKey, userTags } from './lib.js'

const COLORS = ['peach', 'rose', 'amber', 'sage', 'sky', 'lilac']
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const when = ts => { const d = new Date(ts || Date.now()); const t = new Date(); return d.toDateString() === t.toDateString() ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
const folderOf = d => d.folder || 'Inbox'
const buildTags = (w) => [...w.tags, ...(w.pin ? ['__pin'] : []), ...(w.taskId ? [`__task:${w.taskId}`] : [])]

export default function NotesPage({ documents, setDocuments, decks, setDecks, request, onHandled, onDeleteDoc, onCreateTask, onOpenTask, onToast, playSound, onFocus }) {
  const [sel, setSel] = useState(() => read('ip-notes-sel', 'all'))
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState(() => read('ip-notes-sort', 'updated'))
  const [grid, setGrid] = useState(() => read('ip-notes-grid', true))
  const [extraFolders, setExtraFolders] = useState(() => read('ip-note-folders', []))
  const [newFolder, setNewFolder] = useState(''); const [folderForm, setFolderForm] = useState(false)
  const [renaming, setRenaming] = useState(null)
  const [work, setWork] = useState(null)
  const [status, setStatus] = useState('')
  const [taskOpen, setTaskOpen] = useState(false); const [taskDue, setTaskDue] = useState('')
  const [delArmed, setDelArmed] = useState(false)
  const [timerMins, setTimerMins] = useState(25); const [timerLeft, setTimerLeft] = useState(null)
  const [tagInput, setTagInput] = useState(''); const [readOnly, setReadOnly] = useState(false)
  const editor = useRef(null); const saveTimer = useRef(null); const workRef = useRef(null); workRef.current = work
  useEffect(() => { try { const w = window.localStorage; w.setItem('ip-notes-sel', JSON.stringify(sel)); w.setItem('ip-notes-sort', JSON.stringify(sort)); w.setItem('ip-notes-grid', JSON.stringify(grid)); w.setItem('ip-note-folders', JSON.stringify(extraFolders)) } catch { /* optional */ } }, [sel, sort, grid, extraFolders])

  const notes = useMemo(() => documents.filter(d => noteKind(d) === 'note'), [documents])
  const stickies = useMemo(() => documents.filter(d => noteKind(d) === 'sticky'), [documents])
  const folders = useMemo(() => [...new Set(['Inbox', ...notes.map(folderOf), ...extraFolders])].sort((a, b) => a === 'Inbox' ? -1 : b === 'Inbox' ? 1 : a.localeCompare(b)), [notes, extraFolders])
  const tagNames = useMemo(() => [...new Set(notes.flatMap(userTags))].sort(), [notes])
  const inFolder = (d, name) => folderOf(d) === name || folderOf(d).startsWith(`${name}/`)
  const kindSel = sel.split(':')[0]; const nameSel = sel.includes(':') ? sel.slice(sel.indexOf(':') + 1) : ''
  const q = query.trim().toLowerCase()
  const list = notes.filter(d => sel === 'all' || (sel === 'pinned' && notePinned(d)) || (kindSel === 'folder' && inFolder(d, nameSel)) || (kindSel === 'tag' && userTags(d).includes(nameSel)))
    .filter(d => !q || `${d.title} ${stripHtml(d.body)} ${userTags(d).join(' ')} ${folderOf(d)}`.toLowerCase().includes(q))
    .sort((a, b) => (notePinned(b) - notePinned(a)) || (sort === 'title' ? (a.title || '').localeCompare(b.title || '') : (b.updatedAt || 0) - (a.updatedAt || 0)))
  const heading = sel === 'all' ? 'All notes' : sel === 'pinned' ? 'Pinned' : sel === 'sticky' ? 'Sticky notes' : kindSel === 'folder' ? nameSel.split('/').pop() : `#${nameSel}`

  // ---- editing
  const persist = () => {
    const w = workRef.current; if (!w || !w.dirty) return
    const html = editor.current ? editor.current.innerHTML : w.body
    const empty = !w.title.trim() && !stripHtml(html)
    if (empty && w.isNew) return
    const saved = { id: w.id, title: w.title.trim() || 'Untitled note', body: html, folder: w.folder || 'Inbox', tags: buildTags(w), updatedAt: Date.now() }
    setDocuments(cur => cur.some(d => String(d.id) === String(w.id)) ? cur.map(d => String(d.id) === String(w.id) ? { ...d, ...saved } : d) : [saved, ...cur])
    setWork(cur => cur && cur.id === w.id ? { ...cur, dirty: false, isNew: false } : cur)
    setStatus('Saved')
  }
  const touch = patch => { setWork(cur => ({ ...cur, ...patch, dirty: true })); setStatus('Saving…'); window.clearTimeout(saveTimer.current); saveTimer.current = window.setTimeout(persist, 700) }
  const flush = () => { window.clearTimeout(saveTimer.current); persist() }
  const openNote = d => { flush(); setReadOnly(false); setTaskOpen(false); setDelArmed(false); setWork({ id: d.id, title: d.title === 'Untitled note' ? '' : d.title || '', folder: folderOf(d), tags: userTags(d), pin: notePinned(d), taskId: noteTaskId(d), body: legacyBodyToHtml(d.body || ''), dirty: false, isNew: false }); setStatus('') }
  const newNote = () => { flush(); setReadOnly(false); setTaskOpen(false); setDelArmed(false); setWork({ id: uid(), title: '', folder: kindSel === 'folder' ? nameSel : 'Inbox', tags: kindSel === 'tag' ? [nameSel] : [], pin: false, taskId: '', body: '', dirty: false, isNew: true }); setStatus('') }
  useEffect(() => { if (editor.current && work) editor.current.innerHTML = work.body }, [work?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { window.clearTimeout(saveTimer.current); persist() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!request) return
    if (request.type === 'new') { setSel('all'); newNote() }
    else if (request.type === 'open') { const d = documents.find(x => String(x.id) === String(request.id)); if (d) { if (noteKind(d) === 'sticky') { flush(); setWork(null); setSel('sticky') } else openNote(d) } }
    onHandled?.()
  }, [request?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (timerLeft === null) return; if (timerLeft <= 0) { setTimerLeft(null); onToast('Writing time is up. Nice work.'); playSound('chime'); return } const id = window.setTimeout(() => setTimerLeft(t => t - 1), 1000); return () => window.clearTimeout(id) }, [timerLeft]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = e => { if (!work) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); flush(); onToast('Saved') } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); setTaskOpen(o => !o) } }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  })

  const fmt = (cmd, arg = null) => { if (!editor.current || readOnly) return; editor.current.focus(); document.execCommand(cmd, false, arg); touch({}) }
  const addTag = () => { const t = tagInput.trim().replace(/^#/, '').replace(/,/g, ''); if (t && !work.tags.includes(t) && !t.startsWith('__')) touch({ tags: [...work.tags, t] }); setTagInput('') }
  const toTask = async () => {
    flush(); const title = work.title.trim() || 'Untitled note'
    const id = await onCreateTask(`Review: ${title}`, { due: taskDue, tags: ['notes'], notes: `From the note "${title}".` })
    if (id) { touch({ taskId: String(id) }); setTaskOpen(false); onToast('Task created and linked to this note.') }
  }
  const toDeck = () => {
    const text = editor.current?.innerText || ''
    const cards = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => { const m = line.match(/^(.{2,120}?)\s*(?:::|\||—|–| - |:)\s+(.{2,})$/); return m ? { id: uid(), term: m[1].replace(/^[-•*\d.\s]+/, '').trim(), definition: m[2].trim() } : null }).filter(Boolean)
    if (!cards.length) { onToast('No cards found. Write lines like "Term: definition" and try again.'); return }
    setDecks(cur => [{ id: uid(), name: work.title.trim() || 'Untitled note', subject: work.folder || '', cards, updatedAt: Date.now() }, ...cur]); onToast(`Created a deck with ${cards.length} cards. Find it in Study.`)
  }
  const download = type => {
    flush(); const html = editor.current?.innerHTML || ''; const title = work.title.trim() || 'note'
    const blob = new Blob([type === 'txt' ? htmlToText(html) : `<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><body>${html}</body>`], { type: type === 'txt' ? 'text/plain' : 'text/html' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${title.replace(/[^\w-]+/g, '-')}.${type}`; a.click(); URL.revokeObjectURL(a.href)
  }
  const words = work ? (stripHtml(editor.current?.innerHTML || work.body).split(/\s+/).filter(Boolean).length) : 0
  const mm = timerLeft === null ? null : `${Math.floor(timerLeft / 60)}:${String(timerLeft % 60).padStart(2, '0')}`

  // ---- folders
  const addFolder = e => { e.preventDefault(); const n = newFolder.trim().replace(/\s*\/\s*/g, '/'); if (n && !folders.includes(n)) setExtraFolders(f => [...f, n]); if (n) setSel(`folder:${n}`); setNewFolder(''); setFolderForm(false) }
  const renameFolder = (from, to) => { const n = to.trim(); if (!n || n === from) { setRenaming(null); return } setDocuments(cur => cur.map(d => inFolder(d, from) && noteKind(d) === 'note' ? { ...d, folder: n + folderOf(d).slice(from.length), updatedAt: Date.now() } : d)); setExtraFolders(f => f.map(x => x === from ? n : x)); setSel(`folder:${n}`); setRenaming(null) }
  const deleteFolder = name => { setDocuments(cur => cur.map(d => inFolder(d, name) && noteKind(d) === 'note' ? { ...d, folder: 'Inbox', updatedAt: Date.now() } : d)); setExtraFolders(f => f.filter(x => x !== name && !x.startsWith(`${name}/`))); setSel('all'); onToast(`Folder "${name}" removed. Its notes moved to Inbox.`) }

  // ---- sticky notes
  const addSticky = () => { const color = COLORS[stickies.length % COLORS.length]; const d = { id: uid(), title: 'Sticky note', body: '<p><br></p>', folder: 'Sticky notes', tags: ['__sticky', `__c:${color}`], updatedAt: Date.now() }; setDocuments(cur => [d, ...cur]); setSel('sticky'); setWork(null) }
  const patchSticky = (id, patch) => setDocuments(cur => cur.map(d => String(d.id) === String(id) ? { ...d, ...patch, updatedAt: Date.now() } : d))
  const stickyText = (d, text) => patchSticky(d.id, { body: textToHtml(text), title: text.split('\n')[0].slice(0, 60) || 'Sticky note' })
  const setColor = (d, c) => patchSticky(d.id, { tags: [...(d.tags || []).filter(t => !String(t).startsWith('__c:')), `__c:${c}`] })
  const togglePin = d => patchSticky(d.id, { tags: notePinned(d) ? d.tags.filter(t => t !== '__pin') : [...(d.tags || []), '__pin'] })

  const FolderRow = ({ name }) => {
    const depth = name.split('/').length - 1; const count = notes.filter(d => inFolder(d, name)).length
    return renaming === name ? <form className="n-rename" onSubmit={e => { e.preventDefault(); renameFolder(name, e.currentTarget.elements.n.value) }}><input name="n" defaultValue={name} autoFocus aria-label="Folder name" onBlur={() => setRenaming(null)} /></form>
      : <button type="button" className={sel === `folder:${name}` ? 'active' : ''} style={{ paddingLeft: 10 + depth * 14 }} onClick={() => { flush(); setWork(null); setSel(`folder:${name}`) }}><span>{name.split('/').pop()}</span><em>{count}</em></button>
  }
  const card = d => <button type="button" key={d.id} className={`n-card ${grid ? '' : 'row'}`} onClick={() => openNote(d)}>
    <strong>{notePinned(d) && <i className="n-pin" title="Pinned">★</i>}{d.title || 'Untitled note'}</strong>
    <span className="n-snippet">{stripHtml(d.body).slice(0, grid ? 150 : 110) || 'No text yet'}</span>
    <span className="n-meta"><i className="t-chip">{folderOf(d)}</i>{userTags(d).slice(0, 2).map(t => <i className="t-chip tag" key={t}>#{t}</i>)}<time>{when(d.updatedAt)}</time></span>
  </button>

  return (
    <section className="page-section notes-page">
      <div className="section-intro" data-keys="Autosaves as you type"><span className="sh-icon"><svg className="nav-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h9l3.5 3.5v13.5H6z" /><path d="M14.5 3.5V7.5h4M9 12h6M9 16h6" /></svg></span><div><div className="eyebrow">THINK ON PAPER, DIGITALLY</div><h1>Notes</h1><p className="muted">A library for your notes, with folders, tags and sticky notes.</p></div></div>
      <div className="notes-shell">
        <aside className="n-rail" aria-label="Notes library">
          <nav>
            <button type="button" className={sel === 'all' ? 'active' : ''} onClick={() => { flush(); setWork(null); setSel('all') }}><span>All notes</span><em>{notes.length}</em></button>
            <button type="button" className={sel === 'pinned' ? 'active' : ''} onClick={() => { flush(); setWork(null); setSel('pinned') }}><span>Pinned</span><em>{notes.filter(notePinned).length}</em></button>
            <button type="button" className={sel === 'sticky' ? 'active' : ''} onClick={() => { flush(); setWork(null); setSel('sticky') }}><span>Sticky notes</span><em>{stickies.length}</em></button>
          </nav>
          <div className="t-side-head n-head">Folders<button type="button" className="n-add" onClick={() => setFolderForm(f => !f)} aria-label="New folder">＋ New</button></div>
          <nav>
            {folderForm && <form className="t-newlist" onSubmit={addFolder}><input autoFocus value={newFolder} onChange={e => setNewFolder(e.target.value)} placeholder="Folder name (use / for sub-folders)" aria-label="New folder name" maxLength={48} /></form>}
            {folders.flatMap(f => { const parts = f.split('/'); return parts.map((_, i) => parts.slice(0, i + 1).join('/')) }).filter((f, i, a) => a.indexOf(f) === i).sort((a, b) => a === 'Inbox' ? -1 : b === 'Inbox' ? 1 : a.localeCompare(b)).map(f => <FolderRow key={f} name={f} />)}
          </nav>
          {tagNames.length > 0 && <><div className="t-side-head">Tags</div><nav>{tagNames.map(t => <button type="button" key={t} className={sel === `tag:${t}` ? 'active' : ''} onClick={() => { flush(); setWork(null); setSel(`tag:${t}`) }}><span>#{t}</span><em>{notes.filter(d => userTags(d).includes(t)).length}</em></button>)}</nav></>}
        </aside>

        <div className="n-main">
          <div className="n-bar">
            <div><h2>{heading}</h2><p className="muted">{sel === 'sticky' ? `${stickies.length} sticky ${stickies.length === 1 ? 'note' : 'notes'}` : `${list.length} ${list.length === 1 ? 'note' : 'notes'}`}</p></div>
            <div className="t-tools">
              {sel !== 'sticky' && <><input type="search" className="t-search" placeholder="Search notes" aria-label="Search notes" value={query} onChange={e => setQuery(e.target.value)} />
                <select aria-label="Sort notes" value={sort} onChange={e => setSort(e.target.value)}><option value="updated">Recently edited</option><option value="title">Title</option></select>
                <div className="inline-view-switch"><button type="button" className={grid ? 'selected' : ''} onClick={() => setGrid(true)}>Cards</button><button type="button" className={!grid ? 'selected' : ''} onClick={() => setGrid(false)}>List</button></div></>}
              <button type="button" className="outline-button" onClick={addSticky}>New sticky</button>
              <button type="button" className="primary-button" onClick={() => { if (sel === 'sticky') setSel('all'); newNote() }}>New note</button>
            </div>
          </div>
          {kindSel === 'folder' && nameSel !== 'Inbox' && !work && <div className="n-folder-actions"><button type="button" className="quiet-button" onClick={() => setRenaming(nameSel)}>Rename folder</button><button type="button" className="quiet-button" onClick={() => deleteFolder(nameSel)}>Delete folder (notes go to Inbox)</button></div>}

          {sel === 'sticky' ? (
            <div className="sticky-board">
              {stickies.length === 0 && <div className="t-empty"><strong>No sticky notes yet.</strong><span>Sticky notes are for quick thoughts. Click "New sticky" to add one.</span></div>}
              {[...stickies].sort((a, b) => (notePinned(b) - notePinned(a)) || (b.updatedAt || 0) - (a.updatedAt || 0)).map(d => (
                <div key={d.id} className={`sticky c-${noteColor(d)}`} style={{ '--rot': `${((hash(d.id) % 31) - 15) / 10}deg` }}>
                  <textarea aria-label="Sticky note text" value={htmlToText(d.body)} onChange={e => stickyText(d, e.target.value)} placeholder="Write something…" rows={5} />
                  <div className="sticky-foot">
                    <span className="sticky-colors">{COLORS.map(c => <button type="button" key={c} className={`c-${c} ${noteColor(d) === c ? 'on' : ''}`} aria-label={`${c} color`} onClick={() => setColor(d, c)} />)}</span>
                    <span className="sticky-actions">
                      <button type="button" onClick={() => togglePin(d)} title={notePinned(d) ? 'Unpin' : 'Pin to top'}>{notePinned(d) ? 'Unpin' : 'Pin'}</button>
                      <button type="button" onClick={async () => { const id = await onCreateTask(htmlToText(d.body).split('\n')[0] || 'Sticky note', { tags: ['notes'], due: '' }); if (id) onToast('Task created from sticky note.') }}>Task</button>
                      <button type="button" onClick={() => onDeleteDoc(d.id)}>Delete</button>
                    </span>
                  </div>
                </div>))}
            </div>
          ) : work ? (
            <div className="n-split">
              <div className="n-list">{list.map(card)}{list.length === 0 && <p className="muted n-none">No notes match.</p>}</div>
              <div className="panel n-editor">
                <div className="n-editor-top">
                  <button type="button" className="quiet-button" onClick={() => { flush(); setWork(null) }}>← Library</button>
                  <span className="n-status">{status}{status && ' · '}{words} words</span>
                  <div className="n-write-timer">{mm ? <button type="button" className="outline-button" onClick={() => setTimerLeft(null)} title="Stop the writing timer">{mm} · Stop</button> : <><select aria-label="Writing timer length" value={timerMins} onChange={e => setTimerMins(Number(e.target.value))}>{[15, 25, 45].map(m => <option key={m} value={m}>{m} min</option>)}</select><button type="button" className="outline-button" onClick={() => setTimerLeft(timerMins * 60)}>Write timer</button></>}</div>
                </div>
                <input className="n-title" aria-label="Note title" value={work.title} onChange={e => touch({ title: e.target.value })} placeholder="Untitled note" maxLength={120} autoFocus={work.isNew} />
                <div className="n-meta-row">
                  <label>Folder<select value={folders.includes(work.folder) ? work.folder : 'Inbox'} onChange={e => { if (e.target.value === '__new') { const n = window.prompt('Name for the new folder (use / for a sub-folder)'); if (n && n.trim()) { setExtraFolders(f => [...new Set([...f, n.trim()])]); touch({ folder: n.trim() }) } } else touch({ folder: e.target.value }) }}>{folders.map(f => <option key={f} value={f}>{f}</option>)}<option value="__new">＋ New folder…</option></select></label>
                  <div className="n-tags">{work.tags.map(t => <button type="button" key={t} className="t-chip tag" onClick={() => touch({ tags: work.tags.filter(x => x !== t) })} title="Remove tag">#{t} ×</button>)}<input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} placeholder="Add tag" aria-label="Add tag" /></div>
                  <button type="button" className={`outline-button n-pinbtn ${work.pin ? 'on' : ''}`} onClick={() => touch({ pin: !work.pin })} aria-pressed={work.pin}>{work.pin ? 'Pinned' : 'Pin'}</button>
                </div>
                <div className="format-toolbar" role="toolbar" aria-label="Formatting">
                  <button type="button" onClick={() => fmt('bold')} title="Bold" disabled={readOnly}><b>B</b></button><button type="button" onClick={() => fmt('italic')} title="Italic" disabled={readOnly}><i>I</i></button><button type="button" onClick={() => fmt('underline')} title="Underline" disabled={readOnly}><u>U</u></button><button type="button" onClick={() => fmt('strikeThrough')} title="Strikethrough" disabled={readOnly}><s>S</s></button>
                  <button type="button" onClick={() => fmt('hiliteColor', '#ffe58a')} title="Highlight" disabled={readOnly}>Mark</button>
                  <button type="button" onClick={() => fmt('formatBlock', 'h1')} disabled={readOnly}>H1</button><button type="button" onClick={() => fmt('formatBlock', 'h2')} disabled={readOnly}>H2</button><button type="button" onClick={() => fmt('formatBlock', 'h3')} disabled={readOnly}>H3</button>
                  <button type="button" onClick={() => fmt('insertUnorderedList')} disabled={readOnly}>• List</button><button type="button" onClick={() => fmt('insertOrderedList')} disabled={readOnly}>1. List</button><button type="button" onClick={() => fmt('formatBlock', 'blockquote')} disabled={readOnly}>Quote</button><button type="button" onClick={() => fmt('formatBlock', 'pre')} disabled={readOnly}>Code</button><button type="button" onClick={() => fmt('insertHorizontalRule')} disabled={readOnly}>Line</button>
                  <button type="button" className={readOnly ? 'preview-toggle active' : 'preview-toggle'} onClick={() => setReadOnly(v => !v)}>{readOnly ? 'Edit' : 'Read only'}</button>
                </div>
                <div ref={editor} className={`document-rich-editor n-body ${readOnly ? 'read-only' : ''}`} contentEditable={!readOnly} suppressContentEditableWarning data-placeholder="Start writing…" aria-label="Note content" onInput={() => touch({})} onBlur={flush} />
                <div className="n-actions">
                  <div className="n-task-wrap"><button type="button" className="outline-button" onClick={() => setTaskOpen(o => !o)} aria-expanded={taskOpen}>Add to tasks <kbd>Ctrl Shift T</kbd></button>
                    {taskOpen && <div className="n-pop"><strong>Create a task to review this note</strong><div className="t-quick-dates">{[['No date', ''], ['Today', todayKey()], ['Tomorrow', addDays(todayKey(), 1)], ['Next week', addDays(todayKey(), 7)]].map(([l, d]) => <button type="button" key={l} className={taskDue === d ? 'on' : ''} onClick={() => setTaskDue(d)}>{l}</button>)}</div><button type="button" className="primary-button" onClick={toTask}>Create task</button></div>}</div>
                  {work.taskId && <button type="button" className="quiet-button" onClick={() => onOpenTask(work.taskId)}>Open linked task</button>}
                  <button type="button" className="outline-button" onClick={toDeck} title="Turn lines like Term: definition into flashcards">Make flashcards</button>
                  <button type="button" className="quiet-button" onClick={onFocus}>Start focus session</button>
                  <button type="button" className="quiet-button" onClick={() => download('html')}>↓ HTML</button><button type="button" className="quiet-button" onClick={() => download('txt')}>↓ Text</button>
                  <button type="button" className={`quiet-button n-del ${delArmed ? 'armed' : ''}`} onClick={() => { if (!delArmed) { setDelArmed(true); return } const id = work.id; setWork(null); setDelArmed(false); if (documents.some(d => String(d.id) === String(id))) onDeleteDoc(id) }} onBlur={() => setDelArmed(false)}>{delArmed ? 'Click again to delete' : 'Delete'}</button>
                </div>
              </div>
            </div>
          ) : (
            <div className={grid ? 'n-grid' : 'n-rows'}>
              {list.length === 0 ? <div className="t-empty"><strong>{q ? 'No notes match your search.' : 'No notes here yet.'}</strong><span>Click "New note" to start writing, or "New sticky" for a quick thought.</span></div> : list.map(card)}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
