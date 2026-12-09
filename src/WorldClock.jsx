import Glyph from './Glyph.jsx'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useKV } from './synced.js'
import { buzz } from './lib.js'

// World clock, touch edition.
// - Tap a city for details (date, UTC offset, is it a good time to call) and a Copy button.
// - Toolbar: 12/24-hour, seconds, Meeting planner, Edit (rename, reorder, remove), Add city (searchable).
// - Meeting planner: drag along a 24-hour strip (finger or mouse) to see everyone's time at once,
//   or tap "Best time" to jump to the hour that works for the most people.
// Saved on this device: ip-clocks (the cities) and ip-clock-prefs (options and nicknames).

const POPULAR = ['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Istanbul', 'Africa/Cairo', 'Africa/Lagos', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Bangkok', 'Asia/Shanghai', 'Asia/Singapore', 'Asia/Seoul', 'Asia/Tokyo', 'Australia/Sydney', 'Pacific/Auckland', 'Pacific/Honolulu']
// Extra words people actually type (a time zone is named after one city, not the country).
const ALIASES = {
  'America/New_York': 'nyc new york boston miami atlanta eastern usa us',
  'America/Chicago': 'texas dallas houston central usa us',
  'America/Denver': 'colorado utah mountain usa us',
  'America/Los_Angeles': 'la san francisco seattle california pacific usa us',
  'America/Toronto': 'canada ontario',
  'America/Mexico_City': 'mexico',
  'Europe/London': 'uk england britain scotland',
  'Europe/Dublin': 'ireland',
  'Asia/Kolkata': 'india mumbai delhi bangalore',
  'Asia/Shanghai': 'china beijing',
  'Asia/Seoul': 'korea',
  'Asia/Tokyo': 'japan',
  'Asia/Dubai': 'uae emirates',
  'Australia/Sydney': 'australia melbourne canberra',
  'Pacific/Auckland': 'new zealand nz',
  'Africa/Johannesburg': 'south africa',
  'Africa/Lagos': 'nigeria',
}
const MAX_CLOCKS = 12

// ---- Time helpers (formatters are cached: creating an Intl formatter is the slow part).
const cache = new Map()
const fmt = (zone, key, locale, opts) => {
  const k = `${zone}|${key}|${locale || ''}`
  let f = cache.get(k)
  if (!f) { f = new Intl.DateTimeFormat(locale, { timeZone: zone, ...opts }); cache.set(k, f) }
  return f
}
const P_OPTS = { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }
const zp = (zone, ms) => Object.fromEntries(fmt(zone, 'p', 'en-US', P_OPTS).formatToParts(ms).map(x => [x.type, x.value]))
const tzOffset = (zone, ms) => { const p = zp(zone, ms); return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000 }
const dayNum = (zone, ms) => { const p = zp(zone, ms); return Date.UTC(+p.year, +p.month - 1, +p.day) / 86400000 }
const hourIn = (zone, ms) => Number(zp(zone, ms).hour) % 24
const validZone = z => { try { fmt(z, 'p', 'en-US', P_OPTS); return true } catch { return false } }
const timeParts = (zone, ms, h24, secs) => {
  const parts = fmt(zone, `t${h24 ? 24 : 12}${secs ? 's' : ''}`, undefined, { hour: h24 ? '2-digit' : 'numeric', minute: '2-digit', ...(secs ? { second: '2-digit' } : {}), hour12: !h24 }).formatToParts(ms)
  return { main: parts.filter(p => p.type !== 'dayPeriod').map(p => p.value).join('').trim(), ap: parts.find(p => p.type === 'dayPeriod')?.value || '' }
}
const timeText = (zone, ms, h24) => { const t = timeParts(zone, ms, h24, false); return `${t.main}${t.ap ? ` ${t.ap}` : ''}` }
const weekday = (zone, ms, style = 'short') => fmt(zone, `w${style}`, undefined, { weekday: style }).format(ms)
const longDate = (zone, ms) => fmt(zone, 'ld', undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(ms)

const city = zone => zone.split('/').pop().replace(/_/g, ' ')
const region = zone => zone.split('/').slice(0, -1).join(' · ').replace(/_/g, ' ')
const cls = h => (h >= 9 && h < 18 ? 'work' : h >= 7 && h < 22 ? 'ok' : 'rest')
const RANK = { work: 2, ok: 1, rest: 0 }
const CLS_TEXT = { work: 'Working hours', ok: 'Early or late, but awake', rest: 'Probably asleep' }
const diffText = m => { if (!m) return 'same time'; const a = Math.abs(m), h = Math.floor(a / 60), r = a % 60; return `${h}${r ? `:${String(r).padStart(2, '0')}` : ''}h ${m > 0 ? 'ahead' : 'behind'}` }
const utcLabel = m => { const a = Math.abs(m), h = Math.floor(a / 60), r = a % 60; return `UTC${m < 0 ? '−' : '+'}${h}${r ? `:${String(r).padStart(2, '0')}` : ''}` }
const dayWord = d => (d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : d > 0 ? `In ${d} days` : `${-d} days ago`)
const allZones = () => { try { const l = Intl.supportedValuesOf('timeZone'); if (l && l.length) return l } catch { /* older browser */ } return POPULAR }

const copyText = async text => {
  try { await navigator.clipboard.writeText(text); return true } catch { /* fall back below */ }
  try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok } catch { return false }
}

function Face({ h, m, s, secs }) {
  const hAng = ((h % 12) + m / 60) * 30, mAng = (m + (secs ? s / 60 : 0)) * 6
  return (
    <svg className="wc-face" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="29" className="wc-rim" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="32" y1={i % 3 === 0 ? 7 : 9} x2="32" y2="11.5" className={i % 3 === 0 ? 'wc-tick big' : 'wc-tick'} transform={`rotate(${i * 30} 32 32)`} />)}
      <line x1="32" y1="32" x2="32" y2="18" className="wc-hand h" transform={`rotate(${hAng} 32 32)`} />
      <line x1="32" y1="32" x2="32" y2="11" className="wc-hand m" transform={`rotate(${mAng} 32 32)`} />
      {secs && <line x1="32" y1="36" x2="32" y2="9" className="wc-hand s" transform={`rotate(${s * 6} 32 32)`} />}
      <circle cx="32" cy="32" r="2.6" className="wc-pin" />
    </svg>
  )
}

