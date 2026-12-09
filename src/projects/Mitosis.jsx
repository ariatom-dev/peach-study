import { useMemo, useState } from 'react'
import { CX, CY, CH, T, Chromatid, Centrosome, Callout, cellOutline, sample, useTween, usePlayer, PlayBar, Seg, Note, Card, clamp } from './sim.jsx'

/* =====================================================================
   1. Cell cycle pie + DNA graph (exact values from the reference sheet)
   ===================================================================== */
const PHASES = [
  { id: 'G1', name: 'G1', hours: 11, pct: '45.8', angle: 165, start: 0, color: '#6fb3e8', meaning: 'Cell grows and does its normal job' },
  { id: 'S', name: 'S', hours: 8, pct: '33.3', angle: 120, start: 165, color: '#4fb37a', meaning: 'DNA is copied' },
  { id: 'G2', name: 'G2', hours: 4, pct: '16.7', angle: 60, start: 285, color: '#e8c34a', meaning: 'More proteins made, copies checked' },
  { id: 'M', name: 'M (mitosis + cytokinesis)', hours: 1, pct: '4.2', angle: 15, start: 345, color: '#e0475b', meaning: 'Cell divides' },
]
const pt = (cx, cy, r, deg) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.sin(a), cy - r * Math.cos(a)] }
const wedge = (cx, cy, r, a0, a1) => {
  const [x0, y0] = pt(cx, cy, r, a0), [x1, y1] = pt(cx, cy, r, a1)
  return `M${cx} ${cy}L${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`
}
const dnaAt = h => (h <= 11 ? 2 : h <= 19 ? 2 + (2 * (h - 11)) / 8 : h <= 23 ? 4 : 4 - 2 * (h - 23))
const phaseAt = h => (h < 11 ? PHASES[0] : h < 19 ? PHASES[1] : h < 23 ? PHASES[2] : PHASES[3])
const chromatidsAt = h => (h < 11 ? '4 (one per chromosome)' : h < 19 ? `${(4 + 4 * ((h - 11) / 8)).toFixed(0)} (copying)` : '8 (two per chromosome)')

