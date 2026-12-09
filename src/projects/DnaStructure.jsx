import { useMemo, useRef, useState } from 'react'
import { useClock, useTween, Seg, Note, Card, clamp, lerp } from './sim.jsx'

/* Teaching colors: A green, T red, G yellow, C blue. Sugar and phosphate stay gray everywhere. */
const BASES = ['A', 'T', 'G', 'C']
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' }
const NAME = { A: 'adenine', T: 'thymine', G: 'guanine', C: 'cytosine' }
const COLOR = { A: 'var(--bA)', T: 'var(--bT)', G: 'var(--bG)', C: 'var(--bC)' }
const purine = b => b === 'A' || b === 'G'
const bonds = b => (b === 'A' || b === 'T' ? 2 : 3)
const rand = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const randSeq = (n, seed = Date.now()) => { const r = rand(seed); return Array.from({ length: n }, () => BASES[Math.floor(r() * 4)]).join('') }

/* =====================================================================
   0. Zoom from the cell down to DNA
   ===================================================================== */
const LEVELS = [
  { c: [200, 150], k: 1, name: 'Cell', say: 'DNA stores the genetic information in every cell, but it’s a little more specific than that,' },
  { c: [212, 140], k: 3, name: 'Nucleus', say: 'it all comes down to how four building blocks are arranged.' },
  { c: [214, 139], k: 8, name: 'Chromosome', say: 'Zoom order: cell, nucleus, chromosome (tightly packed DNA), DNA molecule.' },
  { c: [214, 139], k: 22, name: 'DNA molecule', say: 'Four colored squares (A, T, G, C) pop up as a preview.' },
]
function helixPath(x0, y0, len, amp, period, phase = 0) {
  const pts = [], pts2 = []
  for (let i = 0; i <= 40; i++) { const y = y0 + (len * i) / 40, a = (i / 40) * (len / period) * 2 * Math.PI + phase; pts.push(`${(x0 + amp * Math.sin(a)).toFixed(2)} ${y.toFixed(2)}`); pts2.push(`${(x0 - amp * Math.sin(a)).toFixed(2)} ${y.toFixed(2)}`) }
  return [`M${pts.join('L')}`, `M${pts2.join('L')}`]
}
function ZoomLadder() {
  const [z, setZ] = useState(0)
  const zz = useTween(z)
  const i = Math.min(2, Math.floor(zz)), f = zz - i
  const a = LEVELS[i], b = LEVELS[Math.min(3, i + 1)]
  const k = Math.exp(lerp(Math.log(a.k), Math.log(b.k), f))
  const cx = lerp(a.c[0], b.c[0], f), cy = lerp(a.c[1], b.c[1], f)
  const [h1, h2] = helixPath(214, 128, 22, 3.6, 6.8)
  const vis = (from, to) => clamp((zz - from) / 0.6) * clamp((to - zz) / 0.6 + 0.0001)
  return (
    <Card title="Where is DNA?" sub="Zoom in from a whole cell to the DNA molecule."
      actions={<div className="pj-btnrow"><button type="button" className="outline-button" disabled={z === 0} onClick={() => setZ(z - 1)}>Zoom out</button><button type="button" className="primary-button" disabled={z === 3} onClick={() => setZ(z + 1)}>Zoom in →</button></div>}>
      <div className="pj-stagewrap pj-stagewrap-even">
        <div className="pj-zoombox">
          <svg viewBox="0 0 400 300" className="pj-svg pj-sim" role="img" aria-label={`Zoom level: ${LEVELS[z].name}`}>
            <g transform={`translate(200 150) scale(${k}) translate(${-cx} ${-cy})`}>
              <ellipse cx="200" cy="150" rx="140" ry="112" className="pj-cell" strokeWidth={2 / k} opacity={clamp(1.4 - zz * 0.7)} />
              <circle cx="212" cy="140" r="42" className="pj-nuc" strokeWidth={1.6 / k} opacity={clamp(1.6 - Math.abs(zz - 1) * 1.1)} />
              {[[198, 126, 30], [226, 128, -25], [200, 152, 60], [228, 150, -50]].map(([x, y, r], j) => (
                <g key={j} opacity={clamp((zz - 0.6) * 1.2) * clamp(2.4 - zz * 0.9)} transform={`translate(${x} ${y}) rotate(${r})`}><rect x="-2" y="-10" width="4" height="20" rx="2" fill={j % 2 ? 'var(--dad)' : 'var(--mom)'} opacity=".55" /></g>
              ))}
              <g transform="translate(214 139)" opacity={clamp((zz - 1.2) * 1.4)}>
                <g transform="rotate(10)"><rect x="-2.6" y="-14" width="5.2" height="28" rx="2.6" style={{ fill: 'var(--mom)' }} opacity={clamp(2.6 - zz)} /></g>
                <g transform="rotate(-10)"><rect x="-2.6" y="-14" width="5.2" height="28" rx="2.6" style={{ fill: 'var(--mom)' }} opacity={clamp(2.6 - zz)} /></g>
              </g>
              <g opacity={clamp((zz - 1.9) * 1.3)} transform="translate(0 0)">
                <path d={h1} fill="none" stroke="var(--gray)" strokeWidth="1.1" /><path d={h2} fill="none" stroke="var(--gray)" strokeWidth="1.1" />
                {Array.from({ length: 12 }, (_, j) => { const y = 129 + j * 1.9, a2 = (j * 1.9 / 6.8) * 2 * Math.PI; const x = 3.6 * Math.sin(a2); return <line key={j} x1={214 - x} y1={y} x2={214 + x} y2={y} stroke={['var(--bA)', 'var(--bG)', 'var(--bT)', 'var(--bC)'][j % 4]} strokeWidth=".7" /> })}
              </g>
            </g>
          </svg>
          <div className={`pj-fourbases ${z === 3 ? 'in' : ''}`} aria-hidden={z !== 3}>{BASES.map(b => <i key={b} style={{ background: COLOR[b] }}>{b}</i>)}</div>
        </div>
        <aside className="pj-side" aria-live="polite">
          <ol className="pj-ladder">{LEVELS.map((l, j) => <li key={l.name} className={j === z ? 'on' : j < z ? 'done' : ''}><button type="button" onClick={() => setZ(j)}>{l.name}</button></li>)}</ol>
          <blockquote className="pj-script">“{LEVELS[z].say}”</blockquote>
          <Note>Zoom order is correct: cell, nucleus, chromosome (tightly packed DNA), DNA molecule.</Note>
        </aside>
      </div>
    </Card>
  )
}

