import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import StickyCard from './StickyCard.jsx'
import { addDays, esc, isTrashed, htmlToText, legacyBodyToHtml, noteColor, noteKind, notePinned, noteTaskId, stripHtml, textToHtml, todayKey, userTags } from './lib.js'
import Select from './Select.jsx'
import { AmbientButton } from './Widgets.jsx'
import NoteDownload from './NoteDownload.jsx'
import EditMenu, { HI_COLORS, inkFor, isDarkPaper } from './EditMenu.jsx'

const LIGHT = ['accent', 'peach', 'rose', 'amber', 'sage', 'sky', 'lilac']
const DARK = ['ink', 'cocoa', 'wine', 'forest', 'navy', 'slate']
// Every light colour has a matching dark one; one switch (Light / Dark / Match app) flips them all. Old dark-coloured stickies map to their light twin.
const LEGACY = { ink: 'accent', cocoa: 'peach', wine: 'rose', forest: 'sage', navy: 'sky', slate: 'lilac' }
const SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']]
const noteSize = d => ((d.tags || []).find(t => String(t).startsWith('__s:')) || '__s:m').slice(4)
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const PG_FONTS = [['theme', 'App default', 'inherit', null], ['inter', 'Inter', 'Inter, system-ui, sans-serif', 'Inter'], ['plex', 'IBM Plex Sans', '"IBM Plex Sans", system-ui, sans-serif', 'IBM Plex Sans'], ['nunito', 'Nunito', 'Nunito, system-ui, sans-serif', 'Nunito'], ['quicksand', 'Quicksand', 'Quicksand, system-ui, sans-serif', 'Quicksand'], ['fredoka', 'Fredoka', 'Fredoka, system-ui, sans-serif', 'Fredoka'], ['arial', 'Arial', 'Arial, Helvetica, sans-serif', 'Arial'], ['lora', 'Lora', 'Lora, Georgia, serif', 'Lora'], ['serif', 'Source Serif 4', '"Source Serif 4", Georgia, serif', 'Source Serif 4'], ['georgia', 'Georgia', 'Georgia, serif', 'Georgia'], ['times', 'Times New Roman', '"Times New Roman", Times, serif', 'Times New Roman'], ['hand', 'Itim', 'Itim, "Comic Sans MS", cursive', 'Itim'], ['mono', 'Courier New', '"Courier New", ui-monospace, monospace', 'Courier New']]
const PG_LH = [['tight', 1.45, 'Tight'], ['normal', 1.7, 'Normal'], ['loose', 2, 'Relaxed']]
const PG_W = [['narrow', 640, 'Narrow'], ['std', 780, 'Standard'], ['wide', 980, 'Wide'], ['full', 0, 'Full']]
const PG_PAPER = [['theme', 'Theme'], ['cream', 'Cream'], ['white', 'White'], ['slate', 'Slate']]
const PG_PAD = [['snug', 12, 'Snug'], ['normal', 22, 'Normal'], ['roomy', 40, 'Roomy']]
const PG_SIZES = [14, 15, 16, 18, 20, 22]
const PG_DEF = { font: 'theme', size: 16, lh: 'normal', width: 'std', paper: 'theme', pad: 'normal', cols: 1, tfont: 'same', tpx: 30, thide: false, talign: 'left' }
const PG_TSIZE = [['sm', '24px', 'Small'], ['md', '30px', 'Medium'], ['lg', '40px', 'Large'], ['xl', '52px', 'Huge']]
const TEXT_SW = ['#1d1b20', '#6f6a78', '#d6455d', '#e07a2f', '#b8860b', '#2f9e6a', '#1a9aa0', '#3b82c4', '#8b5cc6', '#d1559b']
const HI_SW = ['#ffe58a', '#c9f0b5', '#bfe3ff', '#ffc9dc', '#ffd2a8', '#e0d0ff']
const TXT_COLORS = [['Red', '#d6455d'], ['Orange', '#e07a2f'], ['Green', '#2f9e6a'], ['Blue', '#3b82c4'], ['Purple', '#8b5cc6'], ['Gray', '#7a7480']]
const AL = { justifyLeft: 'M4 6h16M4 10h10M4 14h16M4 18h10', justifyCenter: 'M4 6h16M7 10h10M4 14h16M7 18h10', justifyRight: 'M4 6h16M10 10h10M4 14h16M10 18h10', justifyFull: 'M4 6h16M4 10h16M4 14h16M4 18h16' }
function Step({ value, min, max, onChange, label }) {
  const [t, setT] = useState(String(value))
  useEffect(() => { setT(String(value)) }, [value])
  const commit = v => { const x = Math.round(Number(v)); if (Number.isFinite(x) && String(v).trim() !== '') onChange(Math.min(max, Math.max(min, x))); else setT(String(value)) }
  return <span className="n-step"><button type="button" aria-label={`Smaller ${label}`} onClick={() => commit(value - 1)}>−</button><input inputMode="numeric" aria-label={label} value={t} onChange={e => setT(e.target.value.replace(/[^\d]/g, ''))} onBlur={() => commit(t)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /><button type="button" aria-label={`Larger ${label}`} onClick={() => commit(value + 1)}>+</button><em>px</em></span>
}
const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
const when = ts => { const d = new Date(ts || Date.now()); const t = new Date(); return d.toDateString() === t.toDateString() ? d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) }
const tagHue = t => hash(String(t).toLowerCase()) % 360
const tagStyle = t => ({ '--tc': `hsl(${tagHue(t)} 70% 62%)` })
const folderOf = d => d.folder || 'Inbox'
const buildTags = (w) => [...w.tags, ...(w.pin ? ['__pin'] : []), ...(w.taskId ? [`__task:${w.taskId}`] : [])]

