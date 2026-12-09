import { useEffect, useState } from 'react'

// Four "science cards" for the Overview: Solar System, Animal Cell, Anatomy & Physiology, Chemistry.
// Each card has an illustration you can click, a one-line note that expands, and an Expand button for a bigger view.

const Icon = ({ name }) => {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const paths = {
    space: <><circle cx="12" cy="12" r="5" /><path d="M3.2 15.5c-1.2-1.4-.3-3.4 2.6-5.2 3.4-2.1 8.3-3.1 12.2-2.5 3 .5 4.4 1.7 3.6 3.4" /></>,
    cell: <><ellipse cx="12" cy="12" rx="9.5" ry="8" /><circle cx="12.5" cy="11.5" r="3" /><circle cx="7" cy="8.5" r=".9" /><circle cx="17.2" cy="16" r=".9" /><circle cx="7.5" cy="15.5" r=".9" /></>,
    body: <><path d="M12 20.5c-4.2-3.1-7-5.7-7-9.2 0-2.3 1.7-4 3.8-4 1.3 0 2.5.7 3.2 1.9.7-1.2 1.9-1.9 3.2-1.9 2.1 0 3.8 1.7 3.8 4 0 3.5-2.8 6.1-7 9.2Z" /></>,
    chem: <><circle cx="6" cy="17.5" r="2.5" /><circle cx="18" cy="17.5" r="2.5" /><circle cx="12" cy="6.5" r="2.5" /><path d="M10.7 8.7 7.3 15.2M13.3 8.7l3.4 6.5M8.5 17.5h7" /></>,
    hand: <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0 0V4.5a1.5 1.5 0 0 1 3 0V10m0 0V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 6.5-6 6.5-2.6 0-4-1.2-5.3-3.2L4 13.2a1.4 1.4 0 0 1 2.3-1.5L9 14.5" />,
    expand: <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    chev: <path d="m6 9 6 6 6-6" />,
    spark: <path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />,
    flask: <path d="M9.5 3.5h5M10.5 3.5v6L5 19a1.6 1.6 0 0 0 1.4 2.4h11.2A1.6 1.6 0 0 0 19 19l-5.5-9.5v-6" />,
    heart: <path d="M12 20c-5-3.6-8-6.4-8-10a4.4 4.4 0 0 1 8-2.5A4.4 4.4 0 0 1 20 10c0 3.6-3 6.4-8 10Z" />,
  }
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...p}>{paths[name]}</svg>
}

