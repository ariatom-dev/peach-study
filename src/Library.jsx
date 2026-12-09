import { useMemo, useRef, useState } from 'react'
import { todayKey } from './lib.js'
import Select from './Select.jsx'
import MathPad from './MathPad.jsx'
import { parseDeckText, resolveImages, toCsv, toJson, template, download, fileBase } from './deckio.js'
import { MathText, fix, onMathInput, parseCards } from './math.js'
import CardExtras, { cleanExtras } from './CardExtras.jsx'
import { fileToImage, imageFilesFrom, nameFromFile } from './cardmedia.js'

const read = (k, f) => { try { return JSON.parse(window.localStorage.getItem(k)) ?? f } catch { return f } }
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const ago = ts => { if (!ts) return 'Not studied yet'; const d = Math.floor((Date.now() - ts) / 86400000); return d <= 0 ? 'Studied today' : d === 1 ? 'Studied yesterday' : `Studied ${d} days ago` }

function stat(deck, sched, log) {
  const today = todayKey(); let m = 0, l = 0, n = 0, due = 0
  deck.cards.forEach(c => { const s = sched[`${deck.id}:${c.id}`]; if (!s) { n++; due++ } else { if (s.interval >= 7) m++; else l++; if (s.due <= today) due++ } })
  let last = 0; log.forEach(e => { if (e.d === deck.id && e.t > last) last = e.t })
  return { m, l, n, due, last, flagged: deck.cards.filter(c => c.flag).length }
}