function CellCycle() {
  const [hour, setHour] = useState(9)
  const [hot, setHot] = useState(null)
  const ph = phaseAt(hour)
  const dna = dnaAt(hour)
  const [hx, hy] = pt(150, 160, 118, hour * 15)
  const [ex, ey] = pt(150, 160, 104, hour * 15)
  const mid = 345 + 7.5
  const [mx, my] = [Math.sin((mid * Math.PI) / 180) * 12, -Math.cos((mid * Math.PI) / 180) * 12]

  // graph geometry
  const gx = h => 46 + h * (300 / 24), gy = c => 138 - (c - 2) * 46
  const path = [[0, 2], [11, 2], [19, 4], [23, 4], [24, 2]].map(([h, c], i) => `${i ? 'L' : 'M'}${gx(h)} ${gy(c)}`).join('')
  const onGraph = e => {
    const r = e.currentTarget.getBoundingClientRect()
    const h = ((e.clientX - r.left) / r.width * 360 - 46) / (300 / 24)
    setHour(clamp(h, 0, 24))
  }

  return (
    <Card title="Before the cell divides" sub="Hover a wedge, drag the clock hand, or scrub the graph. Every number is from the reference sheet.">
      <div className="pj-split">
        <div>
          <svg viewBox="0 0 360 330" className="pj-svg" role="img" aria-label="Cell cycle pie chart: G1 11 hours, S 8 hours, G2 4 hours, M 1 hour">
            <defs><clipPath id="pj-mag"><circle cx="300" cy="62" r="42" /></clipPath></defs>
            {PHASES.map(p => {
              const isM = p.id === 'M'
              const lit = hot === p.id || (hot === null && ph.id === p.id)
              return (
                <g key={p.id} transform={isM ? `translate(${mx} ${my})` : undefined} className="pj-wedge" opacity={hot && hot !== p.id ? 0.55 : 1}
                  onMouseEnter={() => setHot(p.id)} onMouseLeave={() => setHot(null)} onClick={() => setHour(p.start / 15 + 0.01)}>
                  <path d={wedge(150, 160, lit ? 112 : 108, p.start, p.start + p.angle)} fill={p.color} stroke="var(--surface)" strokeWidth="2" />
                  {!isM && (() => { const [lx, ly] = pt(150, 160, 66, p.start + p.angle / 2); return <text x={lx} y={ly} className="pj-wedge-label" textAnchor="middle">{p.id}<tspan x={lx} dy="16" className="pj-wedge-sub">{p.hours} h</tspan></text> })()}
                </g>
              )
            })}
            {/* interphase bracket */}
            <path d={`M${pt(150, 160, 130, 0).join(' ')}A130 130 0 1 1 ${pt(150, 160, 130, 345).join(' ')}`} fill="none" stroke="var(--accent-text)" strokeWidth="2" strokeLinecap="round" strokeDasharray="1 0" />
            <text x="30" y="300" className="pj-callout" fill="var(--accent-text)">Interphase = about 96% of the cycle</text>
            {/* magnifier on the M wedge */}
            <line x1={pt(150, 160, 118, mid)[0] + mx} y1={pt(150, 160, 118, mid)[1] + my} x2="270" y2="86" stroke="#e0475b" strokeWidth="1.5" strokeDasharray="3 3" />
            <circle cx="300" cy="62" r="42" fill="var(--surface)" stroke="#e0475b" strokeWidth="2" />
            <g clipPath="url(#pj-mag)"><path d={wedge(300, 102, 70, -17, 17)} fill="#e0475b" /></g>
            <text x="300" y="58" textAnchor="middle" className="pj-mag-text">M</text>
            <text x="300" y="73" textAnchor="middle" className="pj-mag-sub">1 h · 4.2%</text>
            {/* clock hand */}
            <line x1="150" y1="160" x2={hx} y2={hy} stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx={ex} cy={ey} r="6" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.5" />
            <circle cx="150" cy="160" r="4" fill="var(--ink)" />
            <text x="150" y="12" textAnchor="middle" className="pj-tick">12 o’clock = start</text>
          </svg>
          <input className="pj-range" type="range" min="0" max="24" step="0.05" value={hour} onChange={e => setHour(Number(e.target.value))} aria-label="Hour of the cell cycle" aria-valuetext={`${hour.toFixed(1)} hours, ${ph.name}`} />
        </div>

        <div>
          <svg viewBox="0 0 360 200" className="pj-svg pj-graph" onPointerMove={e => e.buttons === 1 && onGraph(e)} onPointerDown={onGraph} role="img" aria-label="DNA amount over a 24 hour cell cycle">
            {PHASES.map(p => <rect key={p.id} x={gx(p.id === 'G1' ? 0 : p.id === 'S' ? 11 : p.id === 'G2' ? 19 : 23)} y="18" width={(p.hours * 300) / 24} height="120" fill={p.color} opacity=".16" />)}
            <line x1="46" y1="138" x2="346" y2="138" className="pj-axis" /><line x1="46" y1="18" x2="46" y2="138" className="pj-axis" />
            <text x="40" y={gy(2) + 4} textAnchor="end" className="pj-tick">2C</text><text x="40" y={gy(4) + 4} textAnchor="end" className="pj-tick">4C</text>
            {[0, 6, 12, 18, 24].map(h => <g key={h}><line x1={gx(h)} y1="138" x2={gx(h)} y2="143" className="pj-axis" /><text x={gx(h)} y="157" textAnchor="middle" className="pj-tick">{h}</text></g>)}
            <text x="196" y="176" textAnchor="middle" className="pj-tick">hours</text>
            <path d={path} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
            <line x1={gx(hour)} y1="18" x2={gx(hour)} y2="138" stroke="var(--accent-text)" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx={gx(hour)} cy={gy(dna)} r="5.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
            <text x={gx(5.5)} y="34" textAnchor="middle" className="pj-tick">G1</text><text x={gx(15)} y="34" textAnchor="middle" className="pj-tick">S</text><text x={gx(21)} y="34" textAnchor="middle" className="pj-tick">G2</text>
          </svg>
          <dl className="pj-readout" aria-live="polite">
            <div><dt>Hour</dt><dd>{hour.toFixed(1)} h</dd></div>
            <div><dt>Phase</dt><dd><i style={{ background: ph.color }} />{ph.name}</dd></div>
            <div><dt>DNA amount</dt><dd>{dna.toFixed(1)}C</dd></div>
            <div><dt>Chromosomes</dt><dd>4 (stays at 4)</dd></div>
            <div><dt>Chromatids</dt><dd>{chromatidsAt(hour)}</dd></div>
          </dl>
          <p className="pj-meaning"><b>{(hot ? PHASES.find(p => p.id === hot) : ph).name}:</b> {(hot ? PHASES.find(p => p.id === hot) : ph).meaning}.</p>
        </div>
      </div>

      <div className="pj-chipgrid" role="group" aria-label="Phases">
        {PHASES.map(p => (
          <button key={p.id} type="button" className={`pj-chip ${ph.id === p.id ? 'on' : ''}`} onClick={() => setHour(p.start / 15 + 0.01)} onMouseEnter={() => setHot(p.id)} onMouseLeave={() => setHot(null)}>
            <i style={{ background: p.color }} /><strong>{p.name}</strong><span>{p.hours} h · {p.pct}% · {p.angle}°</span>
          </button>
        ))}
      </div>
      <Note kind="caption">Example: a fast-dividing human cell in culture. Real cycle times vary widely by cell type. Total = 24 hours, so every hour = 15°. Graph: flat at 2C from 0 to 11 h, rising to 4C from 11 to 19 h, flat at 4C until 23 h, then back to 2C by 24 h.</Note>
    </Card>
  )
}

