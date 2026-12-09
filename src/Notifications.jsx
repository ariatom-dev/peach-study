import { useEffect, useReducer, useRef, useState } from 'react'
import { buzz } from './lib.js'
import GlyphIcon from './Glyph.jsx'
import { TYPES, ago, askDesktopPermission, clearLog, desktopPermission, desktopSupported, getLog, getPrefs, markAllRead, motivate, notify, onToast, removeNotice, resetPrefs, setPanelOpen, setPrefs, subscribe, unreadCount } from './notify.js'

// re-render whenever preferences or history change
function groupLog(log) {
  const start = new Date(); start.setHours(0, 0, 0, 0); const t0 = start.getTime(); const groups = [{ label: 'Today', items: [] }, { label: 'Yesterday', items: [] }, { label: 'Earlier', items: [] }]
  log.forEach(n => groups[n.t >= t0 ? 0 : n.t >= t0 - 864e5 ? 1 : 2].items.push(n))
  return groups.filter(g => g.items.length)
}
function useNotify() {
  const [, bump] = useReducer(n => n + 1, 0)
  useEffect(() => subscribe(bump), [])
  return { prefs: getPrefs(), log: getLog(), unread: unreadCount() }
}

const BellGlyph = () => <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>

const Glyph = ({ type }) => <span className={`nt-glyph nt-${type}`} aria-hidden="true"><GlyphIcon name={(TYPES[type] || TYPES.test).icon} size={17} /></span>

export function NotificationBell({ onOpenSettings, onChat, onAction }) {
  const { log, unread } = useNotify()
  const [open, setOpen] = useState(false)
  const [fresh, setFresh] = useState([])
  const box = useRef(null)
  const toggle = () => {
    if (!open) { setFresh(getLog().filter(n => !n.read).map(n => n.id)); markAllRead() }
    setOpen(o => !o)
  }
  useEffect(() => { setPanelOpen(open); return () => setPanelOpen(false) }, [open])
  useEffect(() => {
    if (!open) return
    const away = e => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', away); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key) }
  }, [open])
  // anything that arrives while the panel is open counts as new
  useEffect(() => { if (open && unread > 0) { setFresh(f => [...new Set([...f, ...getLog().filter(n => !n.read).map(n => n.id)])]); markAllRead() } }, [open, unread])
  return (
    <div className="nt-wrap" ref={box}>
      <button type="button" className="icon-button tb-btn nt-bell" title="Notifications" aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'} aria-expanded={open} onClick={toggle}>
        <BellGlyph />{unread > 0 && <b className="nt-badge">{unread > 9 ? '9+' : unread}</b>}
      </button>
      {open && <div className={`nt-pop ${log.length === 0 ? 'is-empty' : ''}`} role="dialog" aria-label="Notifications">
        <div className="nt-pop-head"><strong>Notifications</strong><div>{log.length > 0 && <button type="button" className="quiet-button" onClick={clearLog}>Clear all</button>}</div></div>
        {log.length === 0 ? <div className="nt-empty">
          <svg className="nt-empty-art" viewBox="0 0 160 120" aria-hidden="true">
            <circle className="ne-blob" cx="80" cy="64" r="46" /><circle className="ne-ring" cx="80" cy="64" r="56" />
            <path className="ne-bell" d="M80 30c-13 0-21 9-21 22 0 17-7 22-9 26h60c-2-4-9-9-9-26 0-13-8-22-21-22Z" /><path className="ne-clap" d="M72 84a8 8 0 0 0 16 0" />
            <path className="ne-leaf" d="M80 30c0-8 6-13 14-13-1 8-6 13-14 13Z" />
            <g className="ne-spark"><path d="M30 32l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" /><path d="M132 24l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Z" /><circle cx="128" cy="86" r="2.4" /><circle cx="34" cy="86" r="2" /></g>
          </svg>
          <strong>You're all caught up</strong>
          <p className="muted">Nothing new right now. Timer, reminder and study notices will land here.</p>
          <div className="nt-empty-chips" aria-hidden="true"><span>Focus timer</span><span>Reminders</span><span>Study</span></div>
          {onChat && <button type="button" className="outline-button" onClick={() => { setOpen(false); onChat() }}>Need a pep talk or a plan? Talk to Peach</button>}
        </div> : (
          <div className="nt-groups">{groupLog(log).map(g => <section key={g.label}><h3 className="nt-group">{g.label}</h3><ul className="nt-list">{g.items.map(n => <li key={n.id} className={`nt-item ${fresh.includes(n.id) ? 'new' : ''} ${n.priority ? `pr-${n.priority}` : ''}`}>
            <Glyph type={n.type} />
            <div className="nt-text"><strong>{n.title}</strong>{n.body && <p>{n.body}</p>}{n.action && onAction && <button type="button" className="nt-act" onClick={() => { setOpen(false); onAction(n.action) }}>{n.action.label} <span aria-hidden="true">→</span></button>}<small>{(TYPES[n.type] || TYPES.test).label} · {ago(n.t)}</small></div>
            <button type="button" className="nt-x" aria-label="Dismiss notification" onClick={() => removeNotice(n.id)}>×</button>
          </li>)}</ul></section>)}</div>
        )}
        <div className="nt-pop-foot">{onChat && <button type="button" className="nt-chat" onClick={() => { setOpen(false); onChat() }}><GlyphIcon name="spark" size={15} /> Talk to Peach</button>}<button type="button" className="quiet-button" onClick={() => { setOpen(false); onOpenSettings?.() }}>Notification settings</button></div>
      </div>}
    </div>
  )
}

