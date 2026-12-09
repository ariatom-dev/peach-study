import { useEffect, useRef, useState } from 'react'

// Top-left page switcher: shows where you are, opens a small menu to jump anywhere.
const ITEMS = [['home', 'home', 'Overview'], ['tasks', 'tasks', 'Tasks'], ['calendar', 'calendar', 'Calendar'], ['focus', 'focus', 'Focus'], ['flashcards', 'cards', 'Study'], ['documents', 'notebook', 'Notes'], ['insights', 'insights', 'Insights'], ['settings', 'settings', 'Settings']]

export default function PageMenu({ page, heading, onGo, Icon }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const down = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  const cur = ITEMS.find(i => i[0] === page) || ITEMS[0]
  return (
    <div className="pm" ref={ref}>
      <button type="button" className={`page-pill pm-btn ${open ? 'open' : ''}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Icon name={cur[1]} /><strong>{heading}</strong>
        <svg className="pm-chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && <div className="pm-menu" role="menu">
        {ITEMS.map(([id, icon, label]) => (
          <button type="button" role="menuitem" key={id} className={id === page ? 'on' : ''} onClick={() => { setOpen(false); if (id !== page) onGo(id) }}>
            <Icon name={icon} /><span>{label}</span>{id === page && <i aria-hidden="true" />}
          </button>
        ))}
      </div>}
    </div>
  )
}