/* =====================================================================
   2. Stage explorer: animal or plant cell, 4 chromosomes (2n = 4)
   ===================================================================== */
const STAGES = [
  { id: 'interphase', label: 'Interphase', frames: [0, 1, 2] },
  { id: 'prophase', label: 'Prophase', frames: [3] },
  { id: 'prometaphase', label: 'Prometaphase', frames: [4] },
  { id: 'metaphase', label: 'Metaphase', frames: [5] },
  { id: 'anaphase', label: 'Anaphase', frames: [6] },
  { id: 'telophase', label: 'Telophase', frames: [7] },
  { id: 'cytokinesis', label: 'Cytokinesis', frames: [8] },
]
const stageOfFrame = f => STAGES.findIndex(s => s.frames.includes(f))

const FRAME_INFO = [
  { name: 'Interphase · G1', script: 'First it grows and does its normal job,', acc: 'Maps to G1. Over the whole cycle the cell roughly doubles in size, so it should look clearly bigger by G2.', counts: ['4', '1', '4', '2C'] },
  { name: 'Interphase · S', script: 'then it copies all of its DNA, so each chromosome ends up as two identical sister chromatids joined in the middle.', acc: 'Chromosome count stays at 4. Each rod becomes an X: still 1 chromosome, now 2 chromatids. The centrosome also duplicates here.', counts: ['4', '1 → 2', '4 → 8', '2C → 4C'] },
  { name: 'Interphase · G2', script: 'After that, it makes a few more proteins and checks the copies for errors, and only then does mitosis begin.', acc: 'Maps to G2. The cell now has 8 chromatids in 4 X-shaped chromosomes (4C).', counts: ['4', '2', '8', '4C'] },
  { name: 'Prophase', script: 'In prophase, the chromosomes condense and the spindle starts to form,', acc: 'Four X shapes (long red, long blue, short red, short blue), NOT paired together. The nuclear envelope is still intact in prophase.', counts: ['4', '2', '8', '4C'] },
  { name: 'Prometaphase', script: 'and in prometaphase the nuclear envelope breaks down so the spindle fibers can attach to each chromosome.', acc: 'Each X gets one fiber from each pole: one sister chromatid faces one pole, its sister faces the other. This is what makes the split in anaphase pull them apart.', counts: ['4', '2', '8', '4C'] },
  { name: 'Metaphase', script: 'By metaphase, those fibers have lined every chromosome up along the middle of the cell.', acc: 'The plate is an imaginary middle plane, not a structure. The row is single file (not pairs). Long arms can trail to either side; centromeres sit on the line.', counts: ['4', '2', '8', '4C'] },
  { name: 'Anaphase', script: 'Then in anaphase, the sister chromatids finally split, and the spindle fibers shorten and pull each one toward opposite ends of the cell.', acc: 'The 8 separated chromatids now count as 8 chromosomes, 4 going to each pole. Each pole receives one of each type. The two poles move apart as the cell elongates.', counts: ['8 (4 per pole)', '1', '8', '4C total, 2C per pole'] },
  { name: 'Telophase', script: 'Once they get there, telophase starts, where the chromosomes loosen up, the spindle breaks down, and a new nuclear envelope forms around each set.', acc: 'Each new nucleus holds 4 chromosomes (2C of DNA). The frame ends with two nuclei in one cell, both with identical DNA.', counts: ['4 per nucleus', '1', '8', '4C total, 2C per nucleus'] },
  { name: 'Cytokinesis', script: 'Either way, you end up with two genetically identical daughter cells.', acc: 'Daughter cells are genetically identical to each other and to the parent, and are in G1 of the next cycle.', counts: ['4', '1', '4', '2C'] },
]

