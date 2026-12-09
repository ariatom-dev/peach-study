import { useState } from 'react'
import QuickLog from './QuickLog.jsx'

// Check-in and quick log in one panel, for Overview and Insights (the floating panel is gone; Q and L still open it).
// Remembers the last tab. `only="checkin"` hides the tabs (Insights already has trackers right there).
const get = () => { try { return window.localStorage.getItem('ip-ci-tab') === 'log' ? 'log' : 'checkin' } catch { return 'checkin' } }

export default function CheckInPanel({ tasks = [], onOpenTrackers, onPlanned, only, events }) {
  const [tab, setTab] = useState(get)
  const shown = only || tab
  const pick = t => { setTab(t); try { window.localStorage.setItem('ip-ci-tab', t) } catch { /* optional */ } }
  return (
    <div className="cip">
      {!only && <div className="qtabs" role="tablist" aria-label="Check-in and log">
        <button type="button" role="tab" aria-selected={shown === 'checkin'} className={shown === 'checkin' ? 'on' : ''} onClick={() => pick('checkin')}>Check-in</button>
        <button type="button" role="tab" aria-selected={shown === 'log'} className={shown === 'log' ? 'on' : ''} onClick={() => pick('log')}>Quick log</button>
      </div>}
      <QuickLog tab={shown} tasks={tasks} onOpenTrackers={onOpenTrackers} onPlanned={onPlanned} events={events} />
    </div>
  )
}
