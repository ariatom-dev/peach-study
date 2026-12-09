import { Children, Fragment, isValidElement, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Drop-in replacement for <select>. Same children (<option value>), same onChange(e.target.value),
// but the menu is themed, keyboard friendly, searchable when long, and never clipped by a panel.

const textOf = node => Children.toArray(node).map(n => (typeof n === 'string' || typeof n === 'number') ? String(n) : isValidElement(n) ? textOf(n.props.children) : '').join('')

function collect(children, out = [], group = '') {
  Children.forEach(children, child => {
    if (!isValidElement(child)) return
    if (child.type === Fragment) return collect(child.props.children, out, group)
    if (child.type === 'optgroup') return collect(child.props.children, out, child.props.label || '')
    if (child.type === 'option') {
      const label = textOf(child.props.children)
      out.push({ value: String(child.props.value ?? label), label, disabled: !!child.props.disabled, group })
    }
  })
  return out
}

function Chevron() {
  return <svg className="sel-chev" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
}
function Tick() {
  return <svg className="sel-tick" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="m4.5 10.5 3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

export default function Select({ value, onChange, children, className = '', id, disabled, placeholder, style, 'aria-label': ariaLabel, title }) {
  const options = useMemo(() => collect(children), [children])
  const cur = String(value ?? '')
  const selected = options.find(o => o.value === cur)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const [pos, setPos] = useState(null)
  const trigger = useRef(null), menu = useRef(null), typed = useRef({ s: '', t: 0 })
  const uid = useId()
  const searchable = options.length > 12
  const visible = useMemo(() => { const q = query.trim().toLowerCase(); return q ? options.filter(o => o.label.toLowerCase().includes(q)) : options }, [options, query])

  const close = (refocus = true) => { setOpen(false); setQuery(''); if (refocus) trigger.current?.focus() }
  const choose = o => { if (!o || o.disabled) return; close(); if (o.value !== cur) onChange?.({ target: { value: o.value }, currentTarget: { value: o.value } }) }
  const openMenu = () => { if (disabled) return; const i = visible.findIndex(o => o.value === cur); setActive(i < 0 ? 0 : i); setOpen(true) }

  // Place the menu under the button (or above it when there is no room), in viewport coordinates.
  const place = () => {
    const el = trigger.current; if (!el) return
    const r = el.getBoundingClientRect()
    const shell = el.closest('.app-shell'); const zoom = shell ? (parseFloat(getComputedStyle(shell).zoom) || 1) : 1
    const vh = window.innerHeight, vw = window.innerWidth
    const below = vh - r.bottom - 12, above = r.top - 12
    const flip = below < 200 && above > below
    const room = Math.max(140, flip ? above : below)
    const width = Math.max(r.width, 180)
    const left = Math.min(Math.max(8, r.left), vw - width - 8)
    setPos({ left: left / zoom, width: width / zoom, maxHeight: Math.min(340, room) / zoom, ...(flip ? { bottom: (vh - r.top + 6) / zoom } : { top: (r.bottom + 6) / zoom }) })
  }
  useLayoutEffect(() => { if (open) place() }, [open, visible.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return
    const down = e => { if (!menu.current?.contains(e.target) && !trigger.current?.contains(e.target)) close(false) }
    const away = e => { if (menu.current?.contains(e.target) || e.target === menu.current) return; close(false) }
    document.addEventListener('pointerdown', down)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', away, true)
    return () => { document.removeEventListener('pointerdown', down); window.removeEventListener('resize', place); window.removeEventListener('scroll', away, true) }
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open && searchable) menu.current?.querySelector('input')?.focus() }, [open, pos, searchable])
  // Keep the highlighted option in view by scrolling the menu itself. scrollIntoView could scroll the whole page,
  // and that scroll used to close the menu (the "last option glitch").
  useEffect(() => {
    if (!open) return
    const box = menu.current?.querySelector('.sel-options'); const el = box?.querySelector('[data-active=true]')
    if (!box || !el) return
    if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop
    else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight
  }, [active, open, pos])

  const move = d => { if (!visible.length) return; let i = active; for (let n = 0; n < visible.length; n++) { i = (i + d + visible.length) % visible.length; if (!visible[i].disabled) break } setActive(i) }
  const onKey = e => {
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu() } return }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(visible.length - 1) }
    else if (e.key === 'Enter') { e.preventDefault(); choose(visible[active]) }
    else if (e.key === 'Tab') close(false)
    else if (!searchable && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const now = Date.now(); typed.current = { s: (now - typed.current.t < 700 ? typed.current.s : '') + e.key.toLowerCase(), t: now }
      const i = visible.findIndex(o => o.label.toLowerCase().startsWith(typed.current.s)); if (i >= 0) setActive(i)
    }
  }

  const shell = typeof document !== 'undefined' && trigger.current ? trigger.current.closest('.app-shell') : null
  const layerClass = shell ? shell.className.replace(/\bstudy-focus\b/, '') : 'app-shell'
  let lastGroup = ''
  return (
    <>
      <button ref={trigger} type="button" id={id} className={`sel ${open ? 'open' : ''} ${selected ? '' : 'is-placeholder'} ${className}`} style={style} title={title}
        role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? `${uid}-list` : undefined} aria-label={ariaLabel} disabled={disabled}
        onClick={() => (open ? close() : openMenu())} onKeyDown={onKey}>
        <span className="sel-value">{selected ? selected.label : (placeholder || cur || 'Select…')}</span>
        <Chevron />
      </button>
      {open && pos && createPortal(
        <div className={`${layerClass} sel-layer`}>
          <div ref={menu} id={`${uid}-list`} className="sel-menu" role="listbox" aria-label={ariaLabel} style={pos} onKeyDown={onKey}>
            {searchable && <div className="sel-search"><input value={query} onChange={e => { setQuery(e.target.value); setActive(0) }} placeholder="Search…" aria-label="Search options" /></div>}
            <div className="sel-options">
              {visible.map((o, i) => {
                const head = o.group && o.group !== lastGroup ? <div className="sel-group" key={`g${i}`}>{o.group}</div> : null
                lastGroup = o.group
                return (
                  <Fragment key={`${o.value}-${i}`}>
                    {head}
                    <div role="option" aria-selected={o.value === cur} aria-disabled={o.disabled || undefined} data-active={i === active} className={`sel-opt ${o.value === cur ? 'on' : ''} ${o.disabled ? 'off' : ''}`}
                      onMouseEnter={() => setActive(i)} onMouseDown={e => e.preventDefault()} onClick={() => choose(o)}>
                      <span>{o.label || ' '}</span>{o.value === cur && <Tick />}
                    </div>
                  </Fragment>
                )
              })}
              {!visible.length && <div className="sel-none">Nothing matches.</div>}
            </div>
          </div>
        </div>, document.body)}
    </>
  )
}