const POS = {
  G: { LR: [246, 132, 25], LB: [278, 134, -22], SR: [248, 168, 80], SB: [280, 166, -70] },
  PRO: { LR: [236, 120, 35], LB: [286, 124, -30], SR: [238, 178, 100], SB: [286, 176, -95] },
  PRM: { LR: [252, 104, 60], SB: [272, 138, -70], LB: [248, 172, 50], SR: [274, 204, 100] },
  META: { LR: 84, SB: 128, LB: 172, SR: 216 },
  TELO: { LR: [148, 124, 20], SB: [178, 138, -45], LB: [146, 162, -12], SR: [178, 174, 70] },
}

function mitosisFrames(plant) {
  const sz = plant ? [[124, 98], [124, 98], [140, 106], [140, 106], [140, 106], [140, 106], [140, 106], [140, 106], [140, 106]] : [[104, 88], [108, 90], [120, 102], [120, 102], [120, 102], [120, 102], [136, 98], [164, 92], [164, 90]]
  const pole = i => sz[i][0] - 24
  const cents = [
    [[196, 94, 1], [196, 94, 0]], [[196, 94, 1], [206, 100, 1]], [[194, 92, 1], [208, 102, 1]], [[190, 102, 1], [330, 198, 1]],
    [[CX - pole(4), 150, 1], [CX + pole(4), 150, 1]], [[CX - pole(5), 150, 1], [CX + pole(5), 150, 1]], [[CX - pole(6), 150, 1], [CX + pole(6), 150, 1]],
    [[CX - pole(7), 150, 1], [CX + pole(7), 150, 1]], [[CX - pole(8), 150, 1], [CX + pole(8), 150, 1]],
  ]
  const fib = [[0, 0], [0, 0], [0, 0], [0.35, 0.35], [1, 1], [1, 1], [1, 1], [0, 0], [0, 0]]
  const kin = [0, 0, 0, 0.2, 1, 1, 1, 0, 0]
  const nuc = [[1, 0], [1, 0], [1, 0], [1, 0], [0.45, 1], [0, 1], [0, 1], [0, 1], [0, 1]]
  const nuc2 = [0, 0, 0, 0, 0, 0, 0, 1, 1]
  const nl = [1, 1, 1, 0.3, 0, 0, 0, 0, 0]
  const nl2 = [0, 0, 0, 0, 0, 0, 0, 1, 1]
  const furrow = plant ? [0, 0, 0, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0.14, 0.5, 1]
  const plate = plant ? [0, 0, 0, 0, 0, 0, 0, 0.3, 1] : [0, 0, 0, 0, 0, 0, 0, 0, 0]
  const frames = []
  for (let i = 0; i < 9; i++) {
    const chr = {}
    CH.forEach(id => {
      let a, b
      if (i <= 2) { const [x, y, r] = POS.G[id]; const th = [0.35, 0.45, 0.5][i]; a = i === 0 ? T(x, y, r, 0, th) : T(x, y, r + 9, 0, th); b = i === 0 ? T(x, y, r, 0, th, 0) : T(x, y, r - 9, 0, th) }
      else if (i === 3 || i === 4) { const [x, y, r] = POS[i === 3 ? 'PRO' : 'PRM'][id]; a = T(x, y, r + 9); b = T(x, y, r - 9) }
      else if (i === 5) { const y = POS.META[id]; a = T(CX, y, 99); b = T(CX, y, 81) }
      else if (i === 6) { const y = POS.META[id]; a = T(205, y, 0, 38); b = T(315, y, 0, -38) }
      else { const [x, y, r] = POS.TELO[id]; a = T(x, y, r, 0, 0.45); b = T(x + 200, y, -r, 0, 0.45) }
      chr[id] = { a, b }
    })
    frames.push({
      cell: { rx: sz[i][0], ry: sz[i][1], f: furrow[i], plate: plate[i] },
      nuc: { op: nuc[i][0], dash: nuc[i][1] }, nuc2: nuc2[i], nl: nl[i], nl2: nl2[i],
      cent: cents[i].map(([x, y, op]) => ({ x, y, op })),
      fib: { reach: fib[i][0], op: Math.max(fib[i][0] ? 0.9 : 0, fib[i][1] ? 0.9 : 0) , reachB: fib[i][1] },
      kin: kin[i], plateLine: i === 5 ? 1 : 0, chr,
    })
  }
  return frames
}

const CALLOUTS = {
  0: plant => [[CX + 26, 106, 'Nucleus'], [CX + 8, 207, 'Nucleolus ↑'], plant ? [CX - 118, 62, 'Vacuole'] : [CX - 112, 96, 'Centrosome']],
  1: () => [[CX + 70, 112, 'Still 1 chromosome, now 2 chromatids'], [CX - 112, 100, 'Centrosome copies']],
  2: () => [[CX + 70, 112, '8 chromatids in 4 X-shaped chromosomes']],
  3: () => [[CX - 128, 62, 'Spindle forms'], [CX + 74, 108, 'Chromosomes condense']],
  4: () => [[CX + 70, 72, 'Nuclear envelope breaks down'], [CX - 30, 258, 'Fibers attach at kinetochores']],
  5: () => [[CX + 12, 36, 'Metaphase plate'], [CX + 96, 52, 'Single file']],
  6: () => [[CX, 36, 'Sister chromatids split'], [CX, 262, '8 chromosomes · 4 to each pole']],
  7: () => [[CX, 48, '2 nuclei = identical DNA']],
  8: plant => [[CX, 258, plant ? 'Cell plate grows from the center out' : 'Contractile ring (actin + myosin)']],
}

function MitosisCell({ s, plant, stage }) {
  const { cell, nuc, chr, cent } = s
  const poleA = cent[0], poleB = cent[1]
  const fibers = []
  CH.forEach(id => {
    const a = chr[id].a, b = chr[id].b
    const sep = clamp((b.x - a.x) / 12)
    const k = 5 * (1 - sep)
    fibers.push([poleA, a.x - k, a.y, s.fib.reach], [poleB, b.x + k, b.y, s.fib.reachB || s.fib.reach])
  })
  const hh = cell.ry * (1 - cell.f)
  return (
    <svg viewBox="0 0 520 300" className="pj-svg pj-sim" role="img" aria-label={`Animated ${plant ? 'plant' : 'animal'} cell, ${FRAME_INFO[stage].name}`}>
      {/* cell */}
      {plant
        ? <><rect x={CX - cell.rx} y={CY - cell.ry} width={cell.rx * 2} height={cell.ry * 2} rx="16" className="pj-cell pj-wall" /><rect x={CX - cell.rx + 5} y={CY - cell.ry + 5} width={cell.rx * 2 - 10} height={cell.ry * 2 - 10} rx="12" fill="none" className="pj-wall-in" />
          <ellipse cx={CX - cell.rx + 34} cy={CY - cell.ry + 22} rx="30" ry="13" className="pj-vac" /><ellipse cx={CX + cell.rx - 34} cy={CY + cell.ry - 22} rx="30" ry="13" className="pj-vac" /></>
        : <path d={cellOutline(CX, cell.rx, cell.ry, cell.f)} className="pj-cell" />}
      {/* nucleus */}
      <circle cx={CX} cy={CY} r="66" className="pj-nuc" opacity={nuc.op} strokeDasharray={nuc.dash > 0.5 ? '7 6' : undefined} />
      <circle cx={CX + 22} cy={CY - 16} r="10" className="pj-nucleolus" opacity={s.nl} />
      <circle cx={CX - 100} cy={CY} r="56" className="pj-nuc" opacity={s.nuc2} /><circle cx={CX + 100} cy={CY} r="56" className="pj-nuc" opacity={s.nuc2} />
      <circle cx={CX - 88} cy={CY - 14} r="7" className="pj-nucleolus" opacity={s.nl2} /><circle cx={CX + 112} cy={CY - 14} r="7" className="pj-nucleolus" opacity={s.nl2} />
      {/* plate line */}
      <line x1={CX} y1={CY - cell.ry + 6} x2={CX} y2={CY + cell.ry - 6} className="pj-plateline" opacity={s.plateLine} />
      {/* spindle */}
      <g opacity={s.fib.op}>{fibers.map(([p, x, y, r], i) => <line key={i} x1={p.x} y1={p.y} x2={p.x + (x - p.x) * r} y2={p.y + (y - p.y) * r} className="pj-fiber" />)}</g>
      {/* chromosomes */}
      {CH.map(id => <g key={id}><Chromatid id={id} s={chr[id].a} /><Chromatid id={id} s={chr[id].b} /></g>)}
      <g opacity={s.kin}>{CH.map(id => { const a = chr[id].a, b = chr[id].b, k = 5 * (1 - clamp((b.x - a.x) / 12)); return <g key={id}><circle cx={a.x - k} cy={a.y} r="3.4" className="pj-kin" /><circle cx={b.x + k} cy={b.y} r="3.4" className="pj-kin" /></g> })}</g>
      {/* centrosomes (animal only) */}
      {!plant && <><Centrosome x={poleA.x} y={poleA.y} op={poleA.op} vertical={stage >= 4} /><Centrosome x={poleB.x} y={poleB.y} op={poleB.op} vertical={stage >= 4} /></>}
      {/* cytokinesis structures */}
      {!plant && cell.f > 0.1 && <g><rect x={CX - 4} y={CY - hh - 4} width="8" height="8" rx="4" className="pj-ring" /><rect x={CX - 4} y={CY + hh - 4} width="8" height="8" rx="4" className="pj-ring" /></g>}
      {plant && cell.plate > 0.02 && <g>
        <line x1={CX} y1={CY - cell.plate * (cell.ry - 3)} x2={CX} y2={CY + cell.plate * (cell.ry - 3)} className="pj-plate" />
        {cell.plate < 0.9 && [-40, -22, -6, 10, 26, 42].map(d => <circle key={d} cx={CX + (d % 3) * 3} cy={CY + d} r="3.5" className="pj-vesicle" />)}
      </g>}
      {/* callouts */}
      <g key={stage} className="pj-callouts">
        {CALLOUTS[stage](plant).map(([x, y, t], i) => <Callout key={i} x={x} y={y}>{t}</Callout>)}
      </g>
    </svg>
  )
}

function StageExplorer() {
  const [plant, setPlant] = useState(false)
  const [target, setTarget] = useState(0)
  const frames = useMemo(() => mitosisFrames(plant), [plant])
  const p = useTween(target)
  const s = useMemo(() => sample(frames, p), [frames, p])
  const idx = Math.round(target)
  const stageIdx = stageOfFrame(Math.round(p))
  const [playing, toggle, stop] = usePlayer(9, target, setTarget)
  const info = FRAME_INFO[Math.round(p)]
  const [sc, kinds, tot, dna] = info.counts

  return (
    <Card title="Watch one cell divide" sub="A cell with 4 chromosomes (2n = 4): a long pair and a short pair. Red from Mom, blue from Dad."
      actions={<Seg label="Cell type" value={plant} onChange={v => { setPlant(v); if (idx === 8) setTarget(8) }} options={[[false, 'Animal'], [true, 'Plant']]} />}>
      <div className="pj-stagewrap">
        <div>
          <MitosisCell s={s} plant={plant} stage={Math.round(p)} />
          <div className="pj-tracker" role="tablist" aria-label="Mitosis stage tracker">
            {STAGES.map((st, i) => (
              <button key={st.id} role="tab" type="button" aria-selected={stageIdx === i} className={stageIdx === i ? 'on' : ''} onClick={() => { stop(); setTarget(st.frames[0]) }}>{st.label}</button>
            ))}
          </div>
          {stageIdx === 0 && (
            <div className="pj-subtracker" aria-label="Interphase parts">
              {['G1', 'S', 'G2'].map((n, i) => <button key={n} type="button" className={Math.round(p) === i ? 'on' : ''} onClick={() => { stop(); setTarget(i) }}>{n}</button>)}
            </div>
          )}
          <PlayBar target={target} setTarget={setTarget} count={9} playing={playing} onToggle={toggle} onUser={stop} labels={FRAME_INFO.map(f => f.name)} />
          <p className="pj-caption">Tracker segments are equal-size for readability, NOT proportional to real time.</p>
        </div>

        <aside className="pj-side" aria-live="polite">
          <h3>{info.name}</h3>
          <dl className="pj-counts">
            <div><dt>Chromosomes</dt><dd>{sc}</dd></div>
            <div><dt>Chromatids / chromosome</dt><dd>{kinds}</dd></div>
            <div><dt>Total chromatids</dt><dd>{tot}</dd></div>
            <div><dt>DNA amount</dt><dd>{dna}</dd></div>
          </dl>
          <blockquote className="pj-script">“{info.script}”</blockquote>
          <Note>{info.acc}</Note>
          {Math.round(p) === 8 && (
            <Note kind="caption">{plant
              ? 'Plant: no ring and no pinching. Vesicles gather at the middle and fuse into a cell plate that grows outward to the walls and becomes the new cell wall. No centrioles in the plant cell.'
              : 'Animal: a contractile ring of actin and myosin tightens at the middle, in the same place as the old metaphase plate, forming a cleavage furrow that deepens until the cell pinches in two.'}</Note>
          )}
          <div className="pj-legend"><span><i style={{ background: 'var(--mom)' }} />From Mom</span><span><i style={{ background: 'var(--dad)' }} />From Dad</span></div>
        </aside>
      </div>
    </Card>
  )
}

/* =====================================================================
   3. Cytokinesis overlap strip
   ===================================================================== */
function Timeline() {
  const [hot, setHot] = useState(null)
  return (
    <Card title="When does the cytoplasm divide?" sub="One bar per stage, equal widths, in tracker order.">
      <svg viewBox="0 0 580 156" className="pj-svg" role="img" aria-label="Timeline: cytokinesis starts under anaphase and finishes just after telophase">
        {STAGES.map((st, i) => {
          const on = hot === st.id || (hot === 'cyto' && ['anaphase', 'telophase'].includes(st.id))
          return (
            <g key={st.id} onMouseEnter={() => setHot(st.id)} onMouseLeave={() => setHot(null)}>
              <rect x={10 + i * 80} y="24" width="76" height="34" rx="6" className={`pj-bar ${on ? 'on' : ''}`} />
              <text x={48 + i * 80} y="45" textAnchor="middle" className="pj-bar-label">{st.label.length > 10 ? st.label.slice(0, 9) + '.' : st.label}</text>
            </g>
          )
        })}
        <g onMouseEnter={() => setHot('cyto')} onMouseLeave={() => setHot(null)}>
          <rect x="338" y="74" width="170" height="32" rx="6" fill="#e0475b" opacity={hot === 'cyto' ? 1 : 0.8} />
          <text x="423" y="94" textAnchor="middle" fill="#fff" className="pj-bar-label">Cytokinesis</text>
        </g>
        <line x1="338" y1="60" x2="338" y2="74" className="pj-axis" strokeDasharray="3 2" /><line x1="490" y1="60" x2="490" y2="74" className="pj-axis" strokeDasharray="3 2" />
        <text x="338" y="124" className="pj-tick">starts during anaphase</text>
        <text x="490" y="142" textAnchor="end" className="pj-tick">finishes just after telophase</text>
      </svg>
      <Note>Overlap only. Do not suggest cytokinesis begins earlier than anaphase.</Note>
    </Card>
  )
}

export default function Mitosis({ go }) {
  return (
    <div className="pj-stack">
      <CellCycle />
      <StageExplorer />
      <Timeline />
      <div className="pj-next"><span>Next video</span><button type="button" className="primary-button" onClick={() => go('meiosis')}>Meiosis: how cells make gametes →</button></div>
    </div>
  )
}