/* =====================================================================
   1. The helix (right-handed, one turn = 10 base pairs)
   ===================================================================== */
const N_BP = 16
function Helix() {
  const [seq, setSeq] = useState('ATGCCATGGCAATCGT')
  const [spin, setSpin] = useState(true)
  const [showM, setShowM] = useState(false)
  const [showL, setShowL] = useState(true)
  const [view, setView] = useState('all')
  const [hov, setHov] = useState(null)
  const [drag, setDrag] = useState(0)
  const dragging = useRef(null)
  const t = useClock(spin)
  const phase = drag + t * 0.7
  const R = 60, X0 = 160, dy = 23, Y0 = 412, OFF = 2.45

  const { items, ends } = useMemo(() => {
    const pts = Array.from({ length: N_BP }, (_, i) => {
      const th = (i / 10) * 2 * Math.PI + phase
      return { i, y: Y0 - i * dy, x1: X0 + R * Math.sin(th), z1: Math.cos(th), x2: X0 + R * Math.sin(th + OFF), z2: Math.cos(th + OFF) }
    })
    const list = []
    pts.forEach((p, i) => {
      const b1 = seq[i], b2 = COMP[b1]
      const a = purine(b1) ? 0.6 : 0.4
      const mx = lerp(p.x1, p.x2, a)
      const zr = (p.z1 + p.z2) / 2
      list.push({ k: `r${i}`, z: zr, kind: 'rung', p, b1, b2, mx })
      list.push({ k: `a${i}`, z: p.z1, kind: 'pho', x: p.x1, y: p.y, zz: p.z1 })
      list.push({ k: `b${i}`, z: p.z2, kind: 'pho', x: p.x2, y: p.y, zz: p.z2 })
      if (i < N_BP - 1) {
        const q = pts[i + 1]
        list.push({ k: `s1${i}`, z: (p.z1 + q.z1) / 2, kind: 'seg', x1: p.x1, y1: p.y, x2: q.x1, y2: q.y, zz: (p.z1 + q.z1) / 2 })
        list.push({ k: `s2${i}`, z: (p.z2 + q.z2) / 2, kind: 'seg', x1: p.x2, y1: p.y, x2: q.x2, y2: q.y, zz: (p.z2 + q.z2) / 2 })
      }
    })
    list.sort((a, b) => a.z - b.z)
    return { items: list, ends: { top: pts[N_BP - 1], bot: pts[0] } }
  }, [seq, phase])

  const showBases = view !== 'backbone', showBack = view !== 'bases'
  const info = hov !== null ? seq[hov] : null
  const op = z => 0.42 + 0.58 * (z + 1) / 2

  return (
    <Card title="The double helix" sub="Drag to rotate. Hover a rung to see the pair."
      actions={<Seg label="Show" value={view} onChange={setView} options={[['all', 'Everything'], ['backbone', 'Backbone'], ['bases', 'Bases']]} />}>
      <div className="pj-split pj-split-helix">
        <div className="pj-helixwrap">
          <svg viewBox="0 0 320 440" className="pj-svg pj-helix" role="img" aria-label="Rotating right-handed DNA double helix with colored base pairs"
            onPointerDown={e => { dragging.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerMove={e => { if (dragging.current !== null) { setDrag(d => d + (e.clientX - dragging.current) * 0.012); dragging.current = e.clientX } }}
            onPointerUp={() => { dragging.current = null }}>
            {items.map(it => {
              if (it.kind === 'rung') {
                if (!showBases) return null
                const { p, b1, b2, mx } = it
                const w = 3.2 + 3 * (it.z + 1) / 2 + (hov === p.i ? 2.5 : 0)
                return (
                  <g key={it.k} opacity={hov === null || hov === p.i ? op(it.z) : op(it.z) * 0.45} onPointerEnter={() => setHov(p.i)} onPointerLeave={() => setHov(null)} style={{ cursor: 'pointer' }}>
                    <line x1={p.x1} y1={p.y} x2={mx} y2={p.y} stroke={COLOR[b1]} strokeWidth={w} strokeLinecap="round" />
                    <line x1={mx} y1={p.y} x2={p.x2} y2={p.y} stroke={COLOR[b2]} strokeWidth={w} strokeLinecap="round" />
                    <line x1={p.x1} y1={p.y} x2={p.x2} y2={p.y} stroke="transparent" strokeWidth="14" />
                  </g>
                )
              }
              if (!showBack) return null
              if (it.kind === 'seg') return <line key={it.k} x1={it.x1} y1={it.y1} x2={it.x2} y2={it.y2} className="pj-backbone" strokeWidth={4 + 2.5 * (it.zz + 1) / 2} opacity={op(it.zz)} />
              return <circle key={it.k} cx={it.x} cy={it.y} r={4.6 + 2 * (it.zz + 1) / 2} className="pj-phos" opacity={op(it.zz)} />
            })}
            {showL && <g className="pj-helixlabels">
              <text x={ends.top.x1 - 8} y={ends.top.y - 12} textAnchor="end">5′</text><text x={ends.top.x2 + 8} y={ends.top.y - 12}>3′</text>
              <text x={ends.bot.x1 - 8} y={ends.bot.y + 20} textAnchor="end">3′</text><text x={ends.bot.x2 + 8} y={ends.bot.y + 20}>5′</text>
              <text x="8" y="40" className="pj-tick">Backbone (outside)</text><text x="8" y="56" className="pj-tick">Bases (inside)</text>
            </g>}
            {showM && <g className="pj-measure">
              <path d={`M${X0 - R} 432h${2 * R}`} /><path d={`M${X0 - R} 428v8M${X0 + R} 428v8`} /><text x={X0} y="426" textAnchor="middle">diameter ≈ 2 nm</text>
              <path d={`M${X0 + R + 30} ${Y0}V${Y0 - 10 * dy}`} /><path d={`M${X0 + R + 26} ${Y0}h8M${X0 + R + 26} ${Y0 - 10 * dy}h8`} />
              <text x={X0 + R + 38} y={Y0 - 5 * dy - 6}>one full turn</text><text x={X0 + R + 38} y={Y0 - 5 * dy + 8}>≈ 3.4 nm</text><text x={X0 + R + 38} y={Y0 - 5 * dy + 22}>= 10 base pairs</text>
              <path d={`M${X0 - R - 30} ${Y0}V${Y0 - dy}`} /><text x={X0 - R - 34} y={Y0 - dy / 2 + 3} textAnchor="end">0.34 nm</text>
            </g>}
          </svg>
        </div>
        <div className="pj-helixinfo">
          <div className="pj-btnrow">
            <button type="button" className="outline-button" aria-pressed={spin} onClick={() => setSpin(v => !v)}>{spin ? 'Pause spin' : 'Spin'}</button>
            <label className="pj-check"><input type="checkbox" checked={showM} onChange={e => setShowM(e.target.checked)} /> Measurements</label>
            <label className="pj-check"><input type="checkbox" checked={showL} onChange={e => setShowL(e.target.checked)} /> Labels</label>
            <button type="button" className="quiet-button" onClick={() => setSeq(randSeq(N_BP))}>Shuffle sequence</button>
          </div>
          <div className="pj-pairbox" aria-live="polite">
            {info ? (
              <>
                <div className="pj-pairrow"><span className="pj-basechip big" style={{ background: COLOR[info] }}>{info}</span><span className="pj-hb">{Array.from({ length: bonds(info) }, (_, j) => <i key={j} />)}</span><span className="pj-basechip" style={{ background: COLOR[COMP[info]] }}>{COMP[info]}</span></div>
                <p><b>{NAME[info]} – {NAME[COMP[info]]}</b>: {bonds(info)} hydrogen bonds. One large base ({purine(info) ? info : COMP[info]}, double ring) plus one small base ({purine(info) ? COMP[info] : info}, single ring), so every rung is the same width.</p>
              </>
            ) : <p className="muted">Hover a rung. A always pairs with T (2 hydrogen bonds). G always pairs with C (3 hydrogen bonds).</p>}
          </div>
          <ul className="pj-keylist">
            <li><b>Right-handed</b> twist: the strands climb to the right.</li>
            <li>Strands are drawn slightly offset (not perfectly opposite) so the wider <b>major groove</b> and narrower <b>minor groove</b> show.</li>
            <li>Sugar and phosphate stay gray; only the bases carry color.</li>
          </ul>
        </div>
      </div>
      <Note>One full turn = 10 base pairs, about 3.4 nm. About one and a half turns are shown so the twist reads. Colors are a teaching convention, not a standard.</Note>
    </Card>
  )
}

/* =====================================================================
   2. Nucleotide builder
   ===================================================================== */
const TIPS = {
  sugar: ['Deoxyribose (sugar)', 'A pentagon. Carbons are numbered 1′, 2′, 3′, 4′ going around from the base; 5′ is the carbon sticking out of the ring.'],
  base: ['Nitrogenous base', 'Attached to the 1′ carbon. This is the only part that changes between nucleotides: A, T, G or C.'],
  phos: ['Phosphate', 'Attached to the 5′ carbon.'],
  oh: ['Free hydroxyl (OH) at 3′', 'Where the next nucleotide’s phosphate will join, forming the backbone.'],
  h: ['2′ carbon: only hydrogen', 'This is the “deoxy” part. Ribose would have an OH here; deoxyribose has only H.'],
}
function BaseShape({ b, x, y, hl }) {
  const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}` }).join(' ')
  const pent = (cx, cy, r) => Array.from({ length: 5 }, (_, i) => { const a = ((Math.PI * 2) / 5) * i - Math.PI / 2 + 0.3; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}` }).join(' ')
  return (
    <g className={hl ? 'pj-hl' : ''} style={{ fill: COLOR[b] }}>
      <polygon points={hex(x, y, 25)} stroke="var(--surface)" strokeWidth="2" />
      {purine(b) && <polygon points={pent(x + 40, y + 6, 20)} stroke="var(--surface)" strokeWidth="2" opacity=".92" />}
      <text x={x + (purine(b) ? 14 : 0)} y={y + 6} textAnchor="middle" className="pj-baseletter">{b}</text>
    </g>
  )
}
function NucleotideLab() {
  const [b, setB] = useState('A')
  const [mode, setMode] = useState('one')
  const [hot, setHot] = useState(null)
  const [nums, setNums] = useState(true)
  const tip = hot ? TIPS[hot] : null
  const on = k => (hot === k ? 'pj-part on' : 'pj-part')
  const P = k => ({ onMouseEnter: () => setHot(k), onMouseLeave: () => setHot(null), onFocus: () => setHot(k), onBlur: () => setHot(null), tabIndex: 0 })
  const chain = [0, 1, 2]
  return (
    <Card title="The building blocks" sub="One nucleotide, then a chain of them."
      actions={<Seg label="View" value={mode} onChange={setMode} options={[['one', 'One nucleotide'], ['chain', 'Linked backbone']]} />}>
      <div className="pj-split pj-split-even">
        {mode === 'one' ? (
          <svg viewBox="0 0 440 280" className="pj-svg" role="img" aria-label={`A nucleotide with deoxyribose, phosphate on 5′, ${NAME[b]} on 1′`}>
            <g className="pj-bonds"><line x1="249" y1="134" x2="296" y2="134" /><line x1="150" y1="134" x2="116" y2="104" /><line x1="116" y1="104" x2="92" y2="84" /><line x1="169" y1="192" x2="146" y2="232" /><line x1="231" y1="192" x2="250" y2="232" /></g>
            <polygon points="200,98 249.5,134 230.6,192 169.4,192 150.5,134" className={`pj-sugar ${hot === 'sugar' ? 'on' : ''}`} {...P('sugar')} />
            <text x="200" y="154" textAnchor="middle" className="pj-tick">sugar</text>
            <g {...P('phos')} className={on('phos')}><circle cx="78" cy="68" r="24" className="pj-phos-big" /><text x="78" y="74" textAnchor="middle" className="pj-baseletter">P</text></g>
            <g {...P('base')} className={on('base')}><BaseShape b={b} x={320} y={134} hl={hot === 'base'} /></g>
            <g {...P('oh')} className={on('oh')}><text x="146" y="252" textAnchor="middle" className="pj-oh">OH</text></g>
            <g {...P('h')} className={on('h')}><text x="252" y="252" textAnchor="middle" className="pj-oh h">H</text></g>
            <text x="200" y="112" textAnchor="middle" className="pj-tick">O</text>
            {nums && <g className="pj-nums"><text x="262" y="126">1′</text><text x="240" y="208">2′</text><text x="152" y="208">3′</text><text x="132" y="150">4′</text><text x="100" y="100">5′</text></g>}
            <text x="320" y="190" textAnchor="middle" className="pj-callout">Nitrogenous base</text><text x="320" y="206" textAnchor="middle" className="pj-tick">{NAME[b]}</text>
            <text x="150" y="30" className="pj-callout">Phosphate</text><text x="200" y="272" textAnchor="middle" className="pj-tick">3′ has OH · 2′ has only H</text>
          </svg>
        ) : (
          <svg viewBox="0 0 440 320" className="pj-svg" role="img" aria-label="Three nucleotides joined by phosphodiester bonds">
            {chain.map(k => {
              const y = 62 + k * 96, base = ['A', 'G', 'C'][k]
              return (
                <g key={k}>
                  <g className="pj-bonds"><line x1="205" y1={y - 8} x2="262" y2={y - 8} /><line x1="155" y1={y - 8} x2="132" y2={y - 28} />{k < 2 && <><line x1="165" y1={y + 21} x2="140" y2={y + 48} /><line x1="140" y1={y + 48} x2="132" y2={y + 68} /></>}{k === 2 && <line x1="165" y1={y + 21} x2="140" y2={y + 46} />}{k === 0 && <line x1="132" y1={y - 28} x2="112" y2={y - 46} />}</g>
                  <polygon points={`180,${y - 26} 205,${y - 8} 195,${y + 21} 165,${y + 21} 155,${y - 8}`} className="pj-sugar" />
                  <g style={{ fill: COLOR[base] }}><rect x="262" y={y - 26} width={purine(base) ? 74 : 48} height="36" rx="8" /><text x={purine(base) ? 299 : 286} y={y - 3} textAnchor="middle" className="pj-baseletter">{base}</text></g>
                  {k < 2 && <g><circle cx="140" cy={y + 48} r="11" className="pj-phos-big" /><text x="140" y={y + 52} textAnchor="middle" className="pj-tick" fill="var(--surface)">P</text></g>}
                  {k === 0 && <g><circle cx="106" cy={y - 52} r="13" className="pj-phos-big" /><text x="106" y={y - 48} textAnchor="middle" className="pj-tick" fill="var(--surface)">P</text><text x="126" y={y - 58} className="pj-tick">5′ end: free phosphate</text></g>}
                  {k === 2 && <text x="140" y={y + 62} textAnchor="middle" className="pj-oh">3′ OH</text>}
                </g>
              )
            })}
            <rect x="112" y="92" width="58" height="58" rx="12" className="pj-bracket" /><text x="30" y="124" className="pj-callout">phosphodiester</text><text x="30" y="138" className="pj-callout">bond</text>
          </svg>
        )}
        <aside className="pj-side" aria-live="polite">
          {mode === 'one' && <>
            <Seg label="Base" value={b} onChange={setB} options={BASES.map(x => [x, `${x} · ${NAME[x]}`])} />
            <label className="pj-check"><input type="checkbox" checked={nums} onChange={e => setNums(e.target.checked)} /> Number the carbons</label>
            <div className="pj-tipbox">{tip ? <><h3>{tip[0]}</h3><p>{tip[1]}</p></> : <p className="muted">Hover or focus a part: the sugar, the phosphate, the base, the OH or the H.</p>}</div>
          </>}
          {mode === 'chain' && <div className="pj-tipbox"><h3>Backbone links</h3><p>The phosphate on the 5′ carbon of one nucleotide joins the 3′ OH of the next (a phosphodiester bond), forming the gray sugar-phosphate backbone.</p><p className="muted">The top end is 5′ (free phosphate). The bottom end is 3′ (free OH).</p></div>}
          <div className="pj-four">
            <h3>Same sugar and phosphate, four bases</h3>
            <div>{BASES.map(x => (
              <button type="button" key={x} className={`pj-nuc4 ${b === x ? 'on' : ''}`} onClick={() => { setB(x); setMode('one') }}>
                <svg viewBox="0 0 110 60" aria-hidden="true"><polygon points="20,12 34,22 29,40 11,40 6,22" className="pj-sugar" /><circle cx="12" cy="10" r="6" className="pj-phos-big" /><rect x="40" y={purine(x) ? 12 : 20} width={purine(x) ? 62 : 38} height={purine(x) ? 36 : 20} rx="6" style={{ fill: COLOR[x] }} /><text x={purine(x) ? 71 : 59} y="35" textAnchor="middle" className="pj-baseletter sm">{x}</text></svg>
                <span>{NAME[x]}</span>
              </button>))}</div>
          </div>
        </aside>
      </div>
      <Note>Base on 1′, phosphate on 5′. Draw A and G as double-ring shapes, T and C as single-ring shapes, so the size differences match real structure.</Note>
    </Card>
  )
}