export function NotificationToasts({ onAction }) {
  const [items, setItems] = useState([])
  useEffect(() => onToast(entry => {
    if (!entry) { setItems([]); return } // the history panel just opened: clear the pop-ups
    setItems(cur => [...cur.slice(-2), entry])
    window.setTimeout(() => setItems(cur => cur.filter(x => x.id !== entry.id)), entry.action ? 11000 : 7500)
  }), [])
  if (!items.length) return null
  return (
    <div className="nt-toasts" role="region" aria-label="New notifications" aria-live="polite">
      {items.map(n => <div key={n.id} className={`nt-toast ${n.priority ? `pr-${n.priority}` : ''}`}>
        <Glyph type={n.type} />
        <div className="nt-text"><strong>{n.title}</strong>{n.body && <p>{n.body}</p>}{n.action && onAction && <button type="button" className="nt-act" onClick={() => { setItems(cur => cur.filter(x => x.id !== n.id)); onAction(n.action) }}>{n.action.label} <span aria-hidden="true">→</span></button>}</div>
        <button type="button" className="nt-x" aria-label="Close" onClick={() => setItems(cur => cur.filter(x => x.id !== n.id))}>×</button>
      </div>)}
    </div>
  )
}

const OnOff = ({ value, onChange, disabled, label }) => (
  <div className="segmented-settings" role="group" aria-label={label}>
    <button type="button" disabled={disabled} className={value ? 'selected' : ''} onClick={() => onChange(true)}>On</button>
    <button type="button" disabled={disabled} className={!value ? 'selected' : ''} onClick={() => onChange(false)}>Off</button>
  </div>
)

