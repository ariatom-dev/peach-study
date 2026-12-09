import { useEffect, useMemo, useRef, useState } from 'react'
import { Seg, Note, Card, clamp, fmt } from './sim.jsx'

const BASES = ['A', 'T', 'G', 'C']
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' }
const COLOR = { A: 'var(--bA)', T: 'var(--bT)', G: 'var(--bG)', C: 'var(--bC)' }
const baseAt = j => BASES[(j * 5 + (j >> 2) * 3 + 1) % 4]

/* =====================================================================
   1. The replication fork (fork opens to the RIGHT, per the reference sheet)
   ===================================================================== */
const X_L = 30, X_R = 740, YT = 178, YB = 202, OPEN = 82, SPAN = 110, STEP = 12, LF = 96
const sm = u => u * u * (3 - 2 * u)
const yTop = (x, xf) => YT - OPEN * sm(clamp((xf - x) / SPAN))
const yBot = (x, xf) => YB + OPEN * sm(clamp((xf - x) / SPAN))
const poly = (fn, xf, from = X_L, to = X_R) => { const p = []; for (let x = from; x <= to; x += 6) p.push(`${x},${fn(x, xf).toFixed(1)}`); return p.join(' ') }

const FSTEPS = [
  { t: 'Overview', enz: [], say: 'The idea is that the two strands of the double helix separate, and each one serves as a template for a new complementary strand. That means the two resulting DNA molecules are identical to the original, and each one is made of half old and half new, which is why this is called semiconservative replication.', acc: 'Keep the antiparallel layout: show 5′ and 3′ labels. Each daughter helix has exactly one old strand and one new strand (50% old, 50% new).' },
  { t: 'Opening the DNA', enz: ['helicase', 'ssb', 'topo'], say: 'At the origin, an enzyme called helicase separates the two strands by breaking the hydrogen bonds between the bases, and this creates a Y-shaped region called the replication fork. Single-strand binding proteins then keep the strands apart, and topoisomerase prevents the DNA ahead of the fork from twisting too tightly.', acc: 'Fork opens to the right; helicase sits at the junction where the helix opens. Topoisomerase is placed AHEAD of the fork, in the still-closed helix, not behind it.' },
  { t: 'Building new strands', enz: ['helicase', 'ssb', 'topo', 'primase', 'pol'], say: 'Primase lays down a short RNA primer, because DNA polymerase can’t start a new strand from nothing. DNA polymerase then adds nucleotides complementary to the template, only in the 5′ to 3′ direction. On the leading strand it moves toward the fork continuously, but on the lagging strand it has to work away from the fork, so the new strand is made in short pieces called Okazaki fragments, each with its own primer.', acc: 'The primer is RNA (orange), about 5 to 10 nucleotides, and supplies a free 3′ end. Nucleotides are added to the 3′ end of the growing strand, never the 5′ end. Fragments are about 1,000 to 2,000 nucleotides in bacteria and about 100 to 200 in humans; show them as short relative to the leading strand.' },
  { t: 'Finishing and checking', enz: ['helicase', 'ssb', 'topo', 'primase', 'pol', 'ligase'], say: 'After that, the RNA primers are removed and replaced with DNA, and an enzyme called DNA ligase seals the gaps between the fragments so the lagging strand becomes one continuous piece. DNA polymerase also proofreads as it goes, removing nucleotides that don’t match.', acc: 'Polymerase fills the gap by extending the neighboring fragment’s 3′ end. Ligase seals only the final nick. Proofreading removes the wrong nucleotide from the 3′ end of the new strand, then synthesis resumes.' },
]
const ENZ = {
  helicase: ['Helicase', '#a064d6', 'breaks the hydrogen bonds'],
  ssb: ['Single-strand binding proteins', '#4aa3b5', 'keep the strands apart'],
  topo: ['Topoisomerase', '#58a65c', 'relieves twisting ahead of the fork'],
  primase: ['Primase', 'var(--primer)', 'lays down RNA primers'],
  pol: ['DNA polymerase', '#e8756a', 'adds nucleotides at the 3′ end'],
  ligase: ['DNA ligase', '#5b7fcf', 'seals the final nicks'],
}

