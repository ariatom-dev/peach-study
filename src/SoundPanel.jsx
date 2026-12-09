import { useState } from 'react'
import Select from './Select.jsx'
import { ACTIONS, EFFECTS, getMap, previewEffect, resetMap, setEffect } from './sounds.js'

// Overview widget: pick which sound effect plays for which action, and hear it right away.
export default function SoundPanel({ on, onToggle, vol, onVol }) {
  const [map, setMap] = useState(getMap)
  const pick = (action, effect) => { setEffect(action, effect); setMap(getMap()); previewEffect(effect) }
  const reset = () => { resetMap(); setMap(getMap()) }
  return (
    <>
      <div className="panel-heading"><div><h2>Sound effects</h2><p className="muted">Choose what you hear for each action.</p></div>
        <button type="button" className={`sfx-switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => onToggle(!on)}><i /><span>{on ? 'On' : 'Off'}</span></button>
      </div>
      <div className={`sfx-list ${on ? '' : 'off'}`}>
        {ACTIONS.map(a => (
          <div className="sfx-row" key={a.id}>
            <span className="sfx-what"><strong>{a.label}</strong><small>{a.hint}</small></span>
            <Select value={map[a.id]} onChange={e => pick(a.id, e.target.value)} aria-label={`Sound for ${a.label}`}>{EFFECTS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}</Select>
            <button type="button" className="icon-button sfx-play" onClick={() => previewEffect(map[a.id])} aria-label={`Preview ${a.label} sound`} title="Preview"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg></button>
          </div>
        ))}
      </div>
      <div className="sfx-foot">
        <span className="sfx-vol"><small>Volume</small>{[['low', 'Low'], ['medium', 'Medium'], ['high', 'High']].map(([v, l]) => <button type="button" key={v} className={vol === v ? 'sel' : ''} onClick={() => { onVol(v); setTimeout(() => previewEffect(map.correct), 0) }}>{l}</button>)}</span>
        <button type="button" className="quiet-button" onClick={reset}>Reset to defaults</button>
      </div>
    </>
  )
}
