import { useEffect, useState } from 'react'
import { daysLeft, TRASH_DAYS } from './lib.js'

const KINDS = [['all', 'All'], ['doc', 'Notes'], ['deck', 'Decks'], ['card', 'Cards'], ['task', 'Tasks']]
const LABEL = { doc: 'Note', deck: 'Deck', card: 'Card', task: 'Task' }
const ago = ts => { const d = Math.floor((Date.now() - ts) / 86400000); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago` }

// Everything you delete lands here first. Restore puts it back exactly as it was; "Delete forever" removes it for good.
export default function TrashPanel({ items, initialKind = 'all', onRestore, onForever, onEmpty, onClose }) {
  const [kind, setKind] = useState(initialKind)
  const [armed, setArmed] = useState('') // id of the row (or 'all') waiting for a second click
  useEffect(() => { const key = e => { if (e.key === 'Escape') onClose() }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) }, [onClose])
  useEffect(() => { if (!armed) return; const id = window.setTimeout(() => setArmed(''), 4000); return () => window.clearTimeout(id) }, [armed])
  const counts = { all: items.length, doc: items.filter(i => i.kind === 'doc').length, deck: items.filter(i => i.kind === 'deck').length, card: items.filter(i => i.kind === 'card').length, task: items.filter(i => i.kind === 'task').length }
  const shown = items.filter(i => kind === 'all' || i.kind === kind).sort((a, b) => b.at - a.at)
  return (
    <div className="trash-scrim" onClick={onClose}>
      <div className="trash-panel" role="dialog" aria-modal="true" aria-label="Recently deleted" onClick={e => e.stopPropagation()}>
        <div className="trash-head">
          <div><h2>Recently deleted</h2><p className="muted">Kept for {TRASH_DAYS} days, then removed for good. Restore puts things back exactly as they were.</p></div>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>×</button>
        </div>
        <div className="trash-tabs" role="tablist">{KINDS.map(([id, label]) => <button type="button" role="tab" aria-selected={kind === id} key={id} className={kind === id ? 'on' : ''} onClick={() => setKind(id)}>{label}<em>{counts[id]}</em></button>)}</div>
        <div className="trash-list">
          {shown.length === 0 ? <div className="t-empty"><strong>Nothing here.</strong><span>Deleted notes, decks and tasks show up here so you can bring them back.</span></div> : shown.map(it => (
            <div className="trash-row" key={`${it.kind}:${it.id}`}>
              <span className={`trash-kind k-${it.kind}`}>{LABEL[it.kind]}</span>
              <span className="trash-main"><strong>{it.title}</strong><small>{it.sub ? `${it.sub} · ` : ''}deleted {ago(it.at)} · {daysLeft(it.at)} {daysLeft(it.at) === 1 ? 'day' : 'days'} left</small></span>
              <button type="button" className="outline-button" onClick={() => onRestore(it.kind, it.id)}>Restore</button>
              <button type="button" className={`quiet-button n-del ${armed === `${it.kind}:${it.id}` ? 'armed' : ''}`} onClick={() => { const k = `${it.kind}:${it.id}`; if (armed === k) { setArmed(''); onForever(it.kind, [it.id]) } else setArmed(k) }}>{armed === `${it.kind}:${it.id}` ? 'Click again' : 'Delete forever'}</button>
            </div>))}
        </div>
        {shown.length > 0 && <div className="trash-foot"><button type="button" className={`quiet-button n-del ${armed === 'all' ? 'armed' : ''}`} onClick={() => { if (armed === 'all') { setArmed(''); onEmpty(kind) } else setArmed('all') }}>{armed === 'all' ? `Click again to delete ${shown.length} forever` : kind === 'all' ? 'Empty recently deleted' : `Empty ${KINDS.find(k => k[0] === kind)[1].toLowerCase()}`}</button></div>}
      </div>
    </div>
  )
}
