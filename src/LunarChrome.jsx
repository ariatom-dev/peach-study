import { useEffect, useLayoutEffect, useRef } from 'react'
import { LunarIcon, Moon, moonFraction, phaseName } from './LunarBits.jsx'
import LunarSky from './LunarSky.jsx'

// The Lunar look's own frame (no sidebar, no top bar): dots + page pill, timer, quick rail, chat/avatar, moon row.
// Four pages: Home, Brain (Focus, Study, Notes), Tasks, Calendar. Scroll with the mouse over the page label, swipe, press [ ] or click a dot.
// Only mounted while Style is Lunar.
export const LUNAR_PAGES = [
  { id: 'home', label: 'Home page', pages: ['home'] },
  { id: 'brain', label: 'Brain', pages: ['focus', 'flashcards', 'documents'] },
  { id: 'tasks', label: 'Tasks', pages: ['tasks'] },
  { id: 'calendar', label: 'Calendar', pages: ['calendar'] },
]
const BRAIN_TABS = [['focus', 'Focus'], ['flashcards', 'Study'], ['documents', 'Notes']]
const OTHER_LABELS = { settings: 'Settings', insights: 'Insights' }

const editable = el => !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)
// True when the touch started inside something that scrolls sideways on its own (a wide table, the week view...).
function scrollsSideways(el, stop) {
  for (let n = el; n && n !== stop && n.nodeType === 1; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true
    if (n.draggable || n.getAttribute?.('role') === 'dialog') return true
  }
  return false
}
export default function LunarChrome({ page, onGo, timer, onTimer, lightMode, onToggleTheme, initial, onChat }) {
  const idx = LUNAR_PAGES.findIndex(g => g.pages.includes(page))
  const prev = useRef(idx)
  const axis = useRef('y')
  const brainTab = useRef((() => { try { return window.localStorage.getItem('ip-lunar-brain') || 'focus' } catch { return 'focus' } })())
  if (idx === 1) { brainTab.current = page; try { window.localStorage.setItem('ip-lunar-brain', page) } catch { /* optional */ } }
  const label = idx >= 0 ? LUNAR_PAGES[idx].label : OTHER_LABELS[page] || 'Home page'

  // Tell the CSS which way the page is moving so the new page slides in from that side.
  useLayoutEffect(() => {
    const root = document.documentElement
    const fwd = idx > prev.current
    if (idx >= 0 && prev.current >= 0 && idx !== prev.current) root.dataset.lunarDir = axis.current === 'x' ? (fwd ? 'r' : 'l') : (fwd ? 'd' : 'u')
    else root.dataset.lunarDir = 'd'
    if (idx >= 0) prev.current = idx
    axis.current = 'y'
  }, [idx, page])
  useEffect(() => () => { delete document.documentElement.dataset.lunarDir }, [])

  const toGroup = i => onGo(i === 1 ? brainTab.current : LUNAR_PAGES[i].id)
  const go = (d, ax = 'y') => {
    const next = (idx < 0 ? 0 : idx) + d
    if (next < 0 || next >= LUNAR_PAGES.length) return
    axis.current = ax; toGroup(next)
  }
  const goRef = useRef(go); goRef.current = go
  const pageRef = useRef(page); pageRef.current = page
  const pagerRef = useRef(null); const subRef = useRef(null)

  // Scrolling with the mouse over the page label (or its dots) flips pages. Over the Brain tabs it flips between Focus, Study and Notes.
  useEffect(() => {
    const spin = (el, step) => {
      if (!el) return () => {}
      let acc = 0; let timer = 0; let lock = 0
      const on = e => {
        e.preventDefault()
        if (Date.now() < lock) return
        acc += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
        window.clearTimeout(timer); timer = window.setTimeout(() => { acc = 0 }, 200)
        if (Math.abs(acc) >= 50) { step(acc > 0 ? 1 : -1); acc = 0; lock = Date.now() + 450 }
      }
      el.addEventListener('wheel', on, { passive: false })
      return () => { el.removeEventListener('wheel', on); window.clearTimeout(timer) }
    }
    const offPager = spin(pagerRef.current, d => goRef.current(d, 'y'))
    const offSub = spin(subRef.current, d => {
      const i = BRAIN_TABS.findIndex(t => t[0] === pageRef.current)
      const next = BRAIN_TABS[i + d]
      if (next) onGoRef.current(next[0])
    })
    return () => { offPager(); offSub() }
  }, [idx === 1])

  const onGoRef = useRef(onGo); onGoRef.current = onGo
  useEffect(() => {
    let acc = 0; let accTimer = 0; let lock = 0
    const wheel = e => {
      if (e.ctrlKey || Date.now() < lock || document.querySelector('[role="dialog"]')) return
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 30 && !scrollsSideways(e.target, document.body)) {
        acc += e.deltaX; window.clearTimeout(accTimer); accTimer = window.setTimeout(() => { acc = 0 }, 160)
        if (Math.abs(acc) > 110) { goRef.current(acc > 0 ? 1 : -1, 'x'); acc = 0; lock = Date.now() + 900 }
      }
    }
    let t0 = null
    const start = e => { const t = e.touches[0]; t0 = e.touches.length === 1 && !editable(e.target) && !scrollsSideways(e.target, document.body) ? { x: t.clientX, y: t.clientY } : null }
    const end = e => {
      if (!t0) return
      const t = e.changedTouches[0]; const dx = t.clientX - t0.x; const dy = t.clientY - t0.y; t0 = null
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) goRef.current(dx < 0 ? 1 : -1, 'x')
    }
    const key = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || editable(e.target) || document.querySelector('[role="dialog"]')) return
      if (e.key === '[') goRef.current(-1)
      else if (e.key === ']') goRef.current(1)
      else if (pageRef.current === 'home' && e.key === 'ArrowLeft') goRef.current(-1, 'x')
      else if (pageRef.current === 'home' && e.key === 'ArrowRight') goRef.current(1, 'x')
    }
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchend', end, { passive: true })
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('wheel', wheel); window.removeEventListener('touchstart', start); window.removeEventListener('touchend', end); window.removeEventListener('keydown', key); window.clearTimeout(accTimer) }
  }, [])

  const now = new Date(); const f = moonFraction(now); const moonNow = Math.round(f * 8) % 8
  const timerText = `${String(timer.minutes).padStart(2, '0')}:${String(timer.seconds).padStart(2, '0')}`

  return (
    <>
    <LunarSky />
    <div className="lc" aria-label="Lunar navigation">
      <div className="lc-fade top" aria-hidden="true" /><div className="lc-fade bottom" aria-hidden="true" />

      <svg className="lc-defs" aria-hidden="true" focusable="false"><defs>
        <filter id="lc-rough" x="-6%" y="-8%" width="112%" height="116%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G" /></filter>
        <filter id="lc-rough-i" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="11" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="1.7" xChannelSelector="R" yChannelSelector="G" /></filter>
        <filter id="lc-rough-m" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="5" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" /></filter>
        <filter id="lc-rough-s" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" /></filter>
      </defs></svg>

      <nav className="lc-pager" aria-label="Pages" ref={pagerRef} title="Scroll here to change page">
        <span className="lc-dots" role="tablist">
          {LUNAR_PAGES.map((g, i) => <button type="button" role="tab" key={g.id} className={`lc-dot lc-hand sm ${i === idx ? 'on' : ''}`} aria-selected={i === idx} aria-label={g.label} title={g.label} onClick={() => toGroup(i)} />)}
        </span>
        <span className="lc-pill lc-hand" key={label}>{label}</span>
      </nav>
      {idx === 1 && (
        <div className="lc-sub" role="tablist" aria-label="Brain" ref={subRef} title="Scroll here to switch tabs">
          {BRAIN_TABS.map(([id, name]) => <button type="button" role="tab" key={id} aria-selected={page === id} className={`lc-hand sm ${page === id ? 'on' : ''}`} onClick={() => onGo(id)}>{name}</button>)}
        </div>
      )}

      <div className="lc-tools">
        <button type="button" className={`lc-timer lc-hand ${timer.running ? 'run' : ''}`} onClick={onTimer} title={timer.running ? 'Pause focus timer' : 'Start focus timer'} aria-label={`Focus timer ${timerText}`}>{timer.running && <i aria-hidden="true" />}{timerText}</button>
        <button type="button" className="lc-ico lc-hand sm" onClick={() => onGo('focus')} title="Focus and sounds" aria-label="Focus and sounds"><LunarIcon name="music" size={24} /></button>
        <button type="button" className="lc-ico lc-hand sm" onClick={onToggleTheme} title={lightMode ? 'Switch to dark' : 'Switch to light'} aria-label="Toggle light and dark"><LunarIcon name={lightMode ? 'moon' : 'sun'} size={24} /></button>
      </div>

      <nav className="lc-rail" aria-label="Quick links">
        {[[3, 'cal', 'Calendar'], [2, 'list', 'Tasks'], [1, 'brain', 'Brain']].map(([i, g, name]) => <button type="button" key={i} className={`lc-hand ${idx === i ? 'on' : ''}`} onClick={() => toGroup(i)} title={name} aria-label={name}><LunarIcon name={g} size={28} /></button>)}
      </nav>

      <div className="lc-corner">
        <button type="button" className="lc-round lc-hand" onClick={onChat} title="Peach talk" aria-label="Open Peach talk"><LunarIcon name="chat" size={28} /></button>
        <button type="button" className={`lc-round lc-hand avatar ${page === 'settings' ? 'on' : ''}`} onClick={() => onGo('settings')} title="Settings" aria-label="Settings">{initial}</button>
      </div>

      <div className="lc-moons" title={phaseName(f)}>
        <div className="lc-moon-row">
          {Array.from({ length: 9 }, (_, i) => <span key={i} className={`lc-moon ${i === moonNow ? 'on' : ''}`}>{i === moonNow && <b aria-hidden="true" />}<Moon f={(i % 8) / 8} size={i === moonNow ? 40 : 34} seed={i} /></span>)}
        </div>
        <small>{phaseName(f)}</small>
      </div>
    </div>
    </>
  )
}