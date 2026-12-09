import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ambient, SOUNDS, isBuiltIn, addLink, addTracks, clearError, closeEmbed, cycleLoop, moveTrack, nextTrack, pauseAmbient, playTrack, prevTrack, removeTrack, renameTrack, seekAmbient, setAmbientVolume, syncMusic, toggleAmbient, toggleShuffle } from './ambient.js'
import { PeachFill } from './Logo.jsx'


export { WorldClock } from './WorldClock.jsx'

export function StickyNote() {
  const [text, setText] = useState(() => { try { return window.localStorage.getItem('ip-sticky') || '' } catch { return '' } })
  return <textarea className="sticky-text" value={text} placeholder="Jot something down. It saves as you type." aria-label="Sticky note" onChange={e => { setText(e.target.value); try { window.localStorage.setItem('ip-sticky', e.target.value) } catch { /* optional */ } }} />
}

// Music UI. The player itself lives in ambient.js, so your music keeps playing as you change pages.
const MIcon = ({ name }) => {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const f = { fill: 'currentColor', stroke: 'none' }
  const paths = {
    play: <path {...f} d="M8 5.5v13l10-6.5Z" />, pause: <path d="M8.5 6v12M15.5 6v12" strokeWidth="2.6" />,
    next: <><path {...f} d="M6 6.5v11l8-5.5Z" /><path d="M17.5 6v12" strokeWidth="2.2" /></>, prev: <><path {...f} d="M18 6.5v11L10 12Z" /><path d="M6.5 6v12" strokeWidth="2.2" /></>,
    loop: <><path d="M4 11V9.5A3.5 3.5 0 0 1 7.5 6H19m0 0-3-3m3 3-3 3M20 13v1.5a3.5 3.5 0 0 1-3.5 3.5H5m0 0 3 3m-3-3 3-3" /></>,
    shuffle: <path d="M3 7h3.5c5 0 5 10 10.5 10H21m0 0-3-3m3 3-3 3M3 17h3.5c1.8 0 3-.9 4-2.2M13.5 9.2C14.5 7.9 15.7 7 17.5 7H21m0 0-3-3m3 3-3 3" />,
    plus: <path d="M12 5v14M5 12h14" />, link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />, edit: <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />, cloud: <path d="M7 18a4 4 0 0 1-.6-7.96A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18Z" />, up: <path d="m6 14 6-6 6 6" />, down: <path d="m6 10 6 6 6-6" />, x: <path d="M6 6l12 12M18 6 6 18" />,
    note: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
    head: <><path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3" /><rect x="3.5" y="14" width="4" height="6" rx="1.8" /><rect x="16.5" y="14" width="4" height="6" rx="1.8" /></>,
  }
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...p}>{paths[name]}</svg>
}
const mmss = t => { if (!isFinite(t) || t < 0) return '0:00'; return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` }
const mb = n => n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`

export function AmbientPlayer({ compact = false, part = 'all' }) {
  const showMain = part !== 'library', showLib = part !== 'main'
  const st = useSyncExternalStore(ambient.subscribe, ambient.get)
  const fileRef = useRef(null)
  const [drag, setDrag] = useState(false)
  const [linkOpen, setLinkOpen] = useState(false)
  const [link, setLink] = useState('')
  useEffect(() => { syncMusic() }, [])
  const submitLink = async e => { e.preventDefault(); if (!link.trim()) return; if (await addLink(link)) { setLink(''); setLinkOpen(false) } }
  const builtIn = SOUNDS.find(x => x.id === st.current)
  const current = builtIn ? { name: builtIn.label } : st.tracks.find(t => t.id === st.current)
  const onLink = current?.kind === 'link'
  const loopLabel = { all: 'Loop playlist', one: 'Loop this song', off: 'No loop' }[st.loop]
  const onFiles = list => { if (list && list.length) addTracks(list); if (fileRef.current) fileRef.current.value = '' }
  return (
    <div className={`ambient music ${compact ? 'compact' : ''}`} onDragOver={e => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); onFiles(e.dataTransfer.files) }}>
      <input ref={fileRef} type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.opus,.flac" multiple hidden onChange={e => onFiles(e.target.files)} />
      {showMain && <div className="mu-sounds" role="group" aria-label="Ambient sounds">
        <span className="mu-sounds-label">Ambient sounds</span>
        {SOUNDS.map(x => <button type="button" key={x.id} className={`mu-chip ${st.current === x.id ? 'on' : ''}`} aria-pressed={st.current === x.id && st.playing} onClick={() => st.current === x.id && st.playing ? pauseAmbient() : playTrack(x.id)}>{x.label}</button>)}
      </div>}
      {linkOpen && showLib && <form className="mu-link" onSubmit={submitLink}>
        <input autoFocus value={link} onChange={e => setLink(e.target.value)} placeholder="Paste a Spotify or YouTube link" aria-label="Spotify or YouTube link" inputMode="url" autoComplete="off" spellCheck="false" />
        <button className="primary-button" disabled={!link.trim()}>Add</button>
        <button type="button" className="quiet-button" onClick={() => { setLinkOpen(false); setLink('') }}>Cancel</button>
      </form>}
      {!st.tracks.length && !builtIn ? (!showLib ? null :
        <button type="button" className={`mu-empty ${drag ? 'drag' : ''}`} onClick={() => fileRef.current?.click()}>
          <span className="mu-empty-icon"><MIcon name="note" /></span>
          <strong>Add your own music</strong>
          <small>Choose audio files (or drop them here) to make a playlist. They sync to your other devices when you are signed in.</small>
        </button>
      ) : (
        <>
          {showMain && <>
          <div className="amb-now">
            <button type="button" className={`amb-toggle ${st.playing || st.embedOn ? 'on' : ''}`} onClick={() => (onLink ? (st.embedOn ? closeEmbed() : playTrack(current.id)) : toggleAmbient())} aria-label={st.playing || st.embedOn ? (onLink ? 'Close player' : 'Pause') : 'Play'}><MIcon name={st.playing || st.embedOn ? (onLink ? 'x' : 'pause') : 'play'} /></button>
            <div className="amb-title"><strong>{current ? current.name : 'Pick a song'}</strong><small>{onLink ? (st.embedOn ? `Playing from ${current.provider === 'spotify' ? 'Spotify' : 'YouTube'} in the player` : `${current.provider === 'spotify' ? 'Spotify' : 'YouTube'} link`) : `${st.playing ? 'Playing' : 'Paused'} · ${builtIn ? 'Ambient loop' : `${st.tracks.length} ${st.tracks.length === 1 ? 'song' : 'songs'}`}`}</small></div>
            <label className="amb-vol"><span className="sr-only">Volume</span><input type="range" min="0" max="1" step="0.02" value={st.vol} style={{ '--pct': `${st.vol * 100}%` }} onChange={e => setAmbientVolume(Number(e.target.value))} aria-label="Volume" /></label>
          </div>
          {!onLink && <div className="mu-seek"><span>{mmss(st.time)}</span><input type="range" min="0" max={Math.max(1, st.duration)} step="1" value={Math.min(st.time, st.duration || 0)} style={{ '--pct': `${st.duration ? (st.time / st.duration) * 100 : 0}%` }} onChange={e => seekAmbient(Number(e.target.value))} aria-label="Seek" /><span>{mmss(st.duration)}</span></div>}
          <div className="mu-controls">
            <button type="button" className="mu-btn" onClick={prevTrack} aria-label="Previous song" title="Previous"><MIcon name="prev" /></button>
            <button type="button" className="mu-btn" onClick={nextTrack} aria-label="Next song" title="Next"><MIcon name="next" /></button>
            <button type="button" className={`mu-btn wide ${st.loop !== 'off' ? 'on' : ''}`} onClick={cycleLoop} aria-label={loopLabel} title={loopLabel}><MIcon name="loop" /><span>{st.loop === 'one' ? 'Loop 1' : st.loop === 'all' ? 'Loop all' : 'No loop'}</span></button>
            <button type="button" className={`mu-btn wide ${st.shuffle ? 'on' : ''}`} onClick={toggleShuffle} aria-pressed={st.shuffle} title="Shuffle"><MIcon name="shuffle" /><span>Shuffle</span></button>
            {part === 'all' && <button type="button" className="mu-btn wide add" onClick={() => fileRef.current?.click()}><MIcon name="plus" /><span>Add music</span></button>}
            {part === 'all' && <button type="button" className={`mu-btn wide ${linkOpen ? 'on' : ''}`} onClick={() => setLinkOpen(o => !o)} aria-expanded={linkOpen}><MIcon name="link" /><span>Paste link</span></button>}
          </div>
          </>}
          {showLib && <>
          {part === 'library' && <div className="mu-libtools"><button type="button" className="outline-button" onClick={() => fileRef.current?.click()}><MIcon name="plus" /> Add music</button><button type="button" className={`outline-button ${linkOpen ? 'on' : ''}`} onClick={() => setLinkOpen(o => !o)} aria-expanded={linkOpen}><MIcon name="link" /> Paste link</button></div>}
          <ol className={`mu-list ${drag ? 'drag' : ''}`}>
            {st.tracks.map((t, i) => (
              <li key={t.id} className={st.current === t.id ? 'cur' : ''}>
                <button type="button" className="mu-row" onClick={() => st.current === t.id && st.playing ? pauseAmbient() : playTrack(t.id)} aria-label={`Play ${t.name}`}>
                  <span className="mu-idx">{st.current === t.id && st.playing ? <i className="mu-eq" /> : i + 1}</span>
                  <span className="mu-name"><strong>{t.name}</strong><small>{t.kind === 'link' ? (t.provider === 'spotify' ? 'Spotify' : 'YouTube') : mb(t.size)}{st.cloud !== 'off' && <span className={`mu-sync ${t.synced ? 'ok' : ''}`} title={t.synced ? 'Synced to your other devices' : 'Only on this device for now'}> · {t.synced ? 'Synced' : 'This device only'}</span>}</small></span>
                </button>
                <span className="mu-tools">
                  <button type="button" onClick={() => { const n = window.prompt('Rename', t.name); if (n && n.trim()) renameTrack(t.id, n) }} aria-label={`Rename ${t.name}`}><MIcon name="edit" /></button>
                  <button type="button" onClick={() => moveTrack(t.id, -1)} disabled={i === 0} aria-label={`Move ${t.name} up`}><MIcon name="up" /></button>
                  <button type="button" onClick={() => moveTrack(t.id, 1)} disabled={i === st.tracks.length - 1} aria-label={`Move ${t.name} down`}><MIcon name="down" /></button>
                  <button type="button" onClick={() => removeTrack(t.id)} aria-label={`Remove ${t.name}`}><MIcon name="x" /></button>
                </span>
              </li>
            ))}
          </ol>
          </>}
        </>
      )}
      {!st.tracks.length && !builtIn && !linkOpen && <button type="button" className="quiet-button mu-linkhint" onClick={() => setLinkOpen(true)}><MIcon name="link" /> or paste a Spotify / YouTube link</button>}
      {st.syncNote && <p className="mu-note" role="status">{st.syncNote}</p>}
      {st.error && <p className="mu-error" role="alert">{st.error} <button type="button" className="text-button" onClick={clearError}>Dismiss</button></p>}
    </div>
  )
}

// Small button that opens the music controls in a popover (used inside the notes editor).
export function AmbientButton() {
  const st = useSyncExternalStore(ambient.subscribe, ambient.get)
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    if (!open) return
    const down = e => { if (!box.current?.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])
  const cur = SOUNDS.find(x => x.id === st.current) ? { name: SOUNDS.find(x => x.id === st.current).label } : st.tracks.find(t => t.id === st.current)
  return (
    <div className="amb-pop-wrap" ref={box}>
      <button type="button" className={`outline-button amb-btn ${st.playing ? 'live' : ''}`} aria-expanded={open} onClick={() => setOpen(o => !o)} title="Your music while you write"><MIcon name="head" />{st.playing && cur ? cur.name.slice(0, 18) : 'Music'}</button>
      {open && <div className="amb-pop" role="dialog" aria-label="Music"><AmbientPlayer compact /></div>}
    </div>
  )
}

export function FocusPeach({ ratio, running, peach = false }) {
  const r = Math.min(1, Math.max(0, ratio)); const C = 2 * Math.PI * 44
  if (peach) return (
    <div className={`focus-peach ${running ? 'running' : ''}`} role="img" aria-label={`${Math.round(r * 100)} percent of this session done`}>
      <PeachFill ratio={r} id="focus-fill" classes={{ rect: 'fp-rect', empty: 'fp-empty', full: 'fp-full', leaf: 'fp-leaf' }} />
    </div>
  )
  return (
    <div className={`focus-peach focus-ring ${running ? 'running' : ''}`} role="img" aria-label={`${Math.round(r * 100)} percent of this session done`}>
      <svg viewBox="0 0 100 100"><circle className="fr-track" cx="50" cy="50" r="44" /><circle className="fr-bar" cx="50" cy="50" r="44" strokeDasharray={C} strokeDashoffset={C * (1 - r)} transform="rotate(-90 50 50)" /></svg>
    </div>
  )
}

const PLANETS = [
  { name: 'Mercury', r: 26, color: '#b9a99a', size: 3, t: 6, fact: 'The smallest planet and the closest to the Sun. A year here lasts only 88 Earth days.' },
  { name: 'Venus', r: 40, color: '#e8c48f', size: 4.6, t: 10, fact: 'The hottest planet, thanks to a thick carbon dioxide atmosphere. It spins backwards.' },
  { name: 'Earth', r: 55, color: '#5b8def', size: 5, t: 14, fact: 'The only known planet with liquid water on its surface and life. One moon.' },
  { name: 'Mars', r: 70, color: '#d6654d', size: 4, t: 20, fact: 'A cold desert world with the tallest volcano in the solar system, Olympus Mons.' },
  { name: 'Jupiter', r: 92, color: '#d9a273', size: 9, t: 34, fact: 'The largest planet. Its Great Red Spot is a storm bigger than Earth.' },
  { name: 'Saturn', r: 113, color: '#e3cf8f', size: 7.6, t: 46, ring: true, fact: 'Famous for its icy rings. It is so light for its size that it would float in water.' },
  { name: 'Uranus', r: 130, color: '#8fd3d6', size: 6, t: 60, fact: 'An ice giant that rolls around the Sun tilted on its side.' },
  { name: 'Neptune', r: 144, color: '#4f6fd6', size: 5.8, t: 74, fact: 'The windiest planet, with storms faster than the speed of sound.' },
]
const ORGANELLES = [
  { id: 'nucleus', name: 'Nucleus', text: 'Holds the DNA and directs the cell. The nucleolus inside builds ribosome parts.' },
  { id: 'mito', name: 'Mitochondria', text: 'Make most of the cell\'s ATP through cellular respiration.' },
  { id: 'er', name: 'Endoplasmic reticulum', text: 'Rough ER (with ribosomes) helps make proteins. Smooth ER makes lipids and detoxifies.' },
  { id: 'golgi', name: 'Golgi apparatus', text: 'Modifies, sorts and packages proteins and lipids for delivery.' },
  { id: 'lyso', name: 'Lysosome', text: 'Breaks down waste and worn-out parts with digestive enzymes.' },
  { id: 'membrane', name: 'Plasma membrane', text: 'A flexible boundary that controls what enters and leaves the cell.' },
]
export function Explore() {
  const [tab, setTab] = useState('space'); const [planet, setPlanet] = useState('Earth'); const [part, setPart] = useState('nucleus')
  const p = PLANETS.find(x => x.name === planet); const o = ORGANELLES.find(x => x.id === part)
  const hot = id => ({ className: `cell-part ${part === id ? 'on' : ''}`, onClick: () => setPart(id), tabIndex: 0, role: 'button', 'aria-label': ORGANELLES.find(x => x.id === id).name, onKeyDown: e => { if (e.key === 'Enter') setPart(id) } })
  return (
    <div className="explore">
      <div className="inline-view-switch"><button type="button" className={tab === 'space' ? 'selected' : ''} onClick={() => setTab('space')}>Solar system</button><button type="button" className={tab === 'cell' ? 'selected' : ''} onClick={() => setTab('cell')}>Animal cell</button></div>
      {tab === 'space' ? (
        <>
          <svg viewBox="0 0 300 300" className="space-svg" role="img" aria-label="Solar system. Click a planet to learn about it.">
            <circle cx="150" cy="150" r="14" className="sun" />
            {PLANETS.map(pl => <circle key={`o${pl.name}`} cx="150" cy="150" r={pl.r} className="orbit-ring" />)}
            {PLANETS.map(pl => <g key={pl.name} className="orbit" style={{ animationDuration: `${pl.t}s` }}><g className={`planet ${planet === pl.name ? 'on' : ''}`} onClick={() => setPlanet(pl.name)} tabIndex={0} role="button" aria-label={pl.name} onKeyDown={e => { if (e.key === 'Enter') setPlanet(pl.name) }}><circle cx={150 + pl.r} cy="150" r={Math.max(pl.size, 7)} fill="transparent" />{pl.ring && <ellipse cx={150 + pl.r} cy="150" rx={pl.size * 1.9} ry={pl.size * 0.6} className="saturn-ring" />}<circle cx={150 + pl.r} cy="150" r={pl.size} fill={pl.color} /></g></g>)}
          </svg>
          <div className="explore-info"><strong>{p.name}</strong><p>{p.fact}</p><small>Click any planet.</small></div>
        </>
      ) : (
        <>
          <svg viewBox="0 0 300 220" className="cell-svg" role="img" aria-label="Animal cell. Click a part to learn about it.">
            <ellipse cx="150" cy="110" rx="138" ry="98" {...hot('membrane')} className={`cell-part membrane ${part === 'membrane' ? 'on' : ''}`} />
            <g {...hot('nucleus')}><circle cx="140" cy="105" r="40" className="nucleus" /><circle cx="148" cy="100" r="13" className="nucleolus" /></g>
            <g {...hot('er')}><path d="M190 70 q22 6 14 24 t-6 26 t18 18" className="er" /><path d="M200 66 q24 8 16 26 t-4 26 t18 16" className="er" /></g>
            <g {...hot('golgi')}><path d="M64 150 q22 -10 44 0" className="golgi" /><path d="M62 158 q24 -10 48 0" className="golgi" /><path d="M64 166 q22 -10 44 0" className="golgi" /></g>
            <g {...hot('mito')}><ellipse cx="86" cy="76" rx="20" ry="10" className="mito" transform="rotate(-25 86 76)" /><ellipse cx="205" cy="160" rx="20" ry="10" className="mito" transform="rotate(20 205 160)" /></g>
            <g {...hot('lyso')}><circle cx="120" cy="170" r="9" className="lyso" /><circle cx="232" cy="118" r="8" className="lyso" /></g>
            {[[100, 120], [180, 150], [170, 56], [238, 96], [112, 54]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" className="ribo" />)}
          </svg>
          <div className="explore-info"><strong>{o.name}</strong><p>{o.text}</p><small>Click a part of the cell.</small></div>
        </>
      )}
    </div>
  )
}


// The Spotify / YouTube player. It lives once at the top of the app, so it keeps playing as you change pages.
export function EmbedDock() {
  const st = useSyncExternalStore(ambient.subscribe, ambient.get)
  const [min, setMin] = useState(false)
  const cur = st.tracks.find(t => t.id === st.current)
  if (!st.embedOn || !cur || cur.kind !== 'link' || !cur.src) return null
  const tell = e => { try { e.currentTarget.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'ip', channel: 'widget' }), '*') } catch { /* optional */ } }
  return (
    <div className={`embed-dock ${min ? 'min' : ''} ${cur.provider}`} role="region" aria-label="Music player">
      <div className="ed-bar">
        <span className="ed-title" title={cur.name}><b>{cur.provider === 'spotify' ? 'Spotify' : 'YouTube'}</b> {cur.name}</span>
        <button type="button" onClick={prevTrack} aria-label="Previous song"><MIcon name="prev" /></button>
        <button type="button" onClick={nextTrack} aria-label="Next song"><MIcon name="next" /></button>
        <button type="button" onClick={() => setMin(m => !m)} aria-label={min ? 'Expand player' : 'Minimize player'}><MIcon name={min ? 'up' : 'down'} /></button>
        <button type="button" onClick={closeEmbed} aria-label="Close player"><MIcon name="x" /></button>
      </div>
      <iframe id="ip-embed-frame" key={cur.id} title={cur.name} src={cur.src} height={cur.h} allow="autoplay; encrypted-media; clipboard-write; fullscreen; picture-in-picture" loading="eager" onLoad={tell} style={{ display: min ? 'none' : 'block' }} />
      {!min && cur.provider === 'spotify' && <p className="ed-hint">Press play in the player. Spotify may ask you to sign in for full songs.</p>}
    </div>
  )
}
