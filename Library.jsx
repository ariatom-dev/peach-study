import { useMemo, useRef, useState } from 'react'
import { todayKey } from './lib.js'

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
  const [edit, setEdit] = useState(false); const [term, setTerm] = useState(card.term); const [def, setDef] = useState(card.definition)
  const save = () => { const t = term.trim(), d = def.trim(); if (t && d && (t !== card.term || d !== card.definition)) onPatch({ term: t, definition: d }); else { setTerm(card.term); setDef(card.definition) } setEdit(false) }
  return (
    <div className={`dk-row ${edit ? 'editing' : ''}`}>
      <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Select card ${index + 1}`} />
      <span className="dk-idx">{index + 1}</span>
      {edit ? (
        <div className="dk-edit" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) save() }}>
          <input autoFocus value={term} onChange={e => setTerm(e.target.value)} aria-label="Term" onKeyDown={e => { if (e.key === 'Escape') { setTerm(card.term); setDef(card.definition); setEdit(false) } }} />
          <textarea rows={2} value={def} onChange={e => setDef(e.target.value)} aria-label="Definition" onKeyDown={e => { if (e.key === 'Escape') { setTerm(card.term); setDef(card.definition); setEdit(false) } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() } }} />
        </div>
      ) : (
        <button type="button" className="dk-text" onClick={() => setEdit(true)} title="Click to edit"><strong>{card.term}</strong><span>{card.definition}</span>{card.note && <em>Note: {card.note}</em>}</button>
      )}
      <span className={`dk-status s-${status}`}>{status === 'new' ? 'New' : status === 'mastered' ? 'Mastered' : 'Learning'}</span>
      <button type="button" className={`dk-flag ${card.flag ? 'on' : ''}`} onClick={() => onPatch({ flag: !card.flag })} aria-pressed={!!card.flag} title="Flag this card">{card.flag ? '★' : '☆'}</button>
      <button type="button" className="t-x" onClick={onDelete} aria-label="Delete card">×</button>
    </div>
  )
}

export default function FlashcardLibrary({ decks, setDecks, openId, setOpenId, onStudy, onDeleteDeck, onToast }) {
  const sched = read('ip-card-sched', {}); const log = read('ip-review-log', [])
  const [query, setQuery] = useState(''); const [sort, setSort] = useState('recent'); const [subject, setSubject] = useState('All'); const [grid, setGrid] = useState(true)
  const [newOpen, setNewOpen] = useState(false); const [form, setForm] = useState({ name: '', subject: '' })
  const [cardQuery, setCardQuery] = useState(''); const [cardFilter, setCardFilter] = useState('all'); const [picked, setPicked] = useState([])
  const [importOpen, setImportOpen] = useState(false); const [importText, setImportText] = useState(''); const [delArmed, setDelArmed] = useState(false)
  const [term, setTerm] = useState(''); const [def, setDef] = useState(''); const termRef = useRef(null)
  const deck = decks.find(d => d.id === openId)
  const subjects = useMemo(() => [...new Set(decks.map(d => d.subject).filter(Boolean))].sort(), [decks])
  const patchDeck = (id, patch) => setDecks(cur => cur.map(d => d.id === id ? { ...d, ...patch, updatedAt: Date.now() } : d))
  const patchCard = (cardId, patch) => setDecks(cur => cur.map(d => d.id === deck.id ? { ...d, cards: d.cards.map(c => c.id === cardId ? { ...c, ...patch } : c), updatedAt: Date.now() } : d))
  const createDeck = e => { e.preventDefault(); const name = form.name.trim(); if (!name) return; const d = { id: uid(), name, subject: form.subject.trim(), cards: [], updatedAt: Date.now() }; setDecks(cur => [d, ...cur]); setForm({ name: '', subject: '' }); setNewOpen(false); setOpenId(d.id) }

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
            <select aria-label="Sort decks" value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Recently edited</option><option value="due">Most due</option><option value="name">Name</option></select>
            <div className="inline-view-switch"><button type="button" className={grid ? 'selected' : ''} onClick={() => setGrid(true)}>Cards</button><button type="button" className={!grid ? 'selected' : ''} onClick={() => setGrid(false)}>List</button></div>
            <button type="button" className="primary-button" onClick={() => setNewOpen(o => !o)}>New deck</button>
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
  const addCard = e => { e.preventDefault(); const t = term.trim(), d = def.trim(); if (!t || !d) return; setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: [...x.cards, { id: uid(), term: t, definition: d }], updatedAt: Date.now() } : x)); setTerm(''); setDef(''); termRef.current?.focus() }
  const doImport = e => {
    e.preventDefault()
    const imported = importText.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => { const parts = line.split(/\t|\s*\|\s*|\s*::\s*/); return parts.length >= 2 ? { id: uid(), term: parts[0].trim(), definition: parts.slice(1).join(' | ').trim() } : null }).filter(c => c && c.term && c.definition)
    if (imported.length) { setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: [...x.cards, ...imported], updatedAt: Date.now() } : x)); onToast(`Added ${imported.length} cards.`) } else onToast('No cards found. Put one per line as term | definition.')
    setImportText(''); setImportOpen(false)
  }
  const exportCsv = () => { const esc = v => `"${String(v).replace(/"/g, '""')}"`; const blob = new Blob([deck.cards.map(c => `${esc(c.term)},${esc(c.definition)}`).join('\n')], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${deck.name.replace(/[^\w-]+/g, '-')}.csv`; a.click(); URL.revokeObjectURL(a.href) }
  const duplicate = () => { const copy = { ...deck, id: uid(), name: `${deck.name} (copy)`, cards: deck.cards.map(c => ({ ...c, id: uid() })), updatedAt: Date.now() }; setDecks(cur => [copy, ...cur]); setOpenId(copy.id); onToast('Deck duplicated.') }
  const removePicked = () => { setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: x.cards.filter(c => !picked.includes(c.id)), updatedAt: Date.now() } : x)); setPicked([]) }

  return (
    <div className="dk-detail">
      <div className="dk-head">
        <button type="button" className="quiet-button" onClick={() => setOpenId(null)}>← All decks</button>
        <div className="dk-title"><input className="n-title" aria-label="Deck name" value={deck.name} onChange={e => patchDeck(deck.id, { name: e.target.value })} maxLength={80} /><input className="dk-subject-input" aria-label="Subject" list="dk-subjects2" placeholder="Add a subject" value={deck.subject || ''} onChange={e => patchDeck(deck.id, { subject: e.target.value })} maxLength={40} /><datalist id="dk-subjects2">{subjects.map(x => <option key={x} value={x} />)}</datalist></div>
        <div className="dk-head-actions"><button type="button" className="primary-button" disabled={!deck.cards.length} onClick={() => onStudy(deck.id)}>Study this deck</button><button type="button" className="outline-button" onClick={() => setImportOpen(o => !o)}>Import</button><button type="button" className="outline-button" onClick={exportCsv} disabled={!deck.cards.length}>Export CSV</button><button type="button" className="outline-button" onClick={duplicate}>Duplicate</button><button type="button" className={`quiet-button n-del ${delArmed ? 'armed' : ''}`} onClick={() => delArmed ? onDeleteDeck(deck.id) : setDelArmed(true)} onBlur={() => setDelArmed(false)}>{delArmed ? 'Click again to delete' : 'Delete deck'}</button></div>
      </div>
      <div className="dk-stats"><span><b>{deck.cards.length}</b> cards</span><span><b>{s.due}</b> due</span><span><b>{s.m}</b> mastered</span><span><b>{s.l}</b> learning</span><span><b>{s.n}</b> new</span><span><b>{s.flagged}</b> flagged</span><span className="mastery-bar wide"><i className="m" style={{ flex: s.m }} /><i className="l" style={{ flex: s.l }} /><i className="n" style={{ flex: s.n }} /></span></div>
      {importOpen && <form className="panel dk-import" onSubmit={doImport}><label htmlFor="dk-import">One card per line. Separate the term and definition with a tab, | or ::</label><textarea id="dk-import" rows={6} autoFocus value={importText} onChange={e => setImportText(e.target.value)} placeholder={'Mitosis | Cell division that makes two identical cells\nMeiosis | Cell division that makes gametes'} /><div className="dk-form-actions"><button className="primary-button" disabled={!importText.trim()}>Add cards</button><button type="button" className="quiet-button" onClick={() => setImportOpen(false)}>Cancel</button></div></form>}
      <form className="panel dk-add" onSubmit={addCard}>
        <div><label htmlFor="dk-term">Term or question</label><input id="dk-term" ref={termRef} value={term} onChange={e => setTerm(e.target.value)} placeholder="Prophase" /></div>
        <div><label htmlFor="dk-def">Definition or answer</label><input id="dk-def" value={def} onChange={e => setDef(e.target.value)} placeholder="Chromatin condenses into chromosomes" /></div>
        <button className="primary-button" disabled={!term.trim() || !def.trim()}>Add card</button>
      </form>
      <div className="n-bar dk-cardbar">
        <div><h2>Cards</h2><p className="muted">{cards.length === deck.cards.length ? `${deck.cards.length} in this deck` : `${cards.length} of ${deck.cards.length} shown`}. Click a card to edit it.</p></div>
        <div className="t-tools"><input type="search" className="t-search" placeholder="Search cards" aria-label="Search cards" value={cardQuery} onChange={e => setCardQuery(e.target.value)} />
          <select aria-label="Filter cards" value={cardFilter} onChange={e => setCardFilter(e.target.value)}><option value="all">All cards</option><option value="due">Due now</option><option value="new">New</option><option value="flagged">Flagged</option><option value="missed">Missed last time</option><option value="noted">Has a note</option></select>
          {picked.length > 0 && <button type="button" className="outline-button n-del" onClick={removePicked}>Delete {picked.length} selected</button>}</div>
      </div>
      <div className="panel dk-list">
        {cards.length === 0 ? <p className="muted n-none">{deck.cards.length ? 'No cards match.' : 'No cards yet. Add one above or import a list.'}</p> : cards.map(({ c, i }) => <CardRow key={c.id} card={c} index={i} status={statusOf(c)} selected={picked.includes(c.id)} onSelect={() => setPicked(p => p.includes(c.id) ? p.filter(x => x !== c.id) : [...p, c.id])} onPatch={patch => patchCard(c.id, patch)} onDelete={() => setDecks(cur => cur.map(x => x.id === deck.id ? { ...x, cards: x.cards.filter(y => y.id !== c.id), updatedAt: Date.now() } : x))} />)}
      </div>
    </div>
  )
}