export default function NotesPage({ documents, setDocuments, decks, setDecks, request, onHandled, onDeleteDoc, onOpenTrash, trashCount = 0, onCreateTask, onOpenTask, onToast, playSound, onFocus, dockData = {} }) {
  const [dock, setDock] = useState(() => { try { return window.localStorage.getItem('ip-note-dock') || '' } catch { return '' } })
  const [dockSide, setDockSide] = useState(() => { try { return window.localStorage.getItem('ip-note-dock-side') || 'right' } catch { return 'right' } })
  useEffect(() => { try { window.localStorage.setItem('ip-note-dock', dock); window.localStorage.setItem('ip-note-dock-side', dockSide) } catch { /* optional */ } }, [dock, dockSide])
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
  const [timerMins, setTimerMins] = useState(25); const [timerLeft, setTimerLeft] = useState(null)
  const [tagInput, setTagInput] = useState(''); const [readOnly, setReadOnly] = useState(false)
  const [zen, setZen] = useState(false)                                   // focus mode: hides the app's own sidebar and top bar
  const [pg, setPg] = useState(() => ({ ...PG_DEF, ...read('ip-notes-page', {}) }))
  const [pgOpen, setPgOpen] = useState(false)
  const [titleOpen, setTitleOpen] = useState(false)
  useEffect(() => { if (!titleOpen) return undefined; const d = e => { if (!e.target.closest || !e.target.closest('.n-pop-wrap')) setTitleOpen(false) }; document.addEventListener('pointerdown', d); return () => document.removeEventListener('pointerdown', d) }, [titleOpen])
  const [pop, setPop] = useState('')
  const [lastText, setLastText] = useState('#d6455d')
  const [lastHi, setLastHi] = useState(HI_COLORS[0][1])
  useEffect(() => { if (!pop) return undefined; const d = e => { if (!e.target.closest || !e.target.closest('.ft-pop-wrap')) setPop('') }; document.addEventListener('pointerdown', d); return () => document.removeEventListener('pointerdown', d) }, [pop])
  const keepScroll = fn => { const y = window.scrollY; fn(); window.requestAnimationFrame(() => { if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, left: 0, behavior: 'instant' }) }) }
  const patchPg = p => setPg(c => { const v = { ...c, ...p }; try { window.localStorage.setItem('ip-notes-page', JSON.stringify(v)) } catch { /* optional */ } return v })
  const [showList, setShowList] = useState(() => read('ip-notes-showlist', false))   // notes list beside the page while writing
  const deletedIds = useRef(new Set()); const editor = useRef(null); const saveTimer = useRef(null); const workRef = useRef(null); workRef.current = work
  useEffect(() => { try { const w = window.localStorage; w.setItem('ip-notes-sel', JSON.stringify(sel)); w.setItem('ip-notes-sort', JSON.stringify(sort)); w.setItem('ip-notes-grid', JSON.stringify(grid)); w.setItem('ip-note-folders', JSON.stringify(extraFolders)) } catch { /* optional */ } }, [sel, sort, grid, extraFolders])
  useEffect(() => { try { window.localStorage.setItem('ip-notes-showlist', JSON.stringify(showList)) } catch { /* optional */ } }, [showList])
  // Focus mode only makes sense while a note is open; always put the app back when leaving.
  useEffect(() => {
    const on = zen && !!work
    document.body.classList.toggle('nt-zen', on)
    if (!on) return
    const esc = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role=listbox],[aria-expanded=true]')) setZen(false) }
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc)
  }, [zen, !!work]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => document.body.classList.remove('nt-zen'), [])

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
    if (deletedIds.current.has(String(w.id))) return
    setDocuments(cur => cur.some(d => String(d.id) === String(w.id)) ? cur.map(d => String(d.id) === String(w.id) ? (isTrashed(d) ? d : { ...d, ...saved }) : d) : [saved, ...cur])
    setWork(cur => cur && cur.id === w.id ? { ...cur, dirty: false, isNew: false } : cur)
    setStatus('Saved')
  }
  const touch = patch => { setWork(cur => ({ ...cur, ...patch, dirty: true })); setStatus('Saving…'); window.clearTimeout(saveTimer.current); saveTimer.current = window.setTimeout(persist, 700) }
  const flush = () => { window.clearTimeout(saveTimer.current); persist() }
  const openNote = d => { flush(); deletedIds.current.delete(String(d.id)); setReadOnly(false); setTaskOpen(false); setWork({ id: d.id, title: d.title === 'Untitled note' ? '' : d.title || '', folder: folderOf(d), tags: userTags(d), pin: notePinned(d), taskId: noteTaskId(d), body: legacyBodyToHtml(d.body || ''), dirty: false, isNew: false }); setStatus('') }
  const newNote = (title = '') => { flush(); setReadOnly(false); setTaskOpen(false); setWork({ id: uid(), title: String(title || ''), folder: kindSel === 'folder' ? nameSel : 'Inbox', tags: kindSel === 'tag' ? [nameSel] : [], pin: false, taskId: '', body: '', dirty: false, isNew: true }); setStatus('') }
  useEffect(() => { if (editor.current && work) editor.current.innerHTML = work.body }, [work?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { window.clearTimeout(saveTimer.current); persist() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!request) return
    if (request.type === 'new') { setSel('all'); newNote(request.title) }
    else if (request.type === 'open') { const d = documents.find(x => String(x.id) === String(request.id)); if (d) { if (noteKind(d) === 'sticky') { flush(); setWork(null); setSel('sticky') } else openNote(d) } }
    onHandled?.()
  }, [request?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (timerLeft === null) return; if (timerLeft <= 0) { setTimerLeft(null); onToast('Writing time is up. Nice work.'); playSound('chime'); return } const id = window.setTimeout(() => setTimerLeft(t => t - 1), 1000); return () => window.clearTimeout(id) }, [timerLeft]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKey = e => { if (!work) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); flush(); onToast('Saved') } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); setTaskOpen(o => !o) } }
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey)
  })

  // Delete: cancel the pending autosave first so it cannot re-create the note, then move it to Recently deleted.
  const removeNote = id => { window.clearTimeout(saveTimer.current); deletedIds.current.add(String(id)); if (workRef.current && String(workRef.current.id) === String(id)) setWork(null); onDeleteDoc(id) }
  const fmt = (cmd, arg = null) => { if (!editor.current || readOnly) return; keepScroll(() => { restoreSel(); document.execCommand('styleWithCSS', false, ['fontName', 'foreColor', 'hiliteColor'].includes(cmd)); document.execCommand(cmd, false, arg); touch({}) }) }
  const [selSize, setSelSize] = useState(16)
  // The formatting bar rides along at the top of the screen while you scroll a long note.
  const ftHolder = useRef(null); const [ftStuck, setFtStuck] = useState(null)
  useEffect(() => {
    if (!work || sel === 'sticky') { setFtStuck(null); return undefined }
    const upd = () => {
      const h = ftHolder.current; if (!h) return
      const r = h.getBoundingClientRect(); const ed = editor.current ? editor.current.getBoundingClientRect() : null
      const stuck = r.top < 8 && !!ed && ed.bottom > 140
      setFtStuck(cur => !stuck ? (cur ? null : cur) : (cur && cur.left === r.left && cur.width === r.width ? cur : { left: r.left, width: r.width, h: cur ? cur.h : (h.firstElementChild ? h.firstElementChild.offsetHeight : 48) }))
    }
    upd(); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd)
    return () => { window.removeEventListener('scroll', upd); window.removeEventListener('resize', upd) }
  }, [work?.id, sel, readOnly, pgOpen]) // eslint-disable-line react-hooks/exhaustive-deps
  const savedRange = useRef(null)
  const restoreSel = () => {
    const ed = editor.current; if (!ed) return
    ed.focus({ preventScroll: true })
    const r = savedRange.current; const sel = window.getSelection()
    if (r && sel && ed.contains(r.startContainer) && ed.contains(r.endContainer)) { sel.removeAllRanges(); sel.addRange(r) }
  }
  const [selFont, setSelFont] = useState('')
  // Look at the first real text inside the selection (not the container the selection happens to anchor on).
  const styleAtSelection = () => {
    const ed = editor.current; const s = window.getSelection()
    if (!ed || !s || !s.rangeCount || !ed.contains(s.anchorNode)) return null
    const r = s.getRangeAt(0); let el = null
    if (!r.collapsed) {
      const w = document.createTreeWalker(r.commonAncestorContainer.nodeType === 3 ? r.commonAncestorContainer.parentNode : r.commonAncestorContainer, NodeFilter.SHOW_TEXT)
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (r.intersectsNode(n) && n.nodeValue.replace(/\u200b/g, '').trim()) { el = n.parentElement; break } }
    }
    if (!el) { const n = r.startContainer; el = n.nodeType === 1 ? (n.childNodes[r.startOffset] && n.childNodes[r.startOffset].nodeType === 1 && !r.collapsed ? n.childNodes[r.startOffset] : n) : n.parentElement }
    if (!el) return null
    const cs = window.getComputedStyle(el)
    return { px: Math.round(parseFloat(cs.fontSize)), family: (cs.fontFamily.split(',')[0] || '').replace(/["']/g, '').trim().toLowerCase() }
  }
  useEffect(() => {
    const on = () => {
      const s = window.getSelection(); if (!s || !s.anchorNode || !s.rangeCount || !editor.current || !editor.current.contains(s.anchorNode)) return
      savedRange.current = s.getRangeAt(0).cloneRange()
      const st = styleAtSelection(); if (!st) return
      if (st.px) setSelSize(st.px)
      const f = PG_FONTS.find(f => f[3] && f[3].toLowerCase() === st.family); setSelFont(f ? f[3] : '')
    }
    document.addEventListener('selectionchange', on); return () => document.removeEventListener('selectionchange', on)
  }, [])
  const applySize = px => {
    if (!editor.current || readOnly) return
    const n = Math.round(Number(px)); if (!Number.isFinite(n)) return
    const v = Math.min(200, Math.max(6, n))
    keepScroll(() => {
      restoreSel()
      const sel = window.getSelection(); if (!sel || !sel.rangeCount) return
      const range = sel.getRangeAt(0)
      if (range.collapsed) {
        // No text selected: start a sized run at the caret so what you type next uses the new size.
        const span = document.createElement('span'); span.style.fontSize = `${v}px`; span.appendChild(document.createTextNode('\u200b'))
        range.insertNode(span)
        const r = document.createRange(); r.setStart(span.firstChild, 1); r.collapse(true); sel.removeAllRanges(); sel.addRange(r)
      } else {
        document.execCommand('styleWithCSS', false, false); document.execCommand('fontSize', false, '7')
        const spans = []
        editor.current.querySelectorAll('font[size="7"], span[style*="xxx-large"]').forEach(f => {
          const s = document.createElement('span'); s.style.fontSize = `${v}px`
          while (f.firstChild) s.appendChild(f.firstChild)
          f.replaceWith(s); spans.push(s)
        })
        // Inner spans carrying an older size would override the new one, so clear them.
        spans.forEach(s => s.querySelectorAll('[style*="font-size"]').forEach(x => { x.style.fontSize = ''; if (!x.getAttribute('style')) x.removeAttribute('style') }))
        if (spans.length) { const r = document.createRange(); r.setStartBefore(spans[0]); r.setEndAfter(spans[spans.length - 1]); sel.removeAllRanges(); sel.addRange(r) }
      }
      savedRange.current = window.getSelection().getRangeAt(0).cloneRange()
      setSelSize(v); touch({})
    })
  }
  const bumpSize = d => { const st = (restoreSel(), styleAtSelection()); applySize((st && st.px ? st.px : Number(selSize) || 16) + d) }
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
  const addSticky = () => { const color = 'plain'; const d = { id: uid(), title: 'Sticky note', body: '<p><br></p>', folder: 'Sticky notes', tags: ['__sticky', `__c:${color}`], updatedAt: Date.now() }; setDocuments(cur => [d, ...cur]); setSel('sticky'); setWork(null) }
  const patchSticky = (id, patch) => setDocuments(cur => cur.map(d => String(d.id) === String(id) ? { ...d, ...patch, updatedAt: Date.now() } : d))
  const stickyText = (d, html, text) => patchSticky(d.id, { body: html || '<p><br></p>', title: String(text || '').split('\n').find(l => l.trim())?.slice(0, 60) || 'Sticky note' })
  const colorOf = d => ((d.tags || []).some(t => String(t).startsWith('__c:')) ? (LEGACY[noteColor(d)] || noteColor(d)) : 'plain')
  const madeAt = d => parseInt(String(d.id), 10) || d.updatedAt || 0
  const setColor = (d, c) => patchSticky(d.id, { tags: [...(d.tags || []).filter(t => !String(t).startsWith('__c:')), `__c:${c}`] })
  const togglePin = d => patchSticky(d.id, { tags: notePinned(d) ? d.tags.filter(t => t !== '__pin') : [...(d.tags || []), '__pin'] })

  const [dragId, setDragId] = useState(''); const [dropOn, setDropOn] = useState('')
  const moveNote = (id, name) => {
    const d = notes.find(x => String(x.id) === String(id)); if (!d || folderOf(d) === name) return
    if (String(workRef.current?.id) === String(id)) touch({ folder: name })
    setDocuments(cur => cur.map(x => String(x.id) === String(id) ? { ...x, folder: name, updatedAt: Date.now() } : x)); onToast(`Moved "${d.title || 'Untitled note'}" to ${name.split('/').pop()}.`)
  }
  const tagNote = (id, tag) => {
    const d = notes.find(x => String(x.id) === String(id)); if (!d || userTags(d).includes(tag)) return
    setDocuments(cur => cur.map(x => String(x.id) === String(id) ? { ...x, tags: [...(x.tags || []), tag], updatedAt: Date.now() } : x)); onToast(`Tagged "${d.title || 'Untitled note'}" #${tag}.`)
  }
  const dropProps = (key, onDropId) => ({ onDragOver: e => { if (!dragId && !e.dataTransfer.types.includes('text/note')) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (dropOn !== key) setDropOn(key) }, onDragLeave: e => { if (!e.currentTarget.contains(e.relatedTarget)) setDropOn(c => c === key ? '' : c) }, onDrop: e => { e.preventDefault(); const id = e.dataTransfer.getData('text/note') || dragId; setDropOn(''); setDragId(''); if (id) onDropId(id) } })
  const FolderRow = ({ name }) => {
    const depth = name.split('/').length - 1; const count = notes.filter(d => inFolder(d, name)).length
    return renaming === name ? <form className="n-rename" onSubmit={e => { e.preventDefault(); renameFolder(name, e.currentTarget.elements.n.value) }}><input name="n" defaultValue={name} autoFocus aria-label="Folder name" onBlur={() => setRenaming(null)} /></form>
      : <button type="button" className={`${sel === `folder:${name}` ? 'active' : ''} ${dropOn === `f:${name}` ? 'drop-over' : ''}`} style={{ paddingLeft: 10 + depth * 14 }} {...dropProps(`f:${name}`, id => moveNote(id, name))} onClick={() => { flush(); setWork(null); setSel(`folder:${name}`) }}><span>{name.split('/').pop()}</span><em>{count}</em></button>
  }
  const card = d => <div key={d.id} className={`n-cardwrap ${dragId === String(d.id) ? 'is-dragging' : ''}`} draggable onDragStart={e => { e.dataTransfer.setData('text/note', String(d.id)); e.dataTransfer.effectAllowed = 'move'; setDragId(String(d.id)) }} onDragEnd={() => { setDragId(''); setDropOn('') }}>
    <button type="button" className={`n-card ${grid ? '' : 'row'}`} onClick={() => openNote(d)}>
      <strong>{notePinned(d) && <i className="n-pin" title="Pinned">★</i>}{d.title || 'Untitled note'}</strong>
      <span className="n-snippet">{stripHtml(d.body).slice(0, grid ? 150 : 110) || 'No text yet'}</span>
      <span className="n-meta"><i className="t-chip">{folderOf(d)}</i>{userTags(d).slice(0, 3).map(t => <i className="t-chip tag" style={tagStyle(t)} key={t}>#{t}</i>)}<time>{when(d.updatedAt)}</time></span>
    </button>
    <NoteDownload className="nd-card" getNote={() => ({ title: d.title, html: d.body })} onToast={onToast} />
    <button type="button" className="row-del" onClick={() => removeNote(d.id)} aria-label={`Delete ${d.title || 'note'}`} title="Delete (you can undo)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2a1 1 0 0 0 1 .8h8a1 1 0 0 0 1-.8L18 7M9 7V4.5h6V7" /></svg></button>
  </div>

  return (
    <section className={`page-section notes-page ${work && sel !== 'sticky' ? 'is-writing' : ''} ${showList ? 'with-list' : ''} ${zen && work ? 'is-zen' : ''}`}>
      <div className="sh-bar nt-bar">
        <div className={`sh-tabs ${['all', 'pinned', 'sticky'].includes(sel) ? '' : 'none'}`} role="tablist" aria-label="Notes views" style={{ '--n': 3, '--i': Math.max(0, ['all', 'pinned', 'sticky'].indexOf(sel)) }}><span className="sh-ind" aria-hidden="true" />{[['all', 'All notes', notes.length], ['pinned', 'Pinned', notes.filter(notePinned).length], ['sticky', 'Sticky', stickies.length]].map(([id, label, count]) => <button type="button" role="tab" key={id} aria-selected={sel === id} className={sel === id ? 'on' : ''} onClick={() => { flush(); setWork(null); setSel(id) }}>{label}<em>{count}</em></button>)}</div>
        <div className="nt-actions"><button type="button" className="outline-button" onClick={addSticky}>New sticky</button><button type="button" className="primary-button" onClick={() => { if (sel === 'sticky') setSel('all'); newNote() }}>New note</button></div>
      </div>
      <div className={`notes-shell ${work && sel !== 'sticky' && dock ? `with-dock dock-${dockSide}` : ''}`}>
        <aside className="n-rail" aria-label="Notes library">
          <div className="t-side-head n-head">Folders<button type="button" className="n-add" onClick={() => setFolderForm(f => !f)} aria-label="New folder">＋ New</button></div>
          <nav>
            <button type="button" className={sel === 'all' ? 'active' : ''} onClick={() => { flush(); setWork(null); setSel('all') }}><span>All notes</span><em>{notes.length}</em></button>
            {folderForm && <form className="t-newlist" onSubmit={addFolder}><input autoFocus value={newFolder} onChange={e => setNewFolder(e.target.value)} placeholder="Folder name (use / for sub-folders)" aria-label="New folder name" maxLength={48} /></form>}
            {folders.flatMap(f => { const parts = f.split('/'); return parts.map((_, i) => parts.slice(0, i + 1).join('/')) }).filter((f, i, a) => a.indexOf(f) === i).sort((a, b) => a === 'Inbox' ? -1 : b === 'Inbox' ? 1 : a.localeCompare(b)).map(f => <Fragment key={f}>{FolderRow({ name: f })}</Fragment>)}
          </nav>
          {tagNames.length > 0 && <><div className="t-side-head">Tags</div><nav>{tagNames.map(t => <button type="button" key={t} style={tagStyle(t)} className={`rail-tag ${sel === `tag:${t}` ? 'active' : ''} ${dropOn === `t:${t}` ? 'drop-over' : ''}`} {...dropProps(`t:${t}`, id => tagNote(id, t))} onClick={() => { flush(); setWork(null); setSel(`tag:${t}`) }}><span>#{t}</span><em>{notes.filter(d => userTags(d).includes(t)).length}</em></button>)}</nav></>}
        </aside>

        {work && sel !== 'sticky' && dock && <aside className={`n-dock ${dockSide}`} aria-label="Side panel">
          <div className="n-dock-head"><strong>{{ tasks: 'Tasks', calendar: 'Today', focus: 'Focus' }[dock]}</strong><span><button type="button" className="quiet-button" onClick={() => setDockSide(d => d === 'right' ? 'left' : 'right')} title="Move to the other side">{dockSide === 'right' ? '← Left' : 'Right →'}</button><button type="button" className="quiet-button" onClick={() => setDock('')} aria-label="Close panel">✕</button></span></div>
          {dock === 'tasks' && <>
            <form className="n-dock-add" onSubmit={e => { e.preventDefault(); const v = e.currentTarget.elements.t.value.trim(); if (v) { dockData.onAdd?.(v); e.currentTarget.reset() } }}><input name="t" placeholder="Add a task…" aria-label="Add a task" maxLength={120} /><button type="submit" className="outline-button">Add</button></form>
            {dockData.tasks?.length ? <ul className="n-dock-list">{dockData.tasks.map(t => <li key={t.id}><label><input type="checkbox" checked={!!t.completed} onChange={() => dockData.onToggle?.(t)} /><span>{t.text}</span></label>{t.due && <small className={`n-dock-due ${t.late ? 'late' : ''}`}>{t.due}</small>}</li>)}</ul> : <p className="muted">No open tasks. Nice.</p>}</>}
          {dock === 'calendar' && (dockData.events?.length ? <ul className="n-dock-list">{dockData.events.map(e => <li key={e.id}><b>{e.time || 'All day'}</b><span>{e.title}</span>{e.day && <small className="n-dock-due">{e.day}</small>}</li>)}</ul> : <p className="muted">Nothing scheduled today or tomorrow.</p>)}
          {dock === 'focus' && <div className="n-dock-focus"><strong className="n-dock-time">{String(dockData.minutes ?? 25).padStart(2, '0')}:{String(dockData.seconds ?? 0).padStart(2, '0')}</strong><div className="n-dock-presets">{[15, 25, 50].map(m => <button type="button" key={m} className={`outline-button ${!dockData.running && dockData.minutes === m && !dockData.seconds ? 'on' : ''}`} disabled={dockData.running} onClick={() => dockData.setMins?.(m)}>{m} min</button>)}</div><div className="n-dock-row"><button type="button" className="primary-button" onClick={() => dockData.toggle?.()}>{dockData.running ? 'Pause' : 'Start focus'}</button><button type="button" className="quiet-button" onClick={() => dockData.reset?.()}>Reset</button></div><button type="button" className="quiet-button" onClick={onFocus}>Open Focus page</button></div>}
        </aside>}
        <div className="n-main">
          <div className="n-bar">
            <div><h2>{heading}</h2><p className="muted">{sel === 'sticky' ? `${stickies.length} sticky ${stickies.length === 1 ? 'note' : 'notes'}` : `${list.length} ${list.length === 1 ? 'note' : 'notes'}`}</p></div>
            <div className="t-tools">
              {sel !== 'sticky' && <><input type="search" className="t-search" placeholder="Search notes" aria-label="Search notes" value={query} onChange={e => setQuery(e.target.value)} />
                <Select aria-label="Sort notes" value={sort} onChange={e => setSort(e.target.value)}><option value="updated">Recently edited</option><option value="title">Title</option></Select>
                <div className="inline-view-switch"><button type="button" className={grid ? 'selected' : ''} onClick={() => setGrid(true)}>Cards</button><button type="button" className={!grid ? 'selected' : ''} onClick={() => setGrid(false)}>List</button></div></>}
              {trashCount > 0 && <button type="button" className="quiet-button trash-link" onClick={onOpenTrash}>Recently deleted ({trashCount})</button>}</div>
          </div>
          {kindSel === 'folder' && nameSel !== 'Inbox' && !work && <div className="n-folder-actions"><button type="button" className="quiet-button" onClick={() => setRenaming(nameSel)}>Rename folder</button><button type="button" className="quiet-button" onClick={() => deleteFolder(nameSel)}>Delete folder (notes go to Inbox)</button></div>}

          {sel === 'sticky' ? (
            <div className="sk-board">
              {stickies.length === 0 && <div className="t-empty"><strong>No sticky notes yet.</strong><span>Sticky notes are for quick thoughts. Click "New sticky" to add one.</span></div>}
              {[...stickies].sort((a, b) => (notePinned(b) - notePinned(a)) || madeAt(b) - madeAt(a)).map(d => (
                <StickyCard key={d.id} d={d} color={colorOf(d)} colors={LIGHT} onText={(h, t) => stickyText(d, h, t)} onColor={c => setColor(d, c)} onPin={() => togglePin(d)} onDelete={() => removeNote(d.id)}
                  onTask={async () => { const id = await onCreateTask(htmlToText(d.body).split('\n')[0] || 'Sticky note', { tags: ['notes'], due: '' }); if (id) onToast('Task created from sticky note.') }} />
              ))}
            </div>
          ) : work ? (
            <div className="n-split">
              <div className="n-list">{list.map(card)}{list.length === 0 && <p className="muted n-none">No notes match.</p>}</div>
              <div className={`panel n-editor paper-${pg.paper}`} style={{ '--pg-font': (PG_FONTS.find(f => f[0] === pg.font) || PG_FONTS[0])[2], '--pg-size': `${pg.size}px`, '--pg-lh': (PG_LH.find(l => l[0] === pg.lh) || PG_LH[1])[1], '--pg-w': (PG_W.find(w => w[0] === pg.width) || PG_W[1])[1] ? `${(PG_W.find(w => w[0] === pg.width) || PG_W[1])[1]}px` : '100%', '--pg-pad': `${(PG_PAD.find(p => p[0] === pg.pad) || PG_PAD[1])[1]}px`, '--pg-cols': pg.cols, '--pg-tfont': (PG_FONTS.find(f => f[0] === (pg.tfont === 'same' ? pg.font : pg.tfont)) || PG_FONTS[0])[2], '--pg-tsize': `${pg.tpx || 30}px`, '--pg-talign': pg.talign }}>
                <div className="n-editor-top">{work && sel !== 'sticky' && <span className="n-dock-chips" role="group" aria-label="Side panel">{[['tasks', 'Tasks'], ['calendar', 'Calendar'], ['focus', 'Focus']].map(([id, l]) => <button type="button" key={id} className={`outline-button ${dock === id ? 'on' : ''}`} aria-pressed={dock === id} onClick={() => setDock(d => d === id ? '' : id)}>{l}</button>)}</span>}
                  <button type="button" className="quiet-button" onClick={() => { flush(); setWork(null); setZen(false) }}>← Library</button>
                  <button type="button" className={`outline-button n-toggle ${showList ? 'on' : ''}`} aria-pressed={showList} onClick={() => setShowList(v => !v)} title="Show or hide your list of notes">{showList ? 'Hide list' : 'Note list'}</button>
                  <button type="button" className={`outline-button n-toggle ${zen ? 'on' : ''}`} aria-pressed={zen} onClick={() => setZen(v => !v)} title="Hide everything except your page (Esc to come back)">{zen ? 'Exit focus' : 'Focus mode'}</button>
                  <span className="n-status">{status}{status && ' · '}{words} words</span>
                  <span className="n-pop-wrap"><button type="button" className={`outline-button n-toggle ${titleOpen ? 'on' : ''}`} aria-expanded={titleOpen} onClick={() => setTitleOpen(v => !v)} title="Title font, size, alignment, or hide it">Title</button>{titleOpen && <div className="n-title-pop" role="group" aria-label="Title options">
                    <div className="tp-row"><span>Show title</span><button type="button" role="switch" aria-checked={!pg.thide} className={`tp-switch ${!pg.thide ? 'on' : ''}`} onClick={() => patchPg({ thide: !pg.thide })}><i /></button></div>
                    <div className="tp-row"><span>Font</span><select aria-label="Title font" value={pg.tfont} onChange={e => patchPg({ tfont: e.target.value })}><option value="same">Match page</option>{PG_FONTS.filter(f => f[0] !== 'theme').map(f => <option key={f[0]} value={f[0]}>{f[1]}</option>)}</select></div>
                    <div className="tp-row"><span>Size</span><Step value={pg.tpx || 30} min={14} max={96} label="title size" onChange={v => patchPg({ tpx: v })} /></div>
                    <div className="tp-row"><span>Align</span><div className="pgp-seg">{[['left', 'Left'], ['center', 'Centered']].map(([v, l]) => <button type="button" key={v} className={pg.talign === v ? 'on' : ''} onClick={() => patchPg({ talign: v })}>{l}</button>)}</div></div>
                  </div>}</span>
                  <AmbientButton /><div className="n-write-timer">{mm ? <button type="button" className="outline-button" onClick={() => setTimerLeft(null)} title="Stop the writing timer">{mm} · Stop</button> : <><Select aria-label="Writing timer length" value={timerMins} onChange={e => setTimerMins(Number(e.target.value))}>{[15, 25, 45].map(m => <option key={m} value={m}>{m} min</option>)}</Select><button type="button" className="outline-button" onClick={() => setTimerLeft(timerMins * 60)}>Write timer</button></>}</div>
                </div>
                <input className={`n-title ${pg.thide ? 'is-hidden' : ''}`} aria-label="Note title" value={work.title} onChange={e => touch({ title: e.target.value })} placeholder="Untitled note" maxLength={120} autoFocus={work.isNew && !pg.thide} />
                <div className="n-meta-row">
                  <label>Folder<Select value={folders.includes(work.folder) ? work.folder : 'Inbox'} onChange={e => { if (e.target.value === '__new') { const n = window.prompt('Name for the new folder (use / for a sub-folder)'); if (n && n.trim()) { setExtraFolders(f => [...new Set([...f, n.trim()])]); touch({ folder: n.trim() }) } } else touch({ folder: e.target.value }) }}>{folders.map(f => <option key={f} value={f}>{f}</option>)}<option value="__new">＋ New folder…</option></Select></label>
                  <div className="n-tags">{work.tags.map(t => <button type="button" key={t} style={tagStyle(t)} className="t-chip tag" onClick={() => touch({ tags: work.tags.filter(x => x !== t) })} title="Remove tag">#{t} ×</button>)}<input list="n-tag-sugg" value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag() } }} onBlur={addTag} placeholder="Add tag" aria-label="Add tag" /><datalist id="n-tag-sugg">{tagNames.filter(t => !work.tags.includes(t)).map(t => <option key={t} value={t} />)}</datalist></div>
                  <button type="button" className={`outline-button n-pinbtn ${work.pin ? 'on' : ''}`} onClick={() => touch({ pin: !work.pin })} aria-pressed={work.pin}>{work.pin ? 'Pinned' : 'Pin'}</button>
                </div>
                <div className="ft-holder" ref={ftHolder} style={ftStuck ? { minHeight: ftStuck.h } : undefined}><div className={`format-toolbar ${ftStuck ? 'is-stuck' : ''}`} style={ftStuck ? { left: ftStuck.left, width: ftStuck.width } : undefined} role="toolbar" aria-label="Formatting" onMouseDown={e => { if (e.target.closest('button')) e.preventDefault() }}>
                  <div className="ft-group">
                    <select className="ft-select ft-style" aria-label="Paragraph style" defaultValue="" disabled={readOnly} onChange={e => { if (e.target.value) fmt('formatBlock', e.target.value); e.target.value = '' }}><option value="" disabled>Style</option><option value="p">Normal text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option><option value="pre">Code block</option></select>
                  </div>
                  <div className="ft-group">
                    <button type="button" onClick={() => fmt('bold')} title="Bold" aria-label="Bold" disabled={readOnly}><b>B</b></button><button type="button" onClick={() => fmt('italic')} title="Italic" aria-label="Italic" disabled={readOnly}><i>I</i></button><button type="button" onClick={() => fmt('underline')} title="Underline" aria-label="Underline" disabled={readOnly}><u>U</u></button><button type="button" onClick={() => fmt('strikeThrough')} title="Strikethrough" aria-label="Strikethrough" disabled={readOnly}><s>S</s></button><span className="ft-pop-wrap">
                      <button type="button" className="ft-ico ft-colorbtn" aria-label="Text colour" title="Text colour" aria-expanded={pop === 'text'} disabled={readOnly} onClick={() => setPop(p => (p === 'text' ? '' : 'text'))} onDoubleClick={() => { setPop(''); fmt('foreColor', lastText) }}><span className="ft-A">A</span><i style={{ background: lastText }} /></button>
                      {pop === 'text' && <div className="ft-pop" role="menu" aria-label="Text colour"><div className="ft-sw">{inkFor(isDarkPaper(editor.current || document.body)).map(([n, c]) => <button type="button" key={c} className="ft-swatch" style={{ background: c }} title={n} aria-label={`${n} text`} onClick={() => { setLastText(c); fmt('foreColor', c); setPop('') }} />)}</div></div>}
                    </span>
                    <span className="ft-pop-wrap">
                      <button type="button" className="ft-ico ft-colorbtn" aria-label="Highlight colour" title="Highlight" aria-expanded={pop === 'hi'} disabled={readOnly} onClick={() => setPop(p => (p === 'hi' ? '' : 'hi'))}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4 20 1-4 9.500-9.500 3 3L8 19l-4 1ZM13 8l3-3 3 3-3 3" /></svg><i style={{ background: lastHi }} /></button>
                      {pop === 'hi' && <div className="ft-pop" role="menu" aria-label="Highlight colour"><div className="ft-sw">{HI_COLORS.map(([n, c]) => <button type="button" key={c} className="ft-swatch" style={{ background: c }} title={`${n} highlight`} aria-label={`${n} highlight`} onClick={() => { setLastHi(c); fmt('hiliteColor', c); setPop('') }} />)}<button type="button" className="ft-swatch none" aria-label="Remove highlight" title="No highlight" onClick={() => { fmt('hiliteColor', 'transparent'); setPop('') }}>×</button></div></div>}
                    </span>
                  </div>
                  <div className="ft-group">
                    <select className="ft-select" aria-label="Font for selected text" value={selFont} disabled={readOnly} onChange={e => { if (e.target.value) { fmt('fontName', e.target.value); setSelFont(e.target.value) } }}><option value="" disabled>Font</option>{PG_FONTS.filter(f => f[3]).map(f => <option key={f[0]} value={f[3]}>{f[1]}</option>)}</select>
                    <span className="ft-size" role="group" aria-label="Font size of selected text"><button type="button" className="ft-ico" aria-label="Smaller text" title="Smaller" disabled={readOnly} onClick={() => bumpSize(-1)}>−</button><input className="ft-size-in" inputMode="numeric" list="ft-sizes" aria-label="Font size in pixels" title="Type a size in px, then press Enter" value={selSize} disabled={readOnly} onChange={e => { const v = e.target.value.replace(/[^\d]/g, ''); setSelSize(v); const t = e.nativeEvent.inputType; if (v && (!t || t === 'insertReplacementText')) applySize(v) }} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); applySize(selSize) } }} onFocus={e => e.target.select()} onBlur={e => { const n = Number(e.target.value); if (n && e.relatedTarget === null && n !== (styleAtSelection() || {}).px) applySize(n) }} /><button type="button" className="ft-ico" aria-label="Larger text" title="Larger" disabled={readOnly} onClick={() => bumpSize(1)}>+</button><datalist id="ft-sizes">{[10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].map(s => <option key={s} value={s} />)}</datalist></span>
                    
                  </div>
                  <div className="ft-group">
                    {Object.entries(AL).map(([cmd, d]) => <button type="button" key={cmd} className="ft-ico" title={cmd.replace('justify', 'Align ')} aria-label={cmd.replace('justify', 'Align ')} disabled={readOnly} onClick={() => fmt(cmd)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={d} /></svg></button>)}
                  </div>
                  <div className="ft-group">
                    <button type="button" className="ft-ico" onClick={() => fmt('insertUnorderedList')} title="Bulleted list" aria-label="Bulleted list" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => fmt('insertOrderedList')} title="Numbered list" aria-label="Numbered list" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 6h10M10 12h10M10 18h10M4 5l1.500-1v4M4 13.500c0-1 2.500-1 2.500.5S4 15.500 4 17h2.800" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => fmt('outdent')} title="Outdent" aria-label="Outdent" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16M11 10h9M11 14h9M4 18h16M7 9l-3 3 3 3" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => fmt('indent')} title="Indent" aria-label="Indent" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16M11 10h9M11 14h9M4 18h16M4 9l3 3-3 3" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => fmt('insertHorizontalRule')} title="Divider line" aria-label="Divider line" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 12h16" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => { const u = window.prompt('Link address (https://…)'); if (u && u.trim()) fmt('createLink', /^(https?:|mailto:)/i.test(u.trim()) ? u.trim() : `https://${u.trim()}`) }} title="Link" aria-label="Link" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" /></svg></button>
                    <button type="button" className="ft-ico" onClick={() => fmt('insertHTML', `<table class="n-table"><tbody>${'<tr><td><br></td><td><br></td><td><br></td></tr>'.repeat(3)}</tbody></table><p><br></p>`)} title="Insert table" aria-label="Insert table" disabled={readOnly}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 5.500h16v13H4zM4 10h16M4 14.500h16M9.500 5.500v13M14.500 5.500v13" /></svg></button>
                    <button type="button" onClick={() => fmt('removeFormat')} title="Clear formatting on the selection" disabled={readOnly}>Clear</button>
                  </div>
                  <span className="ft-spacer" />
                  <div className="ft-group ft-right">
                    <button type="button" className={`ft-page ${pgOpen ? 'active' : ''}`} aria-expanded={pgOpen} onClick={() => setPgOpen(v => !v)}>Page layout</button>
                    <button type="button" className={readOnly ? 'preview-toggle active' : 'preview-toggle'} onClick={() => setReadOnly(v => !v)}>{readOnly ? 'Edit' : 'Read only'}</button>
                  </div>
                </div></div>
                {pgOpen && <div className="n-page-panel" role="group" aria-label="Page layout">
                  <div className="pgp"><span>Font</span><div className="pgp-seg">{PG_FONTS.map(f => <button type="button" key={f[0]} className={pg.font === f[0] ? 'on' : ''} style={{ fontFamily: f[2] }} onClick={() => patchPg({ font: f[0] })}>{f[1]}</button>)}</div></div>
                  <div className="pgp"><span>Text size</span><div className="pgp-seg"><Step value={pg.size} min={10} max={40} label="page text size" onChange={v => patchPg({ size: v })} />{PG_SIZES.map(s => <button type="button" key={s} className={pg.size === s ? 'on' : ''} onClick={() => patchPg({ size: s })}>{s}</button>)}</div></div>
                  <div className="pgp"><span>Line spacing</span><div className="pgp-seg">{PG_LH.map(l => <button type="button" key={l[0]} className={pg.lh === l[0] ? 'on' : ''} onClick={() => patchPg({ lh: l[0] })}>{l[2]}</button>)}</div></div>
                  <div className="pgp"><span>Page width</span><div className="pgp-seg">{PG_W.map(w => <button type="button" key={w[0]} className={pg.width === w[0] ? 'on' : ''} onClick={() => patchPg({ width: w[0] })}>{w[2]}</button>)}</div></div>
                  <div className="pgp"><span>Margins</span><div className="pgp-seg">{PG_PAD.map(p => <button type="button" key={p[0]} className={pg.pad === p[0] ? 'on' : ''} onClick={() => patchPg({ pad: p[0] })}>{p[2]}</button>)}</div></div>
                  <div className="pgp"><span>Columns</span><div className="pgp-seg">{[1, 2].map(c => <button type="button" key={c} className={pg.cols === c ? 'on' : ''} onClick={() => patchPg({ cols: c })}>{c === 1 ? 'One' : 'Two'}</button>)}</div></div>
                  <div className="pgp"><span>Title font</span><div className="pgp-seg"><button type="button" className={pg.tfont === 'same' ? 'on' : ''} onClick={() => patchPg({ tfont: 'same' })}>Match page</button>{PG_FONTS.filter(f => f[0] !== 'theme').map(f => <button type="button" key={f[0]} className={pg.tfont === f[0] ? 'on' : ''} style={{ fontFamily: f[2] }} onClick={() => patchPg({ tfont: f[0] })}>{f[1]}</button>)}</div></div>
                  <div className="pgp"><span>Title size</span><div className="pgp-seg"><Step value={pg.tpx || 30} min={14} max={96} label="title size" onChange={v => patchPg({ tpx: v })} /></div></div>
                  <div className="pgp"><span>Title align</span><div className="pgp-seg">{[['left', 'Left'], ['center', 'Centered']].map(([v, l]) => <button type="button" key={v} className={pg.talign === v ? 'on' : ''} onClick={() => patchPg({ talign: v })}>{l}</button>)}</div></div>
                  <div className="pgp"><span>Paper</span><div className="pgp-seg">{PG_PAPER.map(p => <button type="button" key={p[0]} className={pg.paper === p[0] ? 'on' : ''} onClick={() => patchPg({ paper: p[0] })}>{p[1]}</button>)}</div></div>
                  <button type="button" className="quiet-button pgp-reset" onClick={() => patchPg({ ...PG_DEF })}>Reset page</button>
                </div>}
                <div ref={editor} className={`document-rich-editor n-body ${readOnly ? 'read-only' : ''}`} contentEditable={!readOnly} suppressContentEditableWarning data-placeholder="Start writing…" aria-label="Note content" onInput={() => touch({})} onBlur={flush} />
                <EditMenu editorRef={editor} readOnly={readOnly} fmt={fmt} onToast={onToast} onFlash={onToast} onTask={async t => { const id = await onCreateTask(t.slice(0, 140), { tags: ['notes'], due: '' }); if (id) onToast('Task added.') }} />
                <div className="n-actions">
                  <div className="n-task-wrap"><button type="button" className="outline-button" onClick={() => setTaskOpen(o => !o)} aria-expanded={taskOpen}>Add to tasks <kbd>Ctrl Shift T</kbd></button>
                    {taskOpen && <div className="n-pop"><strong>Create a task to review this note</strong><div className="t-quick-dates">{[['No date', ''], ['Today', todayKey()], ['Tomorrow', addDays(todayKey(), 1)], ['Next week', addDays(todayKey(), 7)]].map(([l, d]) => <button type="button" key={l} className={taskDue === d ? 'on' : ''} onClick={() => setTaskDue(d)}>{l}</button>)}</div><button type="button" className="primary-button" onClick={toTask}>Create task</button></div>}</div>
                  {work.taskId && <button type="button" className="quiet-button" onClick={() => onOpenTask(work.taskId)}>Open linked task</button>}
                  <button type="button" className="outline-button" onClick={toDeck} title="Turn lines like Term: definition into flashcards">Make flashcards</button>
                  <button type="button" className="quiet-button" onClick={onFocus}>Start focus session</button>
                  <NoteDownload label getNote={() => { flush(); return { title: work.title, html: editor.current?.innerHTML || '' } }} onToast={onToast} />
                  <button type="button" className="quiet-button n-del" onClick={() => removeNote(work.id)}>Delete</button>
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
