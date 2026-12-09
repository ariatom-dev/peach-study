import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import Glyph from './Glyph.jsx'
import { useKV } from './synced.js'
import { buzz } from './lib.js'
import Reader from './Reader.jsx'
import { CATEGORIES, ENTRIES, LEVELS } from './words.js'

// "Words and ideas": pick the areas you are curious about, a level, and how often a new term appears.
// The same term never repeats until the pool is used up. Saved terms stay in the Saved tab.
const EVERY = [['day', 'Daily', 24], ['6h', 'Every 6 h', 6], ['3h', 'Every 3 h', 3], ['1h', 'Hourly', 1]]
const DEFAULTS = { cats: ['Anatomy & Physiology'], level: 0, every: 'day', saved: [], bumpSlot: -1, bump: 0, likes: {}, anyDay: '', anyN: 0 }
const MAX_ANOTHER = 5
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }
const slotNow = step => { const d = new Date(); const day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); return step >= 24 ? day : day * Math.floor(24 / step) + Math.floor(d.getHours() / step) }

export default function WordsWidget() {
  const [st, setSt] = useKV('ip-words', DEFAULTS)
  const s = { ...DEFAULTS, ...(st || {}) }
  const [tab, setTab] = useState('today')
  const [q, setQ] = useState('')
  const [more, setMore] = useState(false)
  useEffect(() => {
    if (!more) return undefined
    const key = e => { if (e.key === 'Escape') setMore(false) }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [more])
  const step = (EVERY.find(e => e[0] === s.every) || EVERY[0])[2]
  const patch = p => setSt(cur => ({ ...DEFAULTS, ...(cur || {}), ...p }))
  const pool = useMemo(() => s.cats.flatMap(c => ENTRIES[c] || []).filter(e => !s.level || e.level === s.level).sort((a, b) => (hash(a.term) % 1000 - 450 * Math.max(-1, Math.min(2, (s.likes || {})[a.cat] || 0))) - (hash(b.term) % 1000 - 450 * Math.max(-1, Math.min(2, (s.likes || {})[b.cat] || 0)))), [s.cats.join('|'), s.level, JSON.stringify(s.likes || {})]) // eslint-disable-line react-hooks/exhaustive-deps
  const slot = slotNow(step)
  const offset = s.bumpSlot === slot ? s.bump : 0
  const item = pool.length ? pool[(slot + offset) % pool.length] : null
  const key = item ? `${item.cat}:${item.term}` : ''
  const saved = s.saved.includes(key)
  const usedToday = s.anyDay === todayStr() ? s.anyN : 0
  const like = d => { buzz(6); patch({ likes: { ...(s.likes || {}), [item.cat]: ((s.likes || {})[item.cat] || 0) + d } }) }
  const toggleCat = c => patch({ cats: s.cats.includes(c) ? s.cats.filter(x => x !== c) : [...s.cats, c] })
  const shown = CATEGORIES.filter(c => c.toLowerCase().includes(q.trim().toLowerCase()))
  const savedItems = s.saved.map(k => { const [cat, ...r] = k.split(':'); return (ENTRIES[cat] || []).find(e => e.term === r.join(':')) }).filter(Boolean)

  return (
    <>
      <div className="panel-heading wd-head"><div><h2>Learn</h2></div>
        <div className="wd-tabs" role="tablist" aria-label="Learn">{[['today', 'Today'], ['topics', 'Topics'], ['saved', 'Saved']].map(([id, l]) => <button type="button" role="tab" key={id} aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{l}</button>)}</div></div>
      {tab === 'today' && (item ? <div className="wd-card" key={key}>
        <div className="wd-meta"><span>{item.cat}</span><i>{LEVELS[item.level - 1]}</i></div>
        <strong className="wd-term">{item.term}</strong>
        <p className="wd-text">{item.text}</p>
        <div className="wd-actions">
          <button type="button" className={`wd-save ${saved ? 'on' : ''}`} aria-pressed={saved} onClick={() => { buzz(6); patch({ saved: saved ? s.saved.filter(x => x !== key) : [...s.saved, key] }) }}><Glyph name="star" size={15} />{saved ? 'Saved' : 'Save'}</button>
          <button type="button" className="quiet-button" onClick={() => setMore(m => !m)} aria-expanded={more}>Read more</button>
          <button type="button" className="quiet-button" disabled={usedToday >= MAX_ANOTHER} title={usedToday >= MAX_ANOTHER ? 'That is enough for today. Come back tomorrow.' : `${MAX_ANOTHER - usedToday} more today`} onClick={() => { buzz(5); setMore(false); patch({ bumpSlot: slot, bump: offset + 1, anyDay: todayStr(), anyN: usedToday + 1 }) }}>{usedToday >= MAX_ANOTHER ? 'Tomorrow' : 'Another'}</button>
        </div>
        <div className="wd-like"><span className="muted">Was this interesting?</span><button type="button" onClick={() => like(1)}>Yes, more like this</button><button type="button" onClick={() => like(-1)}>Not really</button></div>
        {more && createPortal(
          <div className="pbx-back" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setMore(false) }}>
            <div className="pbx-modal wd-modal" role="dialog" aria-label={item.term}>
              <header className="pbx-head"><div className="pbx-htitle"><h3>{item.term}</h3><p>{item.cat} · {LEVELS[item.level - 1]}</p></div><div className="pbx-hbtns"><button type="button" className="pbx-ib" title="Close" aria-label="Close" onClick={() => setMore(false)}><Glyph name="close" size={17} /></button></div></header>
              <div className="pbx-scroll"><Reader item={item} /></div>
            </div>
          </div>, document.querySelector('.app-shell') || document.body)}
      </div> : <div className="wd-empty"><p className="muted">Choose at least one topic to start.</p><button type="button" className="outline-button" onClick={() => setTab('topics')}>Pick topics</button></div>)}
      {tab === 'topics' && <div className="wd-topics">
        <div className="wd-set"><div className="wd-seg" role="group" aria-label="Level">{[[0, 'Mixed'], [1, 'Beginner'], [2, 'Mid'], [3, 'Advanced']].map(([v, l]) => <button type="button" key={v} className={s.level === v ? 'on' : ''} onClick={() => patch({ level: v })}>{l}</button>)}</div>
          <div className="wd-seg" role="group" aria-label="How often">{EVERY.map(([id, l]) => <button type="button" key={id} className={s.every === id ? 'on' : ''} onClick={() => patch({ every: id })}>{l}</button>)}</div></div>
        <input className="wd-search" value={q} onChange={e => setQ(e.target.value)} placeholder={`Search ${CATEGORIES.length} topics`} aria-label="Search topics" />
        <div className="wd-chips">{shown.map(c => <button type="button" key={c} className={s.cats.includes(c) ? 'on' : ''} aria-pressed={s.cats.includes(c)} onClick={() => toggleCat(c)}>{c}</button>)}{!shown.length && <span className="muted">No match.</span>}</div>
        <small className="muted">{s.cats.length} selected · {pool.length} terms in your pool</small>
      </div>}
      {tab === 'saved' && (savedItems.length ? <ul className="wd-saved">{savedItems.map(e => <li key={`${e.cat}${e.term}`}><div><strong>{e.term}</strong><small>{e.cat}</small><p>{e.text}</p></div><button type="button" className="nt-x" aria-label={`Remove ${e.term}`} onClick={() => patch({ saved: s.saved.filter(x => x !== `${e.cat}:${e.term}`) })}>×</button></li>)}</ul> : <div className="wd-empty"><p className="muted">Terms you save show up here.</p></div>)}
    </>
  )
}