/* =====================================================================
   3. Pairing: complete the strand
   ===================================================================== */
function PairingLab() {
  const [seq, setSeq] = useState('ATGCCA')
  const [ans, setAns] = useState([])
  const [msg, setMsg] = useState('')
  const [shake, setShake] = useState(0)
  const [hov, setHov] = useState(null)
  const done = ans.length === seq.length
  const guess = b => {
    if (done) return
    const need = COMP[seq[ans.length]]
    if (b === need) { setAns([...ans, b]); setMsg('') }
    else { setShake(s => s + 1); setMsg(`${b} doesn’t pair with ${seq[ans.length]}. ${seq[ans.length] === 'A' || seq[ans.length] === 'T' ? 'A always pairs with T (never C).' : 'G always pairs with C.'}`) }
  }
  const fill = () => { setAns(seq.split('').map(x => COMP[x])); setMsg('') }
  const fresh = () => { setSeq(randSeq(6)); setAns([]); setMsg('') }
  const comp = [['A', 29.5], ['T', 29.5], ['G', 20.5], ['C', 20.5]]
  return (
    <Card title="Complete the strand" sub="If you know one strand, you automatically know the other. Click the base that pairs with the highlighted one."
      actions={<div className="pj-btnrow"><button type="button" className="outline-button" onClick={fresh}>New sequence</button><button type="button" className="quiet-button" onClick={fill}>Reveal</button><button type="button" className="quiet-button" onClick={() => { setAns([]); setMsg('') }}>Reset</button></div>}>
      <div className="pj-ladder2" key={shake} role="group" aria-label="Base pairing ladder">
        {seq.split('').map((b, i) => {
          const a = ans[i], cur = i === ans.length
          return (
            <div key={i} className={`pj-col ${cur ? 'cur' : ''}`}>
              <span className="pj-basechip" style={{ background: COLOR[b], height: purine(b) ? 46 : 30 }}>{b}</span>
              <span className="pj-hb v">{a ? Array.from({ length: bonds(b) }, (_, j) => <i key={j} />) : null}</span>
              {a ? <span className="pj-basechip pop" style={{ background: COLOR[a], height: purine(a) ? 46 : 30 }}>{a}</span> : <span className={`pj-cover ${cur && msg ? 'bad' : ''}`} style={{ height: purine(COMP[b]) ? 46 : 30 }}>{cur ? '?' : ''}</span>}
            </div>
          )
        })}
        <div className="pj-ladder-label top">Strand 1</div><div className="pj-ladder-label bot">Strand 2 (hidden)</div>
      </div>
      <div className="pj-pick" role="group" aria-label="Choose a base">{BASES.map(b => <button type="button" key={b} className="pj-basebtn" style={{ background: COLOR[b] }} onClick={() => guess(b)} disabled={done}>{b}</button>)}</div>
      <p className={`pj-feedback ${done ? 'ok' : msg ? 'bad' : ''}`} aria-live="polite">{done ? `Complete! Written left to right, the partner of ${seq} is ${ans.join('')}.` : msg || 'Pick A, T, G or C.'}</p>
      <h3 className="pj-h3">Human DNA composition (approximate)</h3>
      <div className="pj-bars">{comp.map(([b, v]) => <div key={b} className="pj-barrow" onMouseEnter={() => setHov(b)} onMouseLeave={() => setHov(null)}><span style={{ color: COLOR[b], fontWeight: 800 }}>{b}</span><div><i style={{ width: `${(v / 30) * 100}%`, background: COLOR[b], opacity: hov && hov !== b && hov !== COMP[b] ? 0.4 : 1 }} /></div><b>{v}%</b></div>)}</div>
      <Note>A always across from T (never C), G always across from C. Every pair is one big base plus one small base. A equals T and G equals C. Example partner strand for ATGCCA, read left to right and written in the same direction, is TACGGT.</Note>
    </Card>
  )
}