function ForkSvg({ t, step, sealed }) {
  const xf = 150 + t * 500
  const showNew = step !== 1
  const lead = []
  for (let j = 0; X_L + 6 + j * STEP <= xf - 10; j++) lead.push(j)
  // lagging fragments
  const frags = []
  for (let k = 0; k < 7; k++) {
    const a = X_L + k * LF, right = a + LF
    const p = step === 0 ? 1 : clamp((xf - (right + 26)) / (LF * 0.85))
    const placed = step === 0 ? xf >= a + 20 : xf >= right + 26
    if (placed) frags.push({ k, a, right, p })
  }
  const growing = frags.find(f => f.p > 0 && f.p < 1) || frags[frags.length - 1]
  const lagTiles = []
  if (step === 0) { for (let j = 0; X_L + 6 + j * STEP <= xf - 10; j++) lagTiles.push({ x: X_L + 6 + j * STEP, j, kind: 'dna' }) }
  else frags.forEach(f => {
    for (let m = 0; m < 8; m++) {
      const x = f.a + 6 + m * STEP, j = Math.round((x - X_L - 6) / STEP)
      if (m >= 6) lagTiles.push({ x, j, kind: sealed && step === 3 ? 'dna' : 'primer' })
      else if (f.p >= (6 - m) / 6) lagTiles.push({ x, j, kind: 'dna' })
    }
  })
  const duplex = []
  for (let x = Math.ceil((xf + 4) / STEP) * STEP + 6; x < X_R; x += STEP) duplex.push(x)
  const proofX = X_L + 6 + 20 * STEP
  const proofOn = step === 3 && lead.includes(20)

  return (
    <svg viewBox="0 0 760 360" className="pj-svg pj-fork" role="img" aria-label="Replication fork opening to the right with leading and lagging strands">
      <defs><marker id="pj-big" markerWidth="10" markerHeight="10" refX="6" refY="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="var(--accent-text)" /></marker></defs>
      {/* parental duplex rungs */}
      {duplex.map(x => { const b = baseAt(Math.round((x - X_L - 6) / STEP)); return <line key={x} x1={x} y1={YT + 3} x2={x} y2={YB - 3} stroke={COLOR[b]} strokeWidth="3.2" opacity=".85" /> })}
      {/* templates (old, dark) */}
      <polyline points={poly(yTop, xf)} className="pj-old" /><polyline points={poly(yBot, xf)} className="pj-old" />
      {/* SSB clips */}
      {step >= 1 && [1, 2, 3, 4].map(i => { const x = xf - 40 - i * 42; if (x < X_L + 20) return null; return [yTop(x, xf), yBot(x, xf)].map((y, q) => <rect key={`${i}${q}`} x={x - 5} y={y - 8} width="10" height="16" rx="4" fill={ENZ.ssb[1]} opacity=".9" />) })}
      {/* leading new strand */}
      {showNew && lead.length > 1 && <>
        <polyline points={lead.map(j => `${X_L + 6 + j * STEP},${(yTop(X_L + 6 + j * STEP, xf) + 16).toFixed(1)}`).join(' ')} className="pj-newline" />
        {lead.map(j => { const x = X_L + 6 + j * STEP, y = yTop(x, xf) + 16; const prim = step >= 2 && j < 2 && !(sealed && step === 3); const wrong = proofOn && j === 20; return <rect key={j} x={x - 5} y={y - 5} width="10" height="10" rx="2" style={{ fill: prim ? 'var(--primer)' : COLOR[COMP[baseAt(j)]] }} className={wrong ? 'pj-proof' : ''} /> })}
      </>}
      {/* lagging new strand */}
      {showNew && lagTiles.length > 0 && <>
        {step === 0
          ? <polyline points={lagTiles.map(q => `${q.x},${(yBot(q.x, xf) - 16).toFixed(1)}`).join(' ')} className="pj-newline" />
          : frags.map(f => { const own = lagTiles.filter(q => q.x >= f.a && q.x < f.a + LF); if (own.length < 2) return null; const from = sealed && step === 3 ? f.a : own[0].x - 5; return <polyline key={f.k} points={`${from},${(yBot(from, xf) - 16).toFixed(1)} ${f.a + LF},${(yBot(f.a + LF, xf) - 16).toFixed(1)}`} className="pj-newline" /> })}
        {lagTiles.map(q => <rect key={`${q.x}`} x={q.x - 5} y={yBot(q.x, xf) - 21} width="10" height="10" rx="2" style={{ fill: q.kind === 'primer' ? 'var(--primer)' : COLOR[baseAt(q.j)] }} />)}
        {step === 3 && !sealed && frags.slice(1).map(f => <g key={`n${f.k}`}><line x1={f.a} y1={yBot(f.a, xf) - 30} x2={f.a} y2={yBot(f.a, xf) - 6} className="pj-nick" /></g>)}
      </>}
      {/* enzymes */}
      {step >= 1 && <g><polygon points={`${xf - 6},${190 - 16} ${xf + 22},190 ${xf - 6},${190 + 16}`} fill={ENZ.helicase[1]} stroke="var(--surface)" strokeWidth="2" /><text x={xf + 28} y="186" className="pj-tick">helicase</text></g>}
      {step >= 1 && xf + 90 < X_R && <g transform={`translate(${xf + 80} 190)`}><path d="M-14 0q4-12 7 0t7 0 7 0 7 0" fill="none" stroke={ENZ.topo[1]} strokeWidth="3" strokeLinecap="round" transform="translate(7 0)" /><text x="0" y="-16" textAnchor="middle" className="pj-tick">topoisomerase</text></g>}
      {step >= 2 && lead.length > 1 && (() => { const x = X_L + 6 + lead[lead.length - 1] * STEP, y = yTop(x, xf) + 16; return <g><rect x={x - 6} y={y - 17} width="34" height="34" rx="14" fill={ENZ.pol[1]} stroke="var(--surface)" strokeWidth="2" opacity=".95" /><text x={x + 11} y={y + 3} textAnchor="middle" className="pj-enz-letter">Pol</text></g> })()}
      {step >= 2 && growing && (() => { const m = growing.p > 0 ? Math.max(0, 5 - Math.floor(growing.p * 6 - 1e-6)) : 6; const x = growing.a + 6 + m * STEP - 22, y = yBot(x, xf) - 16; return <g><rect x={x - 12} y={y - 17} width="34" height="34" rx="14" fill={ENZ.pol[1]} stroke="var(--surface)" strokeWidth="2" opacity=".95" /><text x={x + 5} y={y + 3} textAnchor="middle" className="pj-enz-letter">Pol</text>{growing.p < 0.18 && <g><circle cx={growing.right - 10} cy={yBot(growing.right - 10, xf) - 44} r="10" fill={ENZ.primase[1]} /><text x={growing.right - 10} y={yBot(growing.right - 10, xf) - 41} textAnchor="middle" className="pj-enz-letter sm">Pr</text></g>}</g> })()}
      {step >= 3 && sealed && frags.slice(1).map(f => <g key={`l${f.k}`}><circle cx={f.a} cy={yBot(f.a, xf) - 16} r="8" fill={ENZ.ligase[1]} stroke="var(--surface)" strokeWidth="2" /></g>)}
      {proofOn && <g><text x={proofX} y={yTop(proofX, xf) + 44} textAnchor="middle" className="pj-callout">proofreading ✓</text></g>}
      {/* end labels */}
      <g className="pj-ends">
        <text x="10" y={yTop(X_L, xf) - 8}>3′</text><text x="742" y={YT - 8}>5′</text>
        <text x="10" y={yBot(X_L, xf) + 20}>5′</text><text x="742" y={YB + 20}>3′</text>
        {showNew && lead.length > 1 && <><text x="10" y={yTop(X_L, xf) + 40}>5′</text><text x={X_L + 6 + lead[lead.length - 1] * STEP + 36} y={yTop(X_L + 6 + lead[lead.length - 1] * STEP, xf) + 8}>3′</text></>}
        {showNew && lagTiles.length > 0 && <text x="10" y={yBot(X_L, xf) - 28}>3′</text>}
        {showNew && lagTiles.length > 0 && step === 0 && <text x={lagTiles[lagTiles.length - 1].x + 12} y={yBot(lagTiles[lagTiles.length - 1].x, xf) - 22}>5′</text>}
        {showNew && step >= 2 && frags.length > 0 && <text x={frags[frags.length - 1].right + 2} y={yBot(frags[frags.length - 1].right, xf) - 26}>5′</text>}
      </g>
      {/* captions */}
      <text x="40" y="62" className="pj-callout">{step >= 2 ? 'Leading strand: built continuously toward the fork' : 'Top template'}</text>
      {step >= 2 && <path d="M40 76h120" stroke="var(--accent-text)" strokeWidth="3" markerEnd="url(#pj-big)" />}
      {step >= 2 && <text x="170" y="80" className="pj-tick">5′ → 3′ only</text>}
      <text x="40" y="340" className="pj-callout">{step >= 2 ? 'Lagging strand: Okazaki fragments, each built away from the fork' : 'Bottom template'}</text>
      {step >= 2 && <path d="M200 318h-120" stroke="var(--accent-text)" strokeWidth="3" markerEnd="url(#pj-big)" />}
      <text x={Math.min(xf + 6, 640)} y="130" className="pj-callout">{step >= 1 ? 'Replication fork' : ''}</text>
      <text x="676" y="156" textAnchor="middle" className="pj-tick">parental DNA</text>
      {step === 0 && <text x="60" y="190" className="pj-tick">daughter helices (each: 1 old + 1 new)</text>}
    </svg>
  )
}