// ---- Meeting planner
function Planner({ list, names, local, h24, now }) {
  const base = useMemo(() => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime() }, [Math.floor(now / 3600000)]) // eslint-disable-line react-hooks/exhaustive-deps
  const nowMin = () => { const d = new Date(); return Math.min(1425, Math.round((d.getHours() * 60 + d.getMinutes()) / 15) * 15) }
  const [min, setMin] = useState(nowMin)
  const [copied, setCopied] = useState(false)
  const slot = base + min * 60000
  const nameOf = z => names[z] || city(z)
  const rows = list.map(zone => {
    const h = hourIn(zone, slot)
    return {
      zone, h, c: cls(h), delta: dayNum(zone, slot) - dayNum(local, slot),
      cells: Array.from({ length: 24 }, (_, i) => cls(hourIn(zone, base + i * 3600000 + 1800000))),
    }
  })
  const everyone = Array.from({ length: 24 }, (_, i) => rows.reduce((best, r) => (RANK[r.cells[i]] < RANK[best] ? r.cells[i] : best), 'work'))
  const status = rows.reduce((best, r) => (RANK[r.c] < RANK[best] ? r.c : best), 'work')
  const verdict = status === 'work' ? 'Everyone is in working hours.' : status === 'ok' ? 'Everyone is awake, but someone is outside 9 to 6.' : 'Someone is probably asleep.'

  const best = () => {
    let pick = min, top = -1
    for (let m = 0; m < 1440; m += 15) {
      const t = base + m * 60000
      const cs = list.map(z => RANK[cls(hourIn(z, t))])
      const score = Math.min(...cs) * 100 + cs.reduce((a, b) => a + b, 0) - Math.abs(m - nowMin()) / 1440
      if (score > top) { top = score; pick = m }
    }
    setMin(pick); buzz(10)
  }
  const scrub = e => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    setMin(Math.min(1425, Math.round((x * 1440) / 15) * 15))
  }
  const step = d => { setMin(m => Math.min(1425, Math.max(0, m + d))); buzz(6) }
  const share = async () => {
    const line = rows.map(r => `${nameOf(r.zone)} ${weekday(r.zone, slot)} ${timeText(r.zone, slot, h24)}`).join(' · ')
    if (await copyText(line)) { setCopied(true); window.setTimeout(() => setCopied(false), 1600) }
  }
  const t0 = timeParts(local, slot, h24, false)

  return (
    <div className="wc-plan">
      <div className="pl-head">
        <div><span className="pl-eyebrow">Meeting planner</span><strong className="pl-big">{weekday(local, slot, 'long')} {t0.main}<small>{t0.ap}</small></strong><span className={`pl-verdict ${status}`}>{verdict}</span></div>
      </div>
      <div className="pl-rows">
        {rows.map(r => (
          <div className={`pl-row ${r.c}`} key={r.zone}>
            <div className="pl-who"><strong>{nameOf(r.zone)}</strong><span className="pl-t">{timeText(r.zone, slot, h24)}{r.delta ? <em>{r.delta > 0 ? `+${r.delta}d` : `${r.delta}d`}</em> : null}</span></div>
            <div className="pl-strip" onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); scrub(e) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') scrub(e) }} role="presentation">
              {r.cells.map((c, i) => <i key={i} className={c} />)}
              <b className="pl-mark" style={{ left: `${(min / 1440) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className="pl-row all">
          <div className="pl-who"><strong>Everyone</strong><span className="pl-t">overlap</span></div>
          <div className="pl-strip" onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); scrub(e) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') scrub(e) }} role="presentation">
            {everyone.map((c, i) => <i key={i} className={c} />)}
            <b className="pl-mark" style={{ left: `${(min / 1440) * 100}%` }} />
          </div>
        </div>
        <div className="pl-row ticks"><div className="pl-who" /><div className="pl-axis"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>12a</span></div></div>
      </div>
      <input type="range" className="pl-range" min="0" max="1425" step="15" value={min} style={{ '--pct': `${(min / 1425) * 100}%` }} onChange={e => setMin(Number(e.target.value))} aria-label={`Meeting time in your zone, ${t0.main} ${t0.ap}`} />
      <div className="pl-actions">
        <button type="button" className="wc-btn" onClick={() => step(-60)} aria-label="One hour earlier">−1 h</button>
        <button type="button" className="wc-btn" onClick={() => step(60)} aria-label="One hour later">+1 h</button>
        <button type="button" className="wc-btn" onClick={() => { setMin(nowMin()); buzz(6) }}>Now</button>
        <button type="button" className="wc-btn primary" onClick={best}>Best time</button>
        <button type="button" className="wc-btn" onClick={share}>{copied ? 'Copied ✓' : 'Copy times'}</button>
      </div>
      <p className="pl-legend"><i className="work" /> 9 to 6 <i className="ok" /> 7 to 10 <i className="rest" /> night</p>
    </div>
  )
}

// ---- Add a city
function AddCity({ have, onAdd, onClose, now, h24 }) {
  const [q, setQ] = useState('')
  const all = useMemo(allZones, [])
  const results = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const pool = words.length ? all : POPULAR
    return pool.filter(z => !have.includes(z) && words.every(w => `${z.replace(/_/g, ' ')} ${ALIASES[z] || ''}`.toLowerCase().includes(w)))
      .sort((a, b) => Number(city(b).toLowerCase().startsWith(words[0] || '')) - Number(city(a).toLowerCase().startsWith(words[0] || '')))
      .slice(0, 40)
  }, [q, all, have])
  return (
    <div className="wc-add">
      <div className="wc-add-top">
        <input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search a city or country" aria-label="Search a city or country" autoComplete="off" spellCheck="false" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } if (e.key === 'Enter' && results[0]) { e.preventDefault(); onAdd(results[0]) } }} />
        <button type="button" className="wc-btn" onClick={onClose}>Done</button>
      </div>
      <div className="wc-add-list" role="listbox" aria-label="Cities">
        {!q.trim() && <small className="wc-add-hint">Popular</small>}
        {results.map(z => <button type="button" role="option" aria-selected="false" key={z} onClick={() => onAdd(z)}><span><strong>{city(z)}</strong><small>{region(z)}</small></span><em>{timeText(z, now, h24)}</em></button>)}
        {!results.length && <p className="muted wc-add-none">No match. Try the name of a big city nearby.</p>}
      </div>
    </div>
  )
}

export function WorldClock() {
  const local = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, [])
  const [stored, setStored] = useKV('ip-clocks', [local, 'America/New_York', 'Europe/London', 'Asia/Tokyo'])
  const [prefsRaw, setPrefsRaw] = useKV('ip-clock-prefs', { h24: false, secs: false, names: {} })
  const prefs = { h24: false, secs: false, ...(prefsRaw || {}), names: { ...((prefsRaw || {}).names || {}) } }
  const setPrefs = patch => setPrefsRaw({ ...prefs, ...patch })
  const [now, setNow] = useState(() => Date.now())
  const [mode, setMode] = useState('')                 // '' | 'plan' | 'edit' | 'add'
  const [open, setOpen] = useState('')                 // tile showing its details
  const [copied, setCopied] = useState('')
  const wrap = useRef(null)

  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = window.setInterval(tick, prefs.secs ? 1000 : 10000)
    const vis = () => { if (document.visibilityState === 'visible') tick() }
    document.addEventListener('visibilitychange', vis)
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [prefs.secs])

  const list = useMemo(() => {
    const seen = new Set([local]); const out = [local]
    for (const z of Array.isArray(stored) ? stored : []) if (typeof z === 'string' && !seen.has(z) && validZone(z)) { seen.add(z); out.push(z) }
    return out
  }, [stored, local])
  const save = next => setStored(next)
  const nameOf = z => prefs.names[z] || city(z)
  const toggleMode = m => { setMode(cur => (cur === m ? '' : m)); setOpen(''); buzz(6) }
  const move = (zone, dir) => {
    const i = list.indexOf(zone), j = i + dir
    if (i < 1 || j < 1 || j >= list.length) return
    const next = [...list];[next[i], next[j]] = [next[j], next[i]]; save(next); buzz(6)
  }
  const remove = zone => { save(list.filter(z => z !== zone)); const n = { ...prefs.names }; delete n[zone]; setPrefs({ names: n }); buzz(10) }
  const rename = (zone, value) => { const n = { ...prefs.names }; if (value.trim()) n[zone] = value.slice(0, 24); else delete n[zone]; setPrefs({ names: n }) }
  const add = zone => { if (list.length >= MAX_CLOCKS) return; save([...list, zone]); buzz(10) }
  const copyTile = async zone => {
    const line = `${nameOf(zone)}: ${weekday(zone, now)} ${timeText(zone, now, prefs.h24)}`
    if (await copyText(line)) { setCopied(zone); buzz(8); window.setTimeout(() => setCopied(c => (c === zone ? '' : c)), 1500) }
  }

  const localOff = tzOffset(local, now)
  const localDay = dayNum(local, now)

  return (
    <div className="wc" ref={wrap}>
      <div className="wc-bar" role="toolbar" aria-label="Clock options">
        <button type="button" className={`wc-chip ${prefs.h24 ? 'on' : ''}`} aria-pressed={prefs.h24} onClick={() => { setPrefs({ h24: !prefs.h24 }); buzz(6) }}>24-hour</button>
        <button type="button" className={`wc-chip ${prefs.secs ? 'on' : ''}`} aria-pressed={prefs.secs} onClick={() => { setPrefs({ secs: !prefs.secs }); buzz(6) }}>Seconds</button>
        <button type="button" className={`wc-chip ${mode === 'plan' ? 'on' : ''}`} aria-pressed={mode === 'plan'} onClick={() => toggleMode('plan')}>Meeting planner</button>
        <button type="button" className={`wc-chip ${mode === 'edit' ? 'on' : ''}`} aria-pressed={mode === 'edit'} onClick={() => toggleMode('edit')}>Edit</button>
      </div>

      <div className="wc-grid">
        {list.map((zone, i) => {
          const me = zone === local
          const p = zp(zone, now)
          const h = Number(p.hour) % 24
          const night = h < 6 || h >= 18
          const t = timeParts(zone, now, prefs.h24, prefs.secs)
          const delta = dayNum(zone, now) - localDay
          const isOpen = open === zone && mode !== 'edit'
          const c = cls(h)
          return (
            <div className={`wc-tile ${me ? 'me' : ''} ${night ? 'night' : 'day'} ${isOpen ? 'open' : ''} ${mode === 'edit' ? 'editing' : ''}`} key={zone}>
              <button type="button" className="wc-main" aria-expanded={isOpen} aria-label={`${nameOf(zone)}, ${t.main} ${t.ap}. Tap for details.`} onClick={() => { if (mode === 'edit') return; setOpen(isOpen ? '' : zone); buzz(5) }}>
                <Face h={h} m={Number(p.minute)} s={Number(p.second)} secs={prefs.secs} />
                <span className="wc-text">
                  <strong className="wc-city">{nameOf(zone)}</strong>
                  <span className="wc-time">{t.main}{t.ap ? <small>{t.ap}</small> : null}</span>
                  <span className="wc-sub"><i className="wc-dn" aria-hidden="true"><Glyph name={night ? 'moon' : 'sun'} size={12} /></i>{weekday(zone, now)}{delta ? ` (${delta > 0 ? 'tomorrow' : 'yesterday'})` : ''} · {me ? 'you' : diffText(tzOffset(zone, now) - localOff)}</span>
                </span>
              </button>
              {mode === 'edit' && (
                <div className="wc-edit">
                  <input value={prefs.names[zone] || ''} maxLength={24} placeholder={city(zone)} onChange={e => rename(zone, e.target.value)} aria-label={`Nickname for ${city(zone)}`} />
                  {!me && <>
                    <button type="button" onClick={() => move(zone, -1)} disabled={i <= 1} aria-label={`Move ${nameOf(zone)} earlier`}>↑</button>
                    <button type="button" onClick={() => move(zone, 1)} disabled={i >= list.length - 1} aria-label={`Move ${nameOf(zone)} later`}>↓</button>
                    <button type="button" className="del" onClick={() => remove(zone)} aria-label={`Remove ${nameOf(zone)}`}>✕</button>
                  </>}
                </div>
              )}
              {isOpen && (
                <div className="wc-more">
                  <dl>
                    <div><dt>Date</dt><dd>{longDate(zone, now)} <em>({dayWord(delta).toLowerCase()})</em></dd></div>
                    <div><dt>Offset</dt><dd>{utcLabel(tzOffset(zone, now))} · {zone.replace(/_/g, ' ')}</dd></div>
                    <div><dt>Right now</dt><dd><span className={`wc-pill ${c}`}>{CLS_TEXT[c]}</span></dd></div>
                  </dl>
                  <div className="wc-more-btns">
                    <button type="button" className="wc-btn" onClick={() => copyTile(zone)}>{copied === zone ? 'Copied ✓' : 'Copy time'}</button>
                    <button type="button" className="wc-btn" onClick={() => { setMode('plan'); setOpen('') }}>Plan a meeting</button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {mode === 'plan' && <Planner list={list} names={prefs.names} local={local} h24={prefs.h24} now={now} />}
      {mode === 'add'
        ? <AddCity have={list} now={now} h24={prefs.h24} onClose={() => setMode('')} onAdd={z => { add(z); if (list.length + 1 >= MAX_CLOCKS) setMode('') }} />
        : <button type="button" className="wc-addbtn" onClick={() => toggleMode('add')} disabled={list.length >= MAX_CLOCKS}>{list.length >= MAX_CLOCKS ? `Up to ${MAX_CLOCKS} cities` : '+ Add a city'}</button>}
    </div>
  )
}