/* =====================================================================
   4. 5′ and 3′: antiparallel strands
   ===================================================================== */
function Direction() {
  const [seq, setSeq] = useState('ATGCCA')
  const [msg, setMsg] = useState({ k: '', t: 'Try adding a nucleotide to either end of the left strand.' })
  const [nonce, setNonce] = useState(0)
  const add = end => {
    if (end === '5') { setNonce(n => n + 1); setMsg({ k: 'bad', t: 'Not possible at the 5′ end. DNA polymerase can only add nucleotides to the 3′ end.' }); return }
    if (seq.length >= 10) { setMsg({ k: '', t: 'That’s long enough for the demo. Reset to try again.' }); return }
    setSeq(seq + BASES[Math.floor(Math.random() * 4)]); setMsg({ k: 'ok', t: 'Added at the 3′ end. Nucleotides always grow the strand from its 3′ end.' })
  }
  return (
    <Card title="5′ and 3′ ends" sub="Each strand has a direction, and the two run in opposite directions (antiparallel)."
      actions={<button type="button" className="quiet-button" onClick={() => { setSeq('ATGCCA'); setMsg({ k: '', t: 'Try adding a nucleotide to either end of the left strand.' }) }}>Reset</button>}>
      <div className="pj-anti">
        <div className="pj-strand">
          <button type="button" className="pj-end" onClick={() => add('5')} key={`s${nonce}`}>5′ end · add here?</button>
          {seq.split('').map((b, i) => <span key={i} className={`pj-nuc-row ${i >= 6 ? 'new' : ''}`}><i className="pj-bk" /><span className="pj-basechip" style={{ background: COLOR[b], height: purine(b) ? 38 : 26 }}>{b}</span></span>)}
          <button type="button" className="pj-end" onClick={() => add('3')}>3′ end · add here?</button>
          <div className="pj-arrowline down" aria-hidden="true">↓ 5′ → 3′</div>
        </div>
        <div className="pj-mid">{seq.split('').map((b, i) => <span key={i} className="pj-hb v">{Array.from({ length: bonds(b) }, (_, j) => <i key={j} />)}</span>)}<b className="pj-antilabel">Antiparallel</b></div>
        <div className="pj-strand right">
          <span className="pj-end ghost">3′ end</span>
          {seq.split('').map((b, i) => <span key={i} className="pj-nuc-row"><span className="pj-basechip" style={{ background: COLOR[COMP[b]], height: purine(COMP[b]) ? 38 : 26 }}>{COMP[b]}</span><i className="pj-bk" /></span>)}
          <span className="pj-end ghost">5′ end</span>
          <div className="pj-arrowline up" aria-hidden="true">↑ 3′ → 5′</div>
        </div>
      </div>
      <p className={`pj-feedback ${msg.k}`} aria-live="polite" key={`${msg.t}${nonce}`}>{msg.t}</p>
      <div className="pj-callbox">Remember: new nucleotides are added at the 3′ end. It matters again in the replication video.</div>
      <Note>Left strand: 5′ at the top, 3′ at the bottom. Right strand: 3′ at the top, 5′ at the bottom. Label every strand end. Keep this exact orientation in the replication video.</Note>
    </Card>
  )
}