function ForkLab() {
  const [step, setStep] = useState(2)
  const [t, setT] = useState(0.62)
  const [play, setPlay] = useState(false)
  const [sealed, setSealed] = useState(false)
  const raf = useRef(0)
  useEffect(() => {
    if (!play) return undefined
    let last = performance.now()
    const tick = now => { const dt = (now - last) / 1000; last = now; setT(v => { const n = v + dt * 0.07; if (n >= 1) { setPlay(false); return 1 } return n }); raf.current = requestAnimationFrame(tick) }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [play])
  const s = FSTEPS[step]
  return (
    <Card title="Copying one DNA molecule" sub="The fork opens to the right and moves right. Press play or drag the fork. Old strands are dark navy, new strands are bright."
      actions={<Seg label="Scene" value={step} onChange={v => { setStep(v); if (v < 3) setSealed(false) }} options={FSTEPS.map((f, i) => [i, f.t])} />}>
      <div className="pj-stagewrap">
        <div>
          <ForkSvg t={t} step={step} sealed={sealed} />
          <div className="pj-playbar">
            <button type="button" className="primary-button pj-play" onClick={() => { if (!play && t >= 1) setT(0.05); setPlay(v => !v) }}>{play ? 'Pause' : t >= 1 ? 'Replay' : 'Play'}</button>
            <input type="range" className="pj-scrub" min="0" max="1" step="0.002" value={t} onChange={e => { setPlay(false); setT(Number(e.target.value)) }} aria-label="Fork position" />
            {step === 3 && <button type="button" className="outline-button" onClick={() => setSealed(v => !v)}>{sealed ? 'Un-seal' : 'Replace primers + seal nicks'}</button>}
          </div>
          <div className="pj-legend pj-enzlegend" aria-label="Enzyme legend">
            <span><i style={{ background: 'var(--old)' }} />Old strand</span><span><i style={{ background: 'var(--new)' }} />New strand</span><span><i style={{ background: 'var(--primer)' }} />RNA primer</span>
            {s.enz.map(e => <span key={e} className="pj-enzin"><i style={{ background: ENZ[e][1] }} />{ENZ[e][0]}</span>)}
          </div>
        </div>
        <aside className="pj-side" aria-live="polite">
          <h3>{s.t}</h3>
          <blockquote className="pj-script">“{s.say}”</blockquote>
          <Note>{s.acc}</Note>
          {step === 0 && <table className="pj-table pj-semi"><tbody><tr><th className="bad">Wrong</th><td>one all-old and one all-new molecule</td></tr><tr><th className="ok">Right</th><td>each is half old, half new</td></tr></tbody></table>}
          {step === 3 && <Note kind="caption">“About 1 error in a billion nucleotides.” Approximate; frame as roughly. See the accuracy chain below.</Note>}
          <div className="pj-btnrow"><button type="button" className="outline-button" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button><button type="button" className="primary-button" disabled={step === 3} onClick={() => { setStep(step + 1) }}>Next scene →</button></div>
        </aside>
      </div>
    </Card>
  )
}

/* =====================================================================
   2. Origins: one in bacteria, many in humans
   ===================================================================== */
const ORI = [95, 190, 330, 420, 520, 600, 668]
function Origins() {
  const [mode, setMode] = useState('euk')
  const [t, setT] = useState(0.4)
  const [play, setPlay] = useState(false)
  useEffect(() => {
    if (!play) return undefined
    let id, last = performance.now()
    const tick = now => { const dt = (now - last) / 1000; last = now; setT(v => { const n = v + dt * 0.12; if (n >= 1) { setPlay(false); return 1 } return n }); id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [play])
  const euk = mode === 'euk'
  const total = euk ? 8 * 60 : 40
  const el = t * total
  const clock = euk ? `${(el / 60).toFixed(1)} h of about 8 h` : `${el.toFixed(0)} min of about 40 min`
  // merged bubbles
  const w = t * 110
  const segs = []
  ORI.forEach(x => { const a = Math.max(40, x - w), b = Math.min(720, x + w); const last = segs[segs.length - 1]; if (last && a <= last[1]) last[1] = Math.max(last[1], b); else segs.push([a, b]) })
  const arc = deg => { const a = (deg * Math.PI) / 180; return [380 + 92 * Math.sin(a), 150 - 92 * Math.cos(a)] }
  const sweep = t * 180
  const arcPath = (r, from, to) => { const [x0, y0] = [380 + r * Math.sin(from * Math.PI / 180), 150 - r * Math.cos(from * Math.PI / 180)], [x1, y1] = [380 + r * Math.sin(to * Math.PI / 180), 150 - r * Math.cos(to * Math.PI / 180)]; return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${x1.toFixed(1)} ${y1.toFixed(1)}` }
  return (
    <Card title="Opening the DNA: origins" sub="Replication begins at specific spots called origins of replication."
      actions={<Seg label="Cell type" value={mode} onChange={m => { setMode(m); setT(0.4); setPlay(false) }} options={[['pro', 'Prokaryote'], ['euk', 'Eukaryote']]} />}>
      <div className="pj-stagewrap">
        <div>
          {euk ? (
            <svg viewBox="0 0 760 270" className="pj-svg" role="img" aria-label="A long linear chromosome with many origins; bubbles grow and merge">
              <line x1="40" y1="150" x2="720" y2="150" className="pj-oldline" />
              {segs.map(([a, b], i) => b - a > 3 && <g key={i}><ellipse cx={(a + b) / 2} cy="150" rx={(b - a) / 2} ry={clamp((b - a) / 5, 5, 36)} className="pj-bubble" />{a > 42 && <path d={`M${a + 2} 138l-10 12 10 12`} className="pj-forkarrow" />}{b < 718 && <path d={`M${b - 2} 138l10 12-10 12`} className="pj-forkarrow" />}</g>)}
              {ORI.map((x, i) => <g key={x}><circle cx={x} cy="150" r="4" fill="var(--accent-text)" />{i === 0 && <text x={x} y="206" textAnchor="middle" className="pj-callout">origin</text>}</g>)}
              <text x="40" y="40" className="pj-callout">Eukaryote: a long line with many origins</text>
              <text x="40" y="60" className="pj-tick">Tens of thousands of origins in a human cell (7 shown, many more not shown)</text>
              <text x="720" y="250" textAnchor="end" className="pj-tick">Each bubble has two forks moving in opposite directions; bubbles merge into one continuous new copy.</text>
            </svg>
          ) : (
            <svg viewBox="0 0 760 300" className="pj-svg" role="img" aria-label="A circular chromosome with one origin and two forks">
              <circle cx="380" cy="150" r="92" className="pj-oldcircle" />
              <path d={arcPath(104, -sweep, 0)} className="pj-newarc" /><path d={arcPath(104, 0, sweep)} className="pj-newarc" />
              <circle cx={arc(0)[0]} cy={arc(0)[1]} r="6" fill="var(--accent-text)" /><text x="394" y="46" className="pj-callout">1 origin</text>
              {t > 0.03 && t < 0.99 && [-sweep, sweep].map(d => { const [x, y] = [380 + 104 * Math.sin(d * Math.PI / 180), 150 - 104 * Math.cos(d * Math.PI / 180)]; return <circle key={d} cx={x} cy={y} r="5" fill="var(--surface)" stroke="var(--accent-text)" strokeWidth="2.5" /> })}
              <text x="40" y="40" className="pj-callout">Prokaryote: a circle with 1 origin</text>
              <text x="380" y="154" textAnchor="middle" className="pj-tick">circular chromosome</text>
            </svg>
          )}
          <div className="pj-playbar">
            <button type="button" className="primary-button pj-play" onClick={() => { if (!play && t >= 1) setT(0); setPlay(v => !v) }}>{play ? 'Pause' : t >= 1 ? 'Replay' : 'Play'}</button>
            <input type="range" className="pj-scrub" min="0" max="1" step="0.002" value={t} onChange={e => { setPlay(false); setT(Number(e.target.value)) }} aria-label="Time elapsed" />
          </div>
          <p className="pj-clock">⏱ {clock}</p>
        </div>
        <aside className="pj-side">
          <h3>{euk ? 'Eukaryote' : 'Prokaryote'}</h3>
          <p>{euk ? 'Many origins spread across each chromosome let a human cell copy a much larger genome in a reasonable amount of time.' : 'A single origin on the circular chromosome. Two forks run in opposite directions until they meet.'}</p>
          <Note>{euk ? 'Each bubble has two forks moving in opposite directions. Bubbles merge into one continuous new copy. The origin is a short, A-T-rich sequence (easier to unzip: A-T has only 2 hydrogen bonds).' : 'Bacteria: about 40 minutes (fast growth) from a single origin, with about 4.6 million base pairs.'}</Note>
        </aside>
      </div>
    </Card>
  )
}

/* =====================================================================
   3. Real numbers + accuracy chain
   ===================================================================== */
const NUMS = [
  ['Chromosome', 'circular, about 4.6 million base pairs', 'linear, about 3.2 billion base pairs per set'],
  ['Origins', '1', 'tens of thousands (estimates vary)'],
  ['Speed of polymerase', 'about 1,000 nucleotides per second', 'about 50 nucleotides per second'],
  ['Time to copy', 'about 40 minutes (fast growth)', 'about 8 hours (S phase, matches the cell cycle pie)'],
  ['Okazaki fragment length', 'about 1,000 to 2,000 nucleotides', 'about 100 to 200 nucleotides'],
  ['RNA primer length', 'about 5 to 10 nucleotides', 'about 5 to 10 nucleotides'],
  ['Telomere repeat', '(circular, no ends)', 'TTAGGG repeated, total about 5,000 to 15,000 bases; roughly 50 to 100 bases lost per division'],
]
function Numbers() {
  const [col, setCol] = useState(null)
  return (
    <Card title="Real numbers" sub="Hover a column header to focus it.">
      <div className="pj-tablewrap">
        <table className="pj-table pj-nums">
          <thead><tr><th>Item</th><th className={col === 1 ? 'on' : ''}><button type="button" onMouseEnter={() => setCol(1)} onMouseLeave={() => setCol(null)} onFocus={() => setCol(1)} onBlur={() => setCol(null)}>Bacteria (E. coli)</button></th><th className={col === 2 ? 'on' : ''}><button type="button" onMouseEnter={() => setCol(2)} onMouseLeave={() => setCol(null)} onFocus={() => setCol(2)} onBlur={() => setCol(null)}>Humans</button></th></tr></thead>
          <tbody>{NUMS.map(r => <tr key={r[0]}><th scope="row">{r[0]}</th><td className={col === 1 ? 'on' : col === 2 ? 'dim' : ''}>{r[1]}</td><td className={col === 2 ? 'on' : col === 1 ? 'dim' : ''}>{r[2]}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="pj-raceline">
        <div><span>Bacterium</span><div className="pj-racebar"><i style={{ width: '8.3%' }} /></div><b>40 min</b></div>
        <div><span>Human cell</span><div className="pj-racebar"><i style={{ width: '100%' }} /></div><b>8 h</b></div>
      </div>
    </Card>
  )
}

const CHAIN = [
  { n: 'Polymerase alone', odds: 1e5, text: 'inserts a wrong base about 1 in 100,000' },
  { n: '+ Proofreading', odds: 1e7, text: 'improves this to about 1 in 10 million' },
  { n: '+ Other repair', odds: 1e9, text: 'brings the final error rate to roughly 1 in a billion' },
]
function Accuracy() {
  const [lvl, setLvl] = useState(2)
  const G = 3.2e9
  return (
    <Card title="Finishing and checking: how accurate?" sub="Add each layer of quality control and watch the error odds shrink."
      actions={<Seg label="Layers" value={lvl} onChange={setLvl} options={CHAIN.map((c, i) => [i, c.n])} />}>
      <div className="pj-chain">
        {CHAIN.map((c, i) => (
          <div key={c.n} className={`pj-chainrow ${i <= lvl ? 'on' : ''}`}>
            <span>{c.n}</span>
            <div className="pj-chainbar"><i style={{ width: i <= lvl ? `${100 - ((Math.log10(c.odds) - 4) / 6) * 84}%` : 0 }} /></div>
            <b>1 in {fmt(c.odds)}</b>
          </div>
        ))}
      </div>
      <p className="pj-bigcap" aria-live="polite">{CHAIN[lvl].n.replace('+ ', '')}: {CHAIN[lvl].text}.</p>
      <p className="muted">Copying a 3.2 billion-base genome at these odds would leave roughly <b>{lvl === 2 ? 'about 3' : fmt(Math.round(G / CHAIN[lvl].odds))}</b> mistakes ({lvl === 2 ? '3.2 billion ÷ 1 billion' : `3.2 billion ÷ ${fmt(CHAIN[lvl].odds)}`}).</p>
      <Note>Approximate, orders of magnitude; frame as “roughly.” Bar lengths shrink on a log scale.</Note>
    </Card>
  )
}

/* =====================================================================
   4. Telomeres
   ===================================================================== */
function Telomeres() {
  const [div, setDiv] = useState(20)
  const [loss, setLoss] = useState(75)
  const [start, setStart] = useState(10000)
  const [tase, setTase] = useState(false)
  const len = tase ? start : Math.max(0, start - div * loss)
  const frac = len / start
  const left = Math.max(0, Math.round(start / loss))
  const rep = Math.max(1, Math.round(frac * 14))
  return (
    <Card title="The ends of chromosomes" sub="The very end of a linear chromosome can’t be fully copied each time."
      actions={<Seg label="Telomerase" value={tase} onChange={setTase} options={[[false, 'No telomerase'], [true, 'Telomerase on']]} />}>
      <div className="pj-split pj-split-even">
        <div>
          <svg viewBox="0 0 520 230" className="pj-svg" role="img" aria-label="Linear chromosome end: the lagging-strand copy ends short, leaving a gap">
            <text x="30" y="26" className="pj-callout">Linear chromosome end</text>
            <line x1="30" y1="76" x2="470" y2="76" className="pj-oldline" /><text x="22" y="72" textAnchor="end" className="pj-ends5">5′</text><text x="478" y="72" className="pj-ends5">3′</text>
            <line x1="30" y1="130" x2={tase ? 462 : 430} y2="130" className="pj-newline" /><text x="22" y="134" textAnchor="end" className="pj-ends5">3′</text><text x={(tase ? 462 : 430) + 8} y="134" className="pj-ends5">5′</text>
            <rect x={tase ? 440 : 410} y="66" width={tase ? 56 : 62} height="20" rx="6" className="pj-telo" opacity=".9" />
            <rect x="24" y="66" width="30" height="20" rx="6" className="pj-telo" opacity=".9" />
            <text x={tase ? 468 : 441} y="62" textAnchor="middle" className="pj-tick">Telomere</text>
            {!tase && <g><rect x="431" y="120" width="40" height="20" rx="4" fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeDasharray="4 3" /><text x="450" y="166" textAnchor="middle" className="pj-callout">End can’t be fully copied</text><path d="M450 150v-9" stroke="var(--accent-text)" strokeWidth="2" /></g>}
            {tase && <g><circle cx="496" cy="76" r="14" fill="#a064d6" /><text x="496" y="80" textAnchor="middle" className="pj-enz-letter sm">Tase</text><text x="450" y="166" textAnchor="middle" className="pj-callout">Telomerase extends the cap again</text></g>}
            <text x="30" y="204" className="pj-tick">{tase ? 'Genes in the middle stay intact.' : 'Only the lagging-strand copy loses its end (its 5′ end). Polymerase has no 3′ end upstream to extend from, so the gap stays.'}</text>
          </svg>
          <p className="pj-repeat" aria-label="Telomere repeats">{Array.from({ length: rep }, (_, i) => <span key={i}>TTAGGG</span>)}</p>
        </div>
        <div>
          <label className="pj-sliderlabel" htmlFor="pj-div">Cell divisions: <b>{div}</b></label>
          <input id="pj-div" className="pj-range" type="range" min="0" max="100" value={div} onChange={e => setDiv(Number(e.target.value))} />
          <label className="pj-sliderlabel" htmlFor="pj-loss">Bases lost per division: <b>{loss}</b> (roughly 50 to 100)</label>
          <input id="pj-loss" className="pj-range" type="range" min="50" max="100" value={loss} onChange={e => setLoss(Number(e.target.value))} />
          <div className="pj-btnrow"><span className="muted">Starting telomere:</span><Seg label="Starting length" value={start} onChange={setStart} options={[[5000, '5,000'], [10000, '10,000'], [15000, '15,000']]} /></div>
          <div className="pj-telobar" role="img" aria-label={`${fmt(len)} bases left`}><i style={{ width: `${frac * 100}%` }} /></div>
          <p className="pj-bigcap" aria-live="polite">{fmt(len)} bases left</p>
          <p className="muted">{tase ? 'With telomerase the cap is extended again, so important genes are not lost.' : `Without telomerase, about ${left} divisions would use up the whole telomere.`}</p>
          <Note>Telomeres are repeats, not genes. Human telomeres are roughly 5,000 to 15,000 bases, losing about 50 to 100 bases per division without telomerase. Human telomere repeat: TTAGGG.</Note>
        </div>
      </div>
    </Card>
  )
}

export default function Replication({ go }) {
  return (
    <div className="pj-stack">
      <ForkLab />
      <Origins />
      <Numbers />
      <Accuracy />
      <Telomeres />
      <div className="pj-next"><span>Replication complete: two copies, each a pair of sister chromatids, the X shape seen at the start of mitosis.</span><button type="button" className="primary-button" onClick={() => go('mitosis')}>Back to mitosis: dividing the copies →</button></div>
    </div>
  )
}