export function NotificationSettings() {
  const { prefs } = useNotify()
  const [perm, setPerm] = useState(desktopPermission())
  useEffect(() => subscribe(() => setPerm(desktopPermission())), [])
  const [hap, setHap] = useState(() => { try { return window.localStorage.getItem('ip-haptics') !== 'off' } catch { return true } })
  const off = !prefs.on
  const row = (title, text, control, extra) => <div className={`settings-row settings-choice-row ${off ? 'nt-dim' : ''}`}><div><strong>{title}</strong><p className="muted">{text}</p></div><div className="nt-control">{extra}{control}</div></div>
  return (
    <section className="settings-group">
      <div className="settings-group-heading"><div><h2>Notifications</h2><p className="muted">Gentle nudges for timers, plans and study, plus the occasional kind word. Everything is optional.</p></div></div>
      <div className="settings-row settings-choice-row"><div><strong>Notifications</strong><p className="muted">Master switch. History and the bell are in the top bar.</p></div><OnOff label="All notifications" value={prefs.on} onChange={v => setPrefs({ on: v })} /></div>
      {row('Desktop alerts', perm === 'unsupported' ? 'This browser does not support desktop alerts. You will still see notices inside the app.' : perm === 'denied' ? 'Blocked in your browser settings. Allow notifications for this site there to turn them on.' : perm === 'granted' ? 'Shown when this tab is in the background, so a timer can reach you while you work elsewhere.' : 'Get a notice even when you are in another tab or window.',
        perm === 'default' ? <button type="button" className="outline-button" onClick={async () => setPerm(await askDesktopPermission())}>Allow desktop alerts</button> : perm === 'granted' ? <OnOff label="Desktop alerts" value={prefs.desktop} onChange={v => setPrefs({ desktop: v })} disabled={off} /> : null)}
      {row('Focus timer', 'When a focus session or a break finishes.', <OnOff label="Focus timer notices" value={prefs.timer} onChange={v => setPrefs({ timer: v })} disabled={off} />)}
      {row('Calendar reminders', 'Reminders you set on events and study sessions.', <OnOff label="Calendar reminders" value={prefs.events} onChange={v => setPrefs({ events: v })} disabled={off} />)}
      {row('When an event starts', 'Also alert at the start time of timed events that have no reminder.', <OnOff label="Alert at event start" value={prefs.atStart} onChange={v => setPrefs({ atStart: v })} disabled={off || !prefs.events} />)}
      {row('Task digest', 'One notice a day with what is due today or overdue. Nothing if you are clear.', <OnOff label="Task digest" value={prefs.tasks} onChange={v => setPrefs({ tasks: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Task digest time" value={prefs.taskTime} disabled={off || !prefs.tasks} onChange={e => e.target.value && setPrefs({ taskTime: e.target.value })} />)}
      {row('Study reminder', 'A nudge when cards are due and you have not studied yet today.', <OnOff label="Study reminder" value={prefs.study} onChange={v => setPrefs({ study: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Study reminder time" value={prefs.studyTime} disabled={off || !prefs.study} onChange={e => e.target.value && setPrefs({ studyTime: e.target.value })} />)}
      {row('Check-in reminder', 'An evening nudge if you have not answered a check-in question yet today.', <OnOff label="Check-in reminder" value={prefs.checkin} onChange={v => setPrefs({ checkin: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Check-in reminder time" value={prefs.checkinTime} disabled={off || !prefs.checkin} onChange={e => e.target.value && setPrefs({ checkinTime: e.target.value })} />)}
      {row('Learning recap', 'An evening nudge to write down what you learned today. It opens straight into the note box.', <OnOff label="Learning recap" value={prefs.learn !== false} onChange={v => setPrefs({ learn: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Learning recap time" value={prefs.learnTime || '19:30'} disabled={off || prefs.learn === false} onChange={e => e.target.value && setPrefs({ learnTime: e.target.value })} />)}
      {row('Morning recall', 'A morning nudge to remember what you learned yesterday before you peek, or to quiz a flashcard deck.', <OnOff label="Morning recall" value={prefs.recall !== false} onChange={v => setPrefs({ recall: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Morning recall time" value={prefs.recallTime || '09:00'} disabled={off || prefs.recall === false} onChange={e => e.target.value && setPrefs({ recallTime: e.target.value })} />)}
      {row('Morning hello', 'The daily hello never arrives before this time, so nothing pings you in the middle of the night.', <span />, <input type="time" className="nt-time" aria-label="Earliest hello time" value={prefs.helloTime} disabled={off || prefs.motivation === 'off'} onChange={e => e.target.value && setPrefs({ helloTime: e.target.value })} />)}
      {row('Evening wind-down', 'A calm message in the evening that points to tomorrow. Open Peach chat to plan it.', <OnOff label="Evening wind-down" value={prefs.evening} onChange={v => setPrefs({ evening: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Evening wind-down time" value={prefs.eveningTime} disabled={off || !prefs.evening} onChange={e => e.target.value && setPrefs({ eveningTime: e.target.value })} />)}
      {row('Smart messages', 'Notices that use what is really going on: an exam coming up, a streak at risk, an overdue pile, a busy day, your weekly recap. Each one comes with a button to act on it.', <OnOff label="Smart messages" value={prefs.smart !== false} onChange={v => setPrefs({ smart: v })} disabled={off} />)}
      {row('Quiet hours', 'Nothing pops up or makes a sound in this window. Notices wait quietly in the bell. Urgent ones (an exam tomorrow, a streak about to break) can still come through.', <OnOff label="Quiet hours" value={!!prefs.quiet} onChange={v => setPrefs({ quiet: v })} disabled={off} />,
        <><input type="time" className="nt-time" aria-label="Quiet hours start" value={prefs.quietStart || '22:00'} disabled={off || !prefs.quiet} onChange={e => e.target.value && setPrefs({ quietStart: e.target.value })} /><span className="muted">to</span><input type="time" className="nt-time" aria-label="Quiet hours end" value={prefs.quietEnd || '07:00'} disabled={off || !prefs.quiet} onChange={e => e.target.value && setPrefs({ quietEnd: e.target.value })} /></>)}
      <div className={`settings-row settings-choice-row ${off ? 'nt-dim' : ''}`}><div><strong>Daily limit</strong><p className="muted">The most gentle notices per day. Timers and calendar reminders never count toward it.</p></div><div className="segmented-settings" role="group" aria-label="Daily limit">{[[3, '3'], [6, '6'], [10, '10'], [0, 'No limit']].map(([id, label]) => <button type="button" key={id} disabled={off} className={(prefs.cap ?? 6) === id ? 'selected' : ''} onClick={() => setPrefs({ cap: id })}>{label}</button>)}</div></div>
      <div className={`settings-row settings-choice-row ${off ? 'nt-dim' : ''}`}><div><strong>Message style</strong><p className="muted">Calm is gentle. Playful adds light humor. Coach is short and direct.</p></div><div className="segmented-settings" role="group" aria-label="Message style">{[['calm', 'Calm'], ['playful', 'Playful'], ['coach', 'Coach']].map(([id, label]) => <button type="button" key={id} disabled={off} className={prefs.tone === id ? 'selected' : ''} aria-pressed={prefs.tone === id} onClick={() => setPrefs({ tone: id })}>{label}</button>)}</div></div>
      {row('Day-aware messages', 'Hellos that know the weekday and the season, like a Monday fresh start or a cozy winter study line.', <OnOff label="Day-aware messages" value={prefs.dayAware !== false} onChange={v => setPrefs({ dayAware: v })} disabled={off} />)}
      {row('Holiday messages', 'A short note on holidays and fun dates, like Pi Day, Halloween or Thanksgiving.', <OnOff label="Holiday messages" value={prefs.holidays !== false} onChange={v => setPrefs({ holidays: v })} disabled={off} />)}
      {row('Weekly nudges', 'A Friday wrap-up and a Sunday plan-the-week message.', <OnOff label="Weekly nudges" value={prefs.weekly !== false} onChange={v => setPrefs({ weekly: v })} disabled={off} />,
        <input type="time" className="nt-time" aria-label="Weekly nudge time" value={prefs.weeklyTime || '17:00'} disabled={off || prefs.weekly === false} onChange={e => e.target.value && setPrefs({ weeklyTime: e.target.value })} />)}
      <div className={`settings-row settings-choice-row ${off ? 'nt-dim' : ''}`}><div><strong>Encouragement</strong><p className="muted">Kind messages when you finish a focus session, a study set, clear your list, or open the app for the day. “Often” also cheers every finished task.</p></div>
        <div className="segmented-settings" role="group" aria-label="Encouragement">{[['off', 'Off'], ['sometimes', 'Sometimes'], ['often', 'Often']].map(([id, label]) => <button type="button" key={id} disabled={off} className={prefs.motivation === id ? 'selected' : ''} onClick={() => setPrefs({ motivation: id })}>{label}</button>)}</div></div>
      <div className="settings-row settings-choice-row"><div><strong>Touch feedback</strong><p className="muted">A tiny vibration on phones when you tap clock, check-in and log buttons. Not every browser supports it, and Reduce motion turns it off.</p></div><div className="nt-control"><OnOff label="Touch feedback" value={hap} onChange={v => { setHap(v); try { window.localStorage.setItem('ip-haptics', v ? 'on' : 'off') } catch { /* optional */ } if (v) buzz(18) }} /></div></div>
      <div className="settings-row"><div><strong>Try it out</strong><p className="muted">Send yourself a sample notification.</p></div><div className="nt-control"><button type="button" className="outline-button" onClick={() => notify({ type: 'plan', title: 'Hello from Intellectual Peach', body: motivate('hello'), force: true, sound: 'chime', action: { label: 'Open tasks', page: 'tasks' } })}>Send a test</button><button type="button" className="quiet-button" onClick={resetPrefs}>Reset</button></div></div>
    </section>
  )
}