/* ---------- data ---------- */
const PLANETS = [
  { id: 'Mercury', name: 'Mercury', color: '#c9b3a4', r: 5, rx: 56, ry: 24, t: 215, fact: 'The smallest planet and the closest to the Sun. A year here lasts only 88 Earth days.' },
  { id: 'Venus', name: 'Venus', color: '#f0c58f', r: 8, rx: 98, ry: 38, t: 322, fact: 'The hottest planet, thanks to a thick carbon dioxide atmosphere. It spins backwards.' },
  { id: 'Earth', name: 'Earth', color: '#6fa3f0', r: 9, rx: 142, ry: 52, t: 24, fact: 'The only known planet with liquid water on its surface, and life. It has one moon.' },
  { id: 'Mars', name: 'Mars', color: '#e0735a', r: 7, rx: 186, ry: 64, t: 302, fact: 'A cold desert world with the tallest volcano in the solar system, Olympus Mons.' },
  { id: 'Jupiter', name: 'Jupiter', color: '#e0a878', r: 20, rx: 252, ry: 84, t: 358, fact: 'The largest planet. Its Great Red Spot is a storm bigger than Earth.' },
  { id: 'Saturn', name: 'Saturn', color: '#ecd592', r: 14, rx: 312, ry: 96, t: 28, ring: true, fact: 'Famous for its icy rings. It is so light for its size that it would float in water.' },
  { id: 'Uranus', name: 'Uranus', color: '#8fd6d8', r: 11, rx: 364, ry: 106, t: 330, fact: 'An ice giant that rolls around the Sun tilted on its side.' },
  { id: 'Neptune', name: 'Neptune', color: '#5f7fe0', r: 11, rx: 414, ry: 112, t: 12, fact: 'The windiest planet, with storms faster than the speed of sound.' },
]
const ORGANELLES = [
  { id: 'nucleus', name: 'Nucleus', color: '#c77ad6', fact: 'Holds the DNA and directs the cell. The nucleolus inside builds ribosome parts.' },
  { id: 'mito', name: 'Mitochondrion', color: '#f27b6a', fact: 'Makes most of the cell’s ATP (usable energy) through cellular respiration.' },
  { id: 'rer', name: 'Rough ER', color: '#b99ae6', fact: 'Studded with ribosomes. It helps make proteins and folds them for delivery.' },
  { id: 'ser', name: 'Smooth ER', color: '#9d8ce8', fact: 'No ribosomes. It makes lipids, stores calcium and helps detoxify the cell.' },
  { id: 'golgi', name: 'Golgi Apparatus', color: '#f2c14e', fact: 'Modifies, sorts and packages proteins and lipids, like the cell’s post office.' },
  { id: 'lyso', name: 'Lysosome', color: '#7fd09a', fact: 'Breaks down waste and worn-out parts with digestive enzymes.' },
]
const SYSTEMS = [
  { id: 'resp', name: 'Respiratory System', color: '#f29a9a', side: 'l', y: 14, at: [80, 100], fact: 'Brings oxygen in and carries carbon dioxide out. Gas swaps happen in tiny air sacs in the lungs.' },
  { id: 'dig', name: 'Digestive System', color: '#f2a36e', side: 'l', y: 44, at: [96, 152], fact: 'Breaks food into nutrients the body can absorb, from the stomach through the intestines.' },
  { id: 'musc', name: 'Muscular System', color: '#e9788c', side: 'l', y: 72, at: [64, 104], fact: 'Muscles contract to move the body, hold posture and keep the heart beating.' },
  { id: 'nerv', name: 'Nervous System', color: '#b99ae6', side: 'r', y: 14, at: [101, 22], fact: 'The brain, spinal cord and nerves send fast electrical signals that coordinate everything.' },
  { id: 'circ', name: 'Circulatory System', color: '#f0627a', side: 'r', y: 44, at: [112, 112], fact: 'The heart pumps blood through vessels to deliver oxygen and nutrients and remove waste.' },
  { id: 'skel', name: 'Skeletal System', color: '#f1dfc9', side: 'r', y: 72, at: [124, 104], fact: 'Bones support the body, protect organs, anchor muscles and make blood cells in marrow.' },
]
const CHEM = [
  { id: 'atom', name: 'Atom', color: '#f27b8c', fact: 'The smallest unit of an element: a nucleus of protons and neutrons with electrons around it.' },
  { id: 'molecule', name: 'Molecule', color: '#f08aa6', fact: 'Two or more atoms joined together, such as O₂ or H₂O.' },
  { id: 'bond', name: 'Chemical Bond', color: '#b99ae6', fact: 'The attraction that holds atoms together. Covalent bonds share electrons; ionic bonds transfer them.' },
  { id: 'element', name: 'Element', color: '#b7a6ec', fact: 'A pure substance made of only one kind of atom, like carbon or oxygen. There are 118 on the periodic table.' },
  { id: 'compound', name: 'Compound', color: '#7fd09a', fact: 'A substance made of two or more different elements bonded together, like water or table salt.' },
]

const TOPICS = [
  { id: 'space', title: 'Solar System', sub: 'Explore our star, planets, and beyond.', icon: 'space', hint: 'Click a planet to explore', intro: 'The solar system is made up of the Sun and everything that orbits it: 8 planets, dwarf planets, moons, asteroids and more.', items: PLANETS, label: 'Planets' },
  { id: 'cell', title: 'Animal Cell', sub: 'Discover the parts that keep a cell alive.', icon: 'cell', hint: 'Click a part to explore', intro: 'Animal cells are eukaryotic cells, meaning they have a nucleus and other membrane-bound organelles.', items: ORGANELLES, label: 'Organelles' },
  { id: 'body', title: 'Anatomy & Physiology', sub: 'Explore how the human body works.', icon: 'heart', hint: 'Click a system to explore', intro: 'Your body is made up of systems that work together to keep you alive and healthy.', items: SYSTEMS, label: 'Body systems' },
  { id: 'chem', title: 'Chemistry', sub: 'Explore atoms, molecules and how they interact.', icon: 'chem', hint: 'Click a molecule to explore', intro: 'Chemistry helps us understand what everything is made of and how it changes.', items: CHEM, label: 'Key ideas' },
]

/* ---------- illustrations ---------- */
const rad = d => (d * Math.PI) / 180