/* =====================================================================
   5. Where is the information?
   ===================================================================== */
const GENES = [
  { id: 1, from: 10, to: 31, name: 'Gene 1', hue: '#8e5bd1', path: 'M30 70c-14-18 4-46 28-44 20 2 30 16 22 32-6 12 10 22 2 36-8 12-30 10-42-2-8-8-18-12-10-22Z' },
  { id: 2, from: 52, to: 76, name: 'Gene 2', hue: '#2fa98f', path: 'M24 40c10-20 38-22 54-8 14 12 4 24 14 36 8 10-4 24-22 22-14-2-14-14-28-16-16-2-26-16-18-34Z' },
]
function Information() {
  const seq = useMemo(() => randSeq(96, 7), [])
  const [sel, setSel] = useState(1)
  const g = GENES.find(x => x.id === sel)
  return (
    <Card title="Where’s the information?" sub="It’s in the order of the bases along a strand. Pick a gene.">
      <div className="pj-seqscroll" role="group" aria-label="A long strand of bases">
        <div className="pj-seqrow" style={{ width: seq.length * 22 }}>
          {seq.split('').map((b, i) => <span key={i} className={`pj-seqbase ${GENES.some(x => i >= x.from && i <= x.to) ? 'in' : ''} ${i >= g.from && i <= g.to ? 'sel' : ''}`} style={{ background: COLOR[b] }}>{b}</span>)}
          {GENES.map(x => (
            <button key={x.id} type="button" className={`pj-bracketlabel ${sel === x.id ? 'on' : ''}`} style={{ left: x.from * 22, width: (x.to - x.from + 1) * 22 }} onClick={() => setSel(x.id)} aria-pressed={sel === x.id}>{x.name}</button>
          ))}
        </div>
      </div>
      <div className="pj-viarna">
        <code>{seq.slice(g.from, g.to + 1)}</code>
        <span className="pj-viaarrow">via RNA →</span>
        <svg viewBox="0 0 120 100" width="110" height="92" role="img" aria-label={`Protein made from ${g.name}`}><path key={g.id} d={g.path} fill={g.hue} opacity=".9" className="pj-protein" /></svg>
      </div>
      <p className="muted">Different sequences make different genes, and a gene’s sequence determines the protein a cell can make. Human genome: about 3.2 billion base pairs.</p>
      <Note>Humans have about 20,000 protein-coding genes. Real genes are typically hundreds to thousands of base pairs long, so genes are shown as bracketed stretches within a much longer strand.</Note>
    </Card>
  )
}