function CardRow({ card, index, status, selected, onSelect, onPatch, onDelete }) {
  const [edit, setEdit] = useState(false); const [term, setTerm] = useState(card.term); const [def, setDef] = useState(card.definition); const keep = useRef(false)
  const [ex, setEx] = useState({ image: card.image || '', hint: card.hint || '', choices: card.choices || [] })
  const save = () => { const t = fix(term.trim()), d = fix(def.trim()); const x = cleanExtras(ex); const changed = t !== card.term || d !== card.definition || x.image !== (card.image || '') || x.hint !== (card.hint || '') || x.choices.join('\n') !== (card.choices || []).join('\n'); if (t && d && changed) onPatch({ term: t, definition: d, ...x }); else { setTerm(card.term); setDef(card.definition); setEx({ image: card.image || '', hint: card.hint || '', choices: card.choices || [] }) } setEdit(false) }
  return (
    <div className={`dk-row ${edit ? 'editing' : ''}`}>
      <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select card ${index + 1}`} />
      <span className="dk-idx">{index + 1}</span>
      {edit ? (
        <div className="dk-edit" onPaste={e => { const f = imageFilesFrom(e.clipboardData?.files)[0]; if (f) { e.preventDefault(); fileToImage(f).then(img => setEx(cur => ({ ...cur, image: img }))).catch(() => {}) } }} onPointerDownCapture={() => { keep.current = true }} onBlur={e => { if (keep.current) { keep.current = false; return } if (!e.currentTarget.contains(e.relatedTarget)) save() }}>
          <input autoFocus data-math="1" value={term} onChange={e => onMathInput(e, setTerm)} aria-label="Term" onKeyDown={e => { if (e.key === 'Escape') { setTerm(card.term); setDef(card.definition); setEdit(false) } }} />
          <textarea rows={2} data-math="1" value={def} onChange={e => onMathInput(e, setDef)} aria-label="Definition" onKeyDown={e => { if (e.key === 'Escape') { setTerm(card.term); setDef(card.definition); setEdit(false) } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() } }} />
          <CardExtras compact {...ex} onChange={patch => setEx(cur => ({ ...cur, ...patch }))} />
          <div className="dk-edit-bar"><MathPad /><button type="button" className="primary-button" onClick={save}>Save</button></div>
        </div>
      ) : (
        <button type="button" className="dk-text" onClick={() => setEdit(true)} title="Click to edit">{card.image && <img className="dk-thumb" src={card.image} alt="" />}<strong><MathText text={card.term} /></strong><span><MathText text={card.definition} /></span>{(card.hint || (card.choices || []).length > 0) && <small className="dk-badges">{card.hint && <i>Hint</i>}{(card.choices || []).length > 0 && <i>{card.choices.length} custom option{card.choices.length === 1 ? '' : 's'}</i>}</small>}{card.note && <em>Note: <MathText text={card.note} /></em>}</button>
      )}
      <span className={`dk-status s-${status}`}>{status === 'new' ? 'New' : status === 'mastered' ? 'Mastered' : 'Learning'}</span>
      <button type="button" className={`dk-flag ${card.flag ? 'on' : ''}`} onClick={() => onPatch({ flag: !card.flag })} aria-pressed={!!card.flag} title="Flag this card">{card.flag ? '★' : '☆'}</button>
      <button type="button" className="t-x" onClick={onDelete} aria-label="Delete card">×</button>
    </div>
  )
}

export default function FlashcardLibrary({ onQuiz, onSchedule, decks, setDecks, openId, setOpenId, onStudy, onDeleteDeck, onStash, onOpenTrash, trashCount = 0, onToast }) {
  const sched = read('ip-card-sched', {}); const log = read('ip-review-log', [])
  const [query, setQuery] = useState(''); const [sort, setSort] = useState('recent'); const [subject, setSubject] = useState('All'); const [grid, setGrid] = useState(true)
  const [newOpen, setNewOpen] = useState(false); const [form, setForm] = useState({ name: '', subject: '' })
  const [cardQuery, setCardQuery] = useState(''); const [cardFilter, setCardFilter] = useState('all'); const [picked, setPicked] = useState([])
  const [newEx, setNewEx] = useState({ image: '', hint: '', choices: [] }); const [moreOpen, setMoreOpen] = useState(false)
  const imgFolder = useRef(null)
  const addImageCards = async files => {
    const list = imageFilesFrom(files); if (!list.length) { onToast('Pick one or more image files.'); return }
    const made = []
    for (const f of list.slice(0, 80)) { try { made.push({ id: uid(), term: 'What is this?', definition: nameFromFile(f), image: await fileToImage(f) }) } catch { /* skip unreadable file */ } }
    if (made.length) { setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: [...x.cards, ...made], updatedAt: Date.now() } : x)); onToast(`Added ${made.length} picture card${made.length === 1 ? '' : 's'}. Each file name became the answer; click a card to change it.`) }
  }
  const [importOpen, setImportOpen] = useState(false); const [importText, setImportText] = useState('')
  const [importPics, setImportPics] = useState([]); const [importMode, setImportMode] = useState('add'); const [exportOpen, setExportOpen] = useState(false)
  const [term, setTerm] = useState(''); const [def, setDef] = useState(''); const termRef = useRef(null)
  const deck = decks.find(d => d.id === openId)
  const subjects = useMemo(() => [...new Set(decks.map(d => d.subject).filter(Boolean))].sort(), [decks])
  const patchDeck = (id, patch) => setDecks(cur => cur.map(d => d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d))
  const patchCard = (cardId, patch) => setDecks(cur => cur.map(d => d.id === deck.id ? { ...d, cards: d.cards.map(c => c.id === cardId ? { ...c, ...patch } : c), updatedAt: Date.now() } : d))
  const createDeck = e => { e.preventDefault(); const name = form.name.trim(); if (!name) return; const d = { id: uid(), name, subject: form.subject.trim(), cards: [], updatedAt: Date.now() }; setDecks(cur => [d, ...cur]); setForm({ name: '', subject: '' }); setNewOpen(false); setOpenId(d.id) }

  const preview = useMemo(() => { const p = importText.trim() ? parseDeckText(importText, () => 'x') : []; return { n: p.length, img: p.filter(c => c.image).length, hint: p.filter(c => c.hint).length, ch: p.filter(c => c.choices?.length).length } }, [importText])

  if (!deck) {
    const q = query.trim().toLowerCase()
    const rows = decks.map(d => ({ d, s: stat(d, sched, log) })).filter(({ d }) => (subject === 'All' || d.subject === subject) && (!q || `${d.name} ${d.subject}`.toLowerCase().includes(q)))
      .sort((a, b) => sort === 'name' ? a.d.name.localeCompare(b.d.name) : sort === 'due' ? b.s.due - a.s.due : (b.d.updatedAt || 0) - (a.d.updatedAt || 0))
    const totalDue = decks.reduce((n, d) => n + stat(d, sched, log).due, 0)
    return (
      <div className="dk-lib">
        <div className="n-bar">
          <div><h2>Your decks</h2><p className="muted">{decks.length} {decks.length === 1 ? 'deck' : 'decks'}{decks.length > 0 ? ` · ${totalDue} cards due` : ''}</p></div>
          <div className="t-tools">
            <input type="search" className="t-search" placeholder="Search decks" aria-label="Search decks" value={query} onChange={e => setQuery(e.target.value)} />
            <Select aria-label="Sort decks" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently edited</option><option value="due">Most due</option><option value="name">Name</option></Select>
            <div className="inline-view-switch"><button type="button" className={grid ? 'selected' : ''} onClick={() => setGrid(true)}>Cards</button><button type="button" className={!grid ? 'selected' : ''} onClick={() => setGrid(false)}>List</button></div>
            {trashCount > 0 && <button type="button" className="quiet-button trash-link" onClick={onOpenTrash}>Recently deleted ({trashCount})</button>}<button type="button" className="primary-button" onClick={() => setNewOpen(o => !o)}>New deck</button>
          </div>
        </div>
        {subjects.length > 0 && <div className="dk-chips"><button type="button" className={subject === 'All' ? 'on' : ''} onClick={() => setSubject('All')}>All</button>{subjects.map(s => <button type="button" key={s} className={subject === s ? 'on' : ''} onClick={() => setSubject(s)}>{s}</button>)}</div>}
        {newOpen && <form className="panel dk-new" onSubmit={createDeck}><div><label htmlFor="dk-name">Deck name</label><input id="dk-name" autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Cell division" maxLength={80} /></div><div><label htmlFor="dk-subject">Subject</label><input id="dk-subject" list="dk-subjects" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="e.g. Biology" maxLength={40} /><datalist id="dk-subjects">{subjects.map(s => <option key={s} value={s} />)}</datalist></div><button className="primary-button" disabled={!form.name.trim()}>Create deck</button></form>}
        {decks.length === 0 && !newOpen ? <div className="t-empty"><strong>No decks yet.</strong><span>Create a deck, then add cards one at a time or paste a list. You can also turn a note into flashcards from the Notes page.</span></div>
          : <div className={grid ? 'dk-grid' : 'dk-rows'}>{rows.map(({ d, s }) => (
            <article className={`dk-card ${grid ? '' : 'row'}`} key={d.id}>
              <button type="button" className="dk-open" onClick={() => { setOpenId(d.id); setPicked([]); setCardFilter('all'); setCardQuery('') }}>
                <span className="dk-subject">{d.subject || 'No subject'}</span>
                <strong>{d.name}</strong>
                <span className="dk-meta">{d.cards.length} {d.cards.length === 1 ? 'card' : 'cards'}{s.due > 0 ? ` · ${s.due} due` : ''}{s.flagged ? ` · ${s.flagged} flagged` : ''}</span>
                <span className="mastery-bar" title={`${s.m} mastered, ${s.l} learning, ${s.n} new`}><i className="m" style={{ flex: s.m }} /><i className="l" style={{ flex: s.l }} /><i className="n" style={{ flex: s.n || (d.cards.length ? 0 : 1) }} /></span>
                <small>{ago(s.last)}</small>
              </button>
              <button type="button" className="primary-button dk-study" disabled={!d.cards.length} onClick={() => onStudy(d.id)}>Study</button>
              <button type="button" className="outline-button dk-quiz" disabled={d.cards.length < 2} onClick={() => onQuiz?.(d.id)} title="A quick 5-question quiz">Quiz</button>
              <button type="button" className="row-del dk-del" onClick={() => onDeleteDeck(d.id)} aria-label={`Delete deck ${d.name}`} title="Delete (you can undo)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2a1 1 0 0 0 1 .8h8a1 1 0 0 0 1-.8L18 7M9 7V4.5h6V7" /></svg></button>
            </article>))}
            {rows.length === 0 && decks.length > 0 && <p className="muted n-none">No decks match.</p>}</div>}
      </div>
    )
  }

  const s = stat(deck, sched, log); const today = todayKey()
  const lastR = {}; log.forEach(e => { if (e.d === deck.id) lastR[e.c] = e.r })
  const statusOf = c => { const x = sched[`${deck.id}:${c.id}`]; return !x ? 'new' : x.interval >= 7 ? 'mastered' : 'learning' }
  const isDue = c => { const x = sched[`${deck.id}:${c.id}`]; return !x || x.due <= today }
  const q = cardQuery.trim().toLowerCase()
  const cards = deck.cards.map((c, i) => ({ c, i })).filter(({ c }) => (cardFilter === 'all' || (cardFilter === 'flagged' && c.flag) || (cardFilter === 'due' && isDue(c)) || (cardFilter === 'new' && statusOf(c) === 'new') || (cardFilter === 'missed' && lastR[c.id] === 'again') || (cardFilter === 'noted' && c.note)) && (!q || `${c.term} ${c.definition} ${c.note || ''}`.toLowerCase().includes(q)))
  const addCard = e => { e.preventDefault(); const t = fix(term.trim()), d = fix(def.trim()); if (!t || !d) return; const xx = cleanExtras(newEx); setNewEx({ image: '', hint: '', choices: [] }); setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: [...x.cards, { id: uid(), term: t, definition: d, ...(xx.image ? { image: xx.image } : {}), ...(xx.hint ? { hint: xx.hint } : {}), ...(xx.choices.length ? { choices: xx.choices } : {}) }], updatedAt: Date.now() } : x)); setTerm(''); setDef(''); termRef.current?.focus() }
  const doImport = async e => {
    e.preventDefault()
    const parsed = parseDeckText(importText, uid)
    if (!parsed.length) { onToast('No cards found. Use the template, or put one per line as term | definition.'); return }
    const { cards: imported, missing } = await resolveImages(parsed, importPics, deck.cards)
    setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: importMode === 'replace' ? imported : [...x.cards, ...imported], updatedAt: Date.now() } : x))
    onToast(`${importMode === 'replace' ? 'Replaced the deck with' : 'Added'} ${imported.length} cards${missing ? `. ${missing} picture${missing === 1 ? '' : 's'} not found: add the files and import again` : ''}.`)
    setImportText(''); setImportPics([]); setImportOpen(false)
  }
  const pasteInto = e => {
    const files = imageFilesFrom(e.clipboardData?.files || []); if (!files.length) return
    e.preventDefault(); const ta = e.currentTarget; const at = ta.selectionStart ?? importText.length; const base = importPics.length
    const named = files.map((f, i) => new File([f], `pasted-${base + i + 1}.${(f.type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type: f.type }))
    setImportPics(cur => [...cur, ...named])
    const ins = named.map(f => `${at > 0 && importText[at - 1] !== '\n' ? '\n' : ''}img: ${f.name.replace(/\.[a-z0-9]+$/i, '')}\n`).join('')
    setImportText(importText.slice(0, at) + ins + importText.slice(ta.selectionEnd ?? at))
    onToast(`Picture attached to the card above it (${named.length}).`)
  }
  const duplicate = () => { const copy = { ...deck, id: uid(), name: `${deck.name} (copy)`, cards: deck.cards.map(c => ({ ...c, id: uid() })), updatedAt: Date.now() }; setDecks(cur => [copy, ...cur]); setOpenId(copy.id); onToast('Deck duplicated.') }
  // Cards go to Recently deleted (and the toast offers Undo), so a slip never loses work.
  const deleteCards = list => { const entries = deck.cards.map((card, index) => ({ card, index })).filter(e => list.includes(e.card.id)); if (!entries.length) return; setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: x.cards.filter(c => !list.includes(c.id)), updatedAt: Date.now() } : x)); setPicked(p => p.filter(id => !list.includes(id))); onStash?.(deck.id, deck.name, entries) }
  const removePicked = () => deleteCards(picked)
  const launch = kind => { try { window.localStorage.setItem('ip-study-kind', JSON.stringify(kind)) } catch { /* optional */ } onStudy(deck.id) }

  return (
    <div className="dk-detail">
      <div className="dk-head">
        <button type="button" className="quiet-button" onClick={() => setOpenId(null)}>← All decks</button>
        <div className="dk-title"><input className="n-title" aria-label="Deck name" value={deck.name} onChange={e => patchDeck(deck.id, { name: e.target.value })} maxLength={80} /><input className="dk-subject-input" aria-label="Subject" list="dk-subjects2" placeholder="Add a subject" value={deck.subject || ''} onChange={e => patchDeck(deck.id, { subject: e.target.value })} maxLength={40} /><datalist id="dk-subjects2">{subjects.map(x => <option key={x} value={x} />)}</datalist></div>
        <div className="dk-head-actions"><button type="button" className="primary-button" disabled={!deck.cards.length} onClick={() => onStudy(deck.id)}>Study this deck</button><button type="button" className="outline-button" disabled={!deck.cards.length} onClick={() => launch('learn')}>Learn</button><button type="button" className="outline-button" disabled={deck.cards.length < 2} onClick={() => onQuiz?.(deck.id)}>Mini quiz</button><button type="button" className="outline-button" disabled={!deck.cards.length} onClick={() => launch('test')}>Practice test</button><button type="button" className="outline-button" onClick={() => onSchedule?.(deck.id)}>Schedule</button><button type="button" className="outline-button" onClick={() => setImportOpen(o => !o)}>Import</button><span className="dk-export"><button type="button" className="outline-button" disabled={!deck.cards.length} aria-expanded={exportOpen} onClick={() => setExportOpen(o => !o)}>Export ▾</button>{exportOpen && <div className="dk-export-menu" role="menu"><button type="button" role="menuitem" onClick={() => { download(`${fileBase(deck)}.csv`, toCsv(deck), 'text/csv'); setExportOpen(false) }}><b>Spreadsheet (.csv)</b><small>Term, definition, hint, wrong answers, picture. Edit it anywhere, then import it back.</small></button><button type="button" role="menuitem" onClick={() => { download(`${fileBase(deck)}.json`, toJson(deck), 'application/json'); setExportOpen(false) }}><b>Full backup (.json)</b><small>Everything including the pictures, in one file.</small></button></div>}</span><button type="button" className="outline-button" onClick={duplicate}>Duplicate</button><button type="button" className="quiet-button n-del" onClick={() => onDeleteDeck(deck.id)}>Delete deck</button></div>
      </div>
      <div className="dk-stats"><span><b>{deck.cards.length}</b> cards</span><span><b>{s.due}</b> due</span><span><b>{s.m}</b> mastered</span><span><b>{s.l}</b> learning</span><span><b>{s.n}</b> new</span><span><b>{s.flagged}</b> flagged</span><span className="mastery-bar wide"><i className="m" style={{ flex: s.m }} /><i className="l" style={{ flex: s.l }} /><i className="n" style={{ flex: s.n }} /></span></div>
      {importOpen && <form className="panel dk-import" onSubmit={doImport}><label htmlFor="dk-import">{'One card per line: term | definition (a tab, :: or a comma works too). Under a card you can add " a hint, 1| 2| 3| your own wrong answers, and img: a picture. Math like \\alpha or x^2 becomes real symbols.'}</label><details className="dk-import-help"><summary>Bringing decks from Google, Quizlet or Anki</summary><ul><li><b>Paste with codes:</b> one card per line (<code>term | definition</code>), then lines under it: <code>" hint text</code> (or <code>?</code> or <code>hint:</code>) for a hint, <code>1| answer</code>, <code>2| answer</code>, <code>3| answer</code> for your own wrong answers, and <code>img: link-or-file-name</code> for a picture. You can also paste a copied picture straight into the box and it attaches to the card above.</li><li><b>All details at once:</b> use a sheet with a header row: <code>Term, Definition, Hint, Wrong answers, Image</code> (any order). Separate wrong answers with <code>;</code>. For pictures put a link, or a file name and then choose the picture files. Export your deck, edit the file, and import it back with “Replace deck”.</li><li><b>Google Sheets:</b> File ▸ Download ▸ CSV (or select the two columns, copy, and paste here).</li><li><b>Google NotebookLM / Docs:</b> copy the flashcards and paste them. “Front: … Back: …”, “Q: … A: …” and tables are all recognised. NotebookLM has no direct export, so copy and paste is the way.</li><li><b>Quizlet:</b> open the set ▸ ⋯ ▸ Export, copy, paste. <b>Anki:</b> File ▸ Export ▸ Notes as plain text, then load the file.</li></ul></details><textarea id="dk-import" rows={8} autoFocus data-math="1" value={importText} onChange={e => setImportText(e.target.value)} onPaste={pasteInto} placeholder={'Mitosis | Cell division that makes two identical cells\n" Think: one becomes two\n1| Meiosis\n2| Osmosis\nimg: mitosis.png\n\nQuadratic formula | x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}\nArea of a circle | A = \\pi r^2'} />{preview.n > 0 && <p className="muted dk-preview">Found <b>{preview.n}</b> cards{preview.hint ? <> · {preview.hint} with hints</> : null}{preview.ch ? <> · {preview.ch} with your own options</> : null}{preview.img ? <> · {preview.img} with pictures</> : null}</p>}<div className="dk-import-opts"><label className="outline-button dk-file">Load a file (.csv, .tsv, .txt, .md, .json)<input type="file" accept=".txt,.csv,.tsv,.md,.json,text/plain,text/csv,application/json" hidden onChange={async e => { const f = e.target.files?.[0]; if (f) { try { setImportText(await f.text()) } catch { onToast('Could not read that file.') } } e.target.value = '' }} /></label><label className="outline-button dk-file">{importPics.length ? `${importPics.length} picture files chosen` : 'Add picture files'}<input type="file" accept="image/*" multiple hidden onChange={e => { setImportPics(Array.from(e.target.files || [])); e.target.value = '' }} /></label><button type="button" className="quiet-button" onClick={() => download('deck-template.csv', template(), 'text/csv')}>Download template</button></div><div className="dk-form-actions"><div className="segmented-settings" role="group" aria-label="Import mode"><button type="button" className={importMode === 'add' ? 'active' : ''} onClick={() => setImportMode('add')}>Add to deck</button><button type="button" className={importMode === 'replace' ? 'active' : ''} onClick={() => setImportMode('replace')}>Replace deck</button></div><MathPad /><button className="primary-button" disabled={!importText.trim()}>{importMode === 'replace' ? 'Replace cards' : 'Add cards'}</button><button type="button" className="quiet-button" onClick={() => setImportOpen(false)}>Cancel</button></div></form>}
      <form className="panel dk-add" onSubmit={addCard} onPaste={e => { const f = imageFilesFrom(e.clipboardData?.files)[0]; if (f) { e.preventDefault(); fileToImage(f).then(img => { setNewEx(cur => ({ ...cur, image: img })); setMoreOpen(true) }).catch(() => onToast('Could not read that image.')) } }}>
        <div><label htmlFor="dk-term">Term or question</label><input id="dk-term" ref={termRef} data-math="1" value={term} onChange={e => onMathInput(e, setTerm)} placeholder="Prophase" /></div>
        <div><label htmlFor="dk-def">Definition or answer</label><input id="dk-def" data-math="1" value={def} onChange={e => onMathInput(e, setDef)} placeholder="Chromatin condenses into chromosomes" /></div>
        <button className="primary-button" disabled={!term.trim() || !def.trim()}>Add card</button>
        <div className="dk-add-more"><button type="button" className="quiet-button" aria-expanded={moreOpen} onClick={() => setMoreOpen(o => !o)}>{moreOpen || newEx.image || newEx.hint || newEx.choices.length ? '− Picture, hint and options' : '＋ Picture, hint and options'}</button><button type="button" className="quiet-button" onClick={() => imgFolder.current?.click()}>＋ Add cards from many pictures</button><input ref={imgFolder} type="file" accept="image/*" multiple hidden onChange={e => { addImageCards(e.target.files); e.target.value = '' }} />{(moreOpen || newEx.image || newEx.hint || newEx.choices.length > 0) && <CardExtras {...newEx} onChange={patch => setNewEx(cur => ({ ...cur, ...patch }))} />}</div>
      </form>
      <MathPad label="Math symbols" />
      <div className="n-bar dk-cardbar">
        <div><h2>Cards</h2><p className="muted">{cards.length === deck.cards.length ? `${deck.cards.length} in this deck` : `${cards.length} of ${deck.cards.length} shown`}. Click a card to edit it.</p></div>
        <div className="t-tools"><input type="search" className="t-search" placeholder="Search cards" aria-label="Search cards" value={cardQuery} onChange={e => setCardQuery(e.target.value)} />
          <Select aria-label="Filter cards" value={cardFilter} onChange={e => setCardFilter(e.target.value)}><option value="all">All cards</option><option value="due">Due now</option><option value="new">New</option><option value="flagged">Flagged</option><option value="missed">Missed last time</option><option value="noted">Has a note</option></Select>
          {picked.length > 0 && <button type="button" className="outline-button n-del" onClick={removePicked}>Delete {picked.length} selected</button>}</div>
      </div>
      <div className="panel dk-list">
        {cards.length === 0 ? <p className="muted n-none">{deck.cards.length ? 'No cards match.' : 'No cards yet. Add one above or import a list.'}</p> : cards.map(({ c, i }) => <CardRow key={c.id} card={c} index={i} status={statusOf(c)} selected={picked.includes(c.id)} onSelect={() => setPicked(p => p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id])} onPatch={patch => patchCard(c.id, patch)} onDelete={() => deleteCards([c.id])} />)}
      </div>
    </div>
  )
}