function SpaceStage({ sel, pick }) {
  const cx = 150, cy = 120
  return (
    <svg viewBox="0 0 560 240" className="sci-svg sci-space" role="group" aria-label="Solar system">
      <defs><radialGradient id="sci-sun" cx="40%" cy="40%"><stop offset="0" stopColor="#ffe3a3" /><stop offset=".6" stopColor="#f7b24f" /><stop offset="1" stopColor="#ef8a3c" /></radialGradient><radialGradient id="sci-glow"><stop offset="0" stopColor="#ffb85c" stopOpacity=".5" /><stop offset="1" stopColor="#ffb85c" stopOpacity="0" /></radialGradient></defs>
      {[[10, 60, 6], [330, 214, 10, 5], [470, 26, 8, 8], [520, 200, 6, 4], [222, 18, 6, 4], [30, 214, 8, 6]].map(([x, y, s], i) => <path key={i} className="sci-twinkle" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}z`} />)}
      {PLANETS.map(pl => <ellipse key={`o${pl.id}`} cx={cx} cy={cy} rx={pl.rx} ry={pl.ry} className={`sci-orbit ${sel === pl.id ? 'on' : ''}`} />)}
      <circle cx={cx} cy={cy} r="52" fill="url(#sci-glow)" />
      <circle cx={cx} cy={cy} r="24" fill="url(#sci-sun)" />
      {PLANETS.map(pl => {
        const x = cx + pl.rx * Math.cos(rad(pl.t)), y = cy + pl.ry * Math.sin(rad(pl.t))
        return (
          <g key={pl.id} className={`sci-hot sci-planet ${sel === pl.id ? 'on' : ''}`} role="button" tabIndex={0} aria-label={pl.name} aria-pressed={sel === pl.id} onClick={() => pick(pl.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(pl.id) } }}>
            <circle cx={x} cy={y} r={pl.r + 9} fill="transparent" />
            {pl.ring && <ellipse cx={x} cy={y} rx={pl.r * 2.1} ry={pl.r * 0.62} transform={`rotate(-18 ${x} ${y})`} className="sci-ring" />}
            <circle cx={x} cy={y} r={pl.r} fill={pl.color} />
            {pl.id === 'Earth' && <path d={`M${x - 4} ${y - 2}q3-4 6-1t-1 5q-4 2-5-4z`} fill="#7bd08e" opacity=".8" />}
            {pl.id === 'Jupiter' && <path d={`M${x - pl.r + 2} ${y - 3}h${pl.r * 2 - 4}M${x - pl.r + 1} ${y + 4}h${pl.r * 2 - 2}`} stroke="#c9825a" strokeWidth="2" opacity=".6" />}
            {sel === pl.id && <circle cx={x} cy={y} r={pl.r + 5} className="sci-halo" />}
          </g>
        )
      })}
    </svg>
  )
}

function CellStage({ sel, pick }) {
  const hot = id => ({ className: `sci-hot sci-part ${sel === id ? 'on' : ''}`, role: 'button', tabIndex: 0, 'aria-label': ORGANELLES.find(o => o.id === id).name, 'aria-pressed': sel === id, onClick: () => pick(id), onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id) } } })
  return (
    <svg viewBox="0 0 400 250" className={`sci-svg sci-cell ${sel ? 'has-sel' : ''}`} role="group" aria-label="Animal cell">
      <defs><radialGradient id="sci-cellg" cx="45%" cy="40%"><stop offset="0" stopColor="#ffd9d2" /><stop offset=".7" stopColor="#f6b7b0" /><stop offset="1" stopColor="#ee9a9a" /></radialGradient><radialGradient id="sci-nuc" cx="50%" cy="45%"><stop offset="0" stopColor="#d58be0" /><stop offset="1" stopColor="#a65bc0" /></radialGradient></defs>
      <path d="M62 120C58 62 120 28 200 28s150 26 156 84c6 64-52 112-150 112S66 184 62 120Z" fill="url(#sci-cellg)" stroke="#e98a94" strokeWidth="5" />
      <g {...hot('rer')}>
        <path d="M244 52c34-6 62 6 66 36s-16 54-46 62" fill="none" stroke="#a86fcf" strokeWidth="13" strokeLinecap="round" />
        <path d="M262 56c26-2 44 10 44 34s-12 40-34 50" fill="none" stroke="#c6a5ee" strokeWidth="8" strokeLinecap="round" />
        {[[250, 60], [262, 70], [270, 86], [268, 104], [258, 120], [286, 66], [296, 84]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.6" fill="#7f4aa6" />)}
      </g>
      <g {...hot('ser')}>
        <path d="M232 160c14-6 30-2 36 8s-2 22-16 24-18-8-30-6" fill="none" stroke="#a79bec" strokeWidth="9" strokeLinecap="round" />
        <path d="M280 178c12 0 20 8 18 18" fill="none" stroke="#a79bec" strokeWidth="9" strokeLinecap="round" />
      </g>
      <g {...hot('nucleus')}><circle cx="170" cy="112" r="50" fill="url(#sci-nuc)" stroke="#8f4aae" strokeWidth="3" /><circle cx="170" cy="112" r="38" fill="none" stroke="#e6b6f0" strokeOpacity=".5" strokeWidth="2" /><circle cx="176" cy="108" r="15" fill="#7a3a96" /></g>
      <g {...hot('mito')}>
        {[[100, 70, -28], [296, 176, 16], [128, 190, 8]].map(([x, y, a], i) => <g key={i} transform={`rotate(${a} ${x} ${y})`}><ellipse cx={x} cy={y} rx="30" ry="14" fill="#f27b6a" stroke="#c9483f" strokeWidth="2" /><path d={`M${x - 20} ${y}q5-8 10 0t10 0t10 0t10 0`} fill="none" stroke="#ffd0c6" strokeWidth="2" strokeLinecap="round" /></g>)}
      </g>
      <g {...hot('golgi')}>
        {[0, 1, 2, 3].map(i => <path key={i} d={`M${86 + i * 3} ${138 + i * 9}q30-14 62 0`} fill="none" stroke="#f2c14e" strokeWidth="6" strokeLinecap="round" />)}
      </g>
      <g {...hot('lyso')}>
        {[[236, 120, 9], [330, 120, 8], [96, 108, 7]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#7fd09a" stroke="#3f9b5f" strokeWidth="2" />)}
      </g>
      {[[210, 40], [120, 52], [340, 150], [200, 206], [78, 164], [150, 214]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill="#d9707e" opacity=".7" />)}
    </svg>
  )
}

function BodyStage({ sel, pick }) {
  const cls = id => `sci-sys sys-${id} ${sel === id ? 'on' : ''}`
  return (
    <div className={`sci-body-stage ${sel ? 'has-sel' : ''}`}>
      <div className="sci-chips left">{SYSTEMS.filter(s => s.side === 'l').map(s => <button type="button" key={s.id} style={{ top: `${s.y}%` }} className={`sci-chip ${sel === s.id ? 'on' : ''}`} onClick={() => pick(s.id)} aria-pressed={sel === s.id}><i style={{ background: s.color }} />{s.name}</button>)}</div>
      <svg viewBox="0 0 200 270" className="sci-svg sci-human" role="group" aria-label="Human body systems">
        {SYSTEMS.map(s => <g key={`c${s.id}`} className={`sci-conn ${sel === s.id ? 'on' : ''}`}><path d={`M${s.at[0]} ${s.at[1]}L${s.side === 'l' ? -4 : 204} ${s.y * 2.7}`} /><circle cx={s.at[0]} cy={s.at[1]} r="2.4" /></g>)}
        <path className="sci-silhouette" d="M100 8c-11 0-19 9-19 21 0 9 4 16 10 20l-1 8c-14 3-29 7-34 17-6 13-8 50-12 80-1 8 12 10 14 2 3-16 6-38 10-52v60c0 22-4 48-6 82-1 8 16 10 18 2l9-70c1-4 3-4 4 0l9 70c2 8 19 6 18-2-2-34-6-60-6-82v-60c4 14 7 36 10 52 2 8 15 6 14-2-4-30-6-67-12-80-5-10-20-14-34-17l-1-8c6-4 10-11 10-20 0-12-8-21-19-21Z" />
        <g className={cls('skel')}><path d="M100 60v118" /><path d="M100 76q-26 0-32 22M100 76q26 0 32 22M100 92q-22 2-26 24M100 92q22 2 26 24M100 108q-17 3-20 22M100 108q17 3 20 22" /><path d="M78 168q22 -8 44 0l-4 24q-18 8-36 0Z" /><circle cx="100" cy="30" r="14" fill="none" /></g>
        <g className={cls('musc')}><ellipse cx="66" cy="96" rx="9" ry="22" transform="rotate(8 66 96)" /><ellipse cx="134" cy="96" rx="9" ry="22" transform="rotate(-8 134 96)" /><ellipse cx="86" cy="86" rx="15" ry="10" /><ellipse cx="114" cy="86" rx="15" ry="10" /><ellipse cx="86" cy="212" rx="10" ry="26" /><ellipse cx="114" cy="212" rx="10" ry="26" /></g>
        <g className={cls('resp')}><path d="M100 52v34M100 82l-10 10M100 82l10 10" className="line" /><path d="M92 84c-6-6-20-4-24 12-3 12-1 24 4 28 8 2 20-4 20-16Z" /><path d="M108 84c6-6 20-4 24 12 3 12 1 24-4 28-8 2-20-4-20-16Z" /></g>
        <g className={cls('dig')}><path d="M92 136c8-6 24-4 26 6s-8 14-14 12-8 0-12-6Z" /><path d="M80 164c0-8 40-8 40 0s-8 8-8 14 8 6 8 12-40 6-40 0 8-6 8-12-8-6-8-14Z" className="gut" /></g>
        <g className={cls('circ')}><path d="M104 100c-10-8-22 0-18 11 3 9 12 16 18 22 6-6 15-13 18-22 4-11-8-19-18-11Z" /><path d="M104 100V70M96 128v50M112 128v50" className="line" /></g>
        <g className={cls('nerv')}><path d="M89 26c0-9 8-14 16-12s13 9 8 17-9 8-14 8-10-2-10-13Z" /><path d="M100 46v132M100 80q-20 6-30 20M100 80q20 6 30 20M100 120q-16 6-24 24M100 120q16 6 24 24" className="line" /></g>
      </svg>
      <div className="sci-chips right">{SYSTEMS.filter(s => s.side === 'r').map(s => <button type="button" key={s.id} style={{ top: `${s.y}%` }} className={`sci-chip ${sel === s.id ? 'on' : ''}`} onClick={() => pick(s.id)} aria-pressed={sel === s.id}><i style={{ background: s.color }} />{s.name}</button>)}</div>
    </div>
  )
}

function ChemStage({ sel, pick }) {
  const g = (id, children) => <g className={`sci-hot sci-part ${sel === id ? 'on' : ''}`} role="button" tabIndex={0} aria-label={CHEM.find(c => c.id === id).name} aria-pressed={sel === id} onClick={() => pick(id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(id) } }}>{children}</g>
  return (
    <svg viewBox="0 0 420 250" className={`sci-svg sci-chem ${sel ? 'has-sel' : ''}`} role="group" aria-label="Chemistry">
      {g('molecule', <>
        <path d="M48 70L82 52M82 52L114 78" className="sci-stick" /><circle cx="48" cy="70" r="12" fill="#f08aa6" /><circle cx="82" cy="52" r="14" fill="#f2679a" /><circle cx="114" cy="78" r="12" fill="#b99ae6" />
        <path d="M60 190l24-26M84 164l30 20M84 164l-10-34" className="sci-stick" /><circle cx="60" cy="190" r="11" fill="#7fd09a" /><circle cx="84" cy="164" r="12" fill="#6cc4a8" /><circle cx="114" cy="184" r="10" fill="#7fd09a" /><circle cx="74" cy="130" r="10" fill="#f2c14e" />
      </>)}
      {g('atom', <>
        <ellipse cx="190" cy="120" rx="62" ry="24" className="sci-eorbit" /><ellipse cx="190" cy="120" rx="62" ry="24" className="sci-eorbit" transform="rotate(60 190 120)" /><ellipse cx="190" cy="120" rx="62" ry="24" className="sci-eorbit" transform="rotate(120 190 120)" />
        {[[178, 112, '#f08aa6'], [194, 108, '#b99ae6'], [200, 124, '#f2c14e'], [182, 128, '#f27b6a'], [190, 118, '#c77ad6']].map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="8" fill={c} />)}
        <circle cx="248" cy="106" r="7" fill="#f2679a" /><circle cx="150" cy="140" r="7" fill="#a66ad0" /><circle cx="196" cy="68" r="6" fill="#f08aa6" />
      </>)}
      {g('bond', <>
        <path d="M292 48l16-26h30l16 26-16 26h-30z" className="sci-stick hex" fill="none" /><path d="M346 48l22 0" className="sci-stick" /><path d="M300 24l-14-14" className="sci-stick" />
        {[[292, 48], [308, 22], [338, 22], [354, 48], [338, 74], [308, 74]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#f08aa6" />)}<circle cx="370" cy="48" r="7" fill="#b99ae6" />
      </>)}
      {g('compound', <>
        <path d="M312 118h18v44l34 56c3 6-1 12-8 12h-70c-7 0-11-6-8-12l34-56v-44h-0" className="sci-glass" /><path d="M296 190h52l18 28c3 6-1 12-8 12h-72c-7 0-11-6-8-12z" fill="#f06ea8" opacity=".85" /><path d="M308 118h22" className="sci-stick" /><circle cx="318" cy="206" r="3" fill="#ffd0e4" /><circle cx="332" cy="198" r="2.2" fill="#ffd0e4" />
      </>)}
      {g('element', <>
        <path d="M386 128v90a12 12 0 0 1-24 0v-90z" className="sci-glass" /><path d="M362 172h24v46a12 12 0 0 1-24 0z" fill="#f06ea8" opacity=".85" />
      </>)}
      {[[20, 24, 8], [150, 24, 6], [250, 210, 6], [30, 232, 5], [400, 232, 6]].map(([x, y, s], i) => <path key={i} className="sci-twinkle" style={{ animationDelay: `${i * 0.6}s` }} d={`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}z`} />)}
    </svg>
  )
}

const Legend = ({ items, sel, pick }) => (
  <ul className="sci-legend">{items.map(it => <li key={it.id}><button type="button" className={sel === it.id ? 'on' : ''} onClick={() => pick(it.id)} aria-pressed={sel === it.id}><i style={{ background: it.color }} />{it.name}</button></li>)}</ul>
)

function Stage({ topic, sel, pick }) {
  if (topic.id === 'space') return <SpaceStage sel={sel} pick={pick} />
  if (topic.id === 'body') return <BodyStage sel={sel} pick={pick} />
  const Art = topic.id === 'cell' ? CellStage : ChemStage
  return <div className="sci-art-legend"><Art sel={sel} pick={pick} /><Legend items={topic.items} sel={sel} pick={pick} /></div>
}

/* ---------- card + expanded view ---------- */
function SciCard({ topic, onExpand, big = false }) {
  const [sel, setSel] = useState(null)
  const [open, setOpen] = useState(false)
  const item = topic.items.find(i => i.id === sel)
  const pick = id => { setSel(s => (s === id ? null : id)); setOpen(true) }
  const text = item ? <><strong>{item.name}.</strong> {item.fact}</> : topic.intro
  return (
    <section className={`sci-card sci-${topic.id} ${big ? 'big' : ''}`} aria-label={topic.title}>
      <header className="sci-head">
        <span className="sci-icon"><Icon name={topic.icon} /></span>
        <div><h3>{topic.title}</h3><p>{topic.sub}</p></div>
        {onExpand && <button type="button" className="sci-expand" onClick={onExpand}><Icon name="expand" />Expand</button>}
      </header>
      <div className="sci-stage">
        <Stage topic={topic} sel={sel} pick={pick} />
        {!sel && <span className="sci-hint"><Icon name="hand" />{topic.hint}</span>}
      </div>
      <button type="button" className={`sci-info ${open ? 'open' : ''}`} onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="sci-info-icon"><Icon name={sel ? 'spark' : topic.icon === 'heart' ? 'heart' : topic.id === 'chem' ? 'flask' : 'spark'} /></span>
        <span className="sci-info-text">{text}</span>
        <span className="sci-chev"><Icon name="chev" /></span>
      </button>
      {big && <div className="sci-facts" role="list">{topic.items.map(it => <button type="button" role="listitem" key={it.id} className={sel === it.id ? 'on' : ''} onClick={() => pick(it.id)}><i style={{ background: it.color }} /><span><strong>{it.name}</strong><small>{it.fact}</small></span></button>)}</div>}
    </section>
  )
}

export default function Science() {
  const [full, setFull] = useState(null)
  useEffect(() => {
    if (!full) return
    const key = e => { if (e.key === 'Escape') setFull(null) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [full])
  const topic = TOPICS.find(t => t.id === full)
  return (
    <>
      <div className="sci-grid">{TOPICS.map(t => <SciCard key={t.id} topic={t} onExpand={() => setFull(t.id)} />)}</div>
      {topic && (
        <div className="sci-modal" role="dialog" aria-modal="true" aria-label={topic.title} onMouseDown={e => { if (e.target === e.currentTarget) setFull(null) }}>
          <div className="sci-modal-box">
            <button type="button" className="sci-close" onClick={() => setFull(null)} aria-label="Close"><Icon name="close" /></button>
            <SciCard topic={topic} big />
          </div>
        </div>
      )}
    </>
  )
}