const FACTS = [
  ['≈ 2 nm', 'Helix diameter'], ['≈ 3.4 nm', 'One full turn = 10 base pairs'], ['≈ 0.34 nm', 'Spacing between base pairs'], ['Right-handed', 'Direction of the twist'],
  ['2 and 3', 'Hydrogen bonds: A–T and G–C'], ['A ≈ T ≈ 29.5%', 'G ≈ C ≈ 20.5% (human DNA)'], ['≈ 3.2 billion', 'Base pairs in the human genome'], ['≈ 20,000', 'Protein-coding genes'],
]
function Facts() {
  return (
    <Card title="Key measurements" sub="Reference sheet values.">
      <div className="pj-facts">{FACTS.map(([a, b]) => <div key={a + b} className="pj-fact"><strong>{a}</strong><span>{b}</span></div>)}</div>
      <Note>Purines (A and G) are double-ring and larger; pyrimidines (T and C) are single-ring and smaller. The helix has a wider major groove and a narrower minor groove.</Note>
    </Card>
  )
}

export default function DnaStructure({ go }) {
  return (
    <div className="pj-stack">
      <ZoomLadder />
      <NucleotideLab />
      <Helix />
      <PairingLab />
      <Direction />
      <Information />
      <Facts />
      <div className="pj-next"><span>Next video</span><button type="button" className="primary-button" onClick={() => go('replication')}>DNA replication →</button></div>
    </div>
  )
}
