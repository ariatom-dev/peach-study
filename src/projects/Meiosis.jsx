import { useMemo, useState } from 'react'
import { CX, CY, CH, T, Chromatid, Centrosome, Callout, cellOutline, sample, useTween, usePlayer, PlayBar, Seg, Note, Card, fmt } from './sim.jsx'

const AX = 155, BX = 365

/* ---------- keyframes ----------
   0 G1 · 1 After S · 2 Prophase I · 3 Metaphase I · 4 Anaphase I · 5 Telophase I · 6 Metaphase II · 7 Anaphase II · 8 Four cells */
function meiosisFrames({ arr, xL, xS }) {
  const shortA = arr === 'A' ? 'SR' : 'SB'
  const inA = id => id === 'LR' || id === shortA
  const flag = id => (id[0] === 'L' ? xL : xS) ? 1 : 0
  const G = { LR: [246, 132, 25], LB: [278, 134, -22], SR: [248, 168, 80], SB: [280, 166, -70] }
  const prophase = { LR: [246, 108], LB: [274, 108], SR: [248, 200], SB: [272, 200] }
  const metaI = id => [id === 'LR' || id === 'SR' && arr === 'A' || id === 'SB' && arr === 'B' ? 244 : 276, id[0] === 'L' ? 100 : 200]
  const yII = id => (id[0] === 'L' ? 112 : 188)
  const lobe = (id, which) => { const cx = inA(id) ? AX : BX; return cx + (which === 'a' ? -62 : 62) }
  const POLE = { I3: [[128, 150], [392, 150]], I4: [[105, 150], [415, 150]], A6: [[85, 150], [225, 150]], B6: [[295, 150], [435, 150]], A7: [[68, 150], [242, 150]], B7: [[278, 150], [452, 150]] }

  const frames = []
  for (let i = 0; i < 9; i++) {
    const chr = {}
    CH.forEach(id => {
      const tip = i >= 2 ? flag(id) : 0
      let a, b
      if (i <= 1) { const [x, y, r] = G[id]; const th = i ? 0.5 : 0.35; a = i ? T(x, y, r + 9, 0, th) : T(x, y, r, 0, th); b = i ? T(x, y, r - 9, 0, th) : T(x, y, r, 0, th, 0) }
      else if (i === 2) { const [x, y] = prophase[id]; a = T(x, y, 9); b = T(x, y, -9, 0, 1, 1, tip) }
      else if (i === 3) { const [x, y] = metaI(id); a = T(x, y, 9); b = T(x, y, -9, 0, 1, 1, tip) }
      else if (i === 4) { const [, y] = metaI(id); const x = inA(id) ? 185 : 335; a = T(x, y, 9); b = T(x, y, -9, 0, 1, 1, tip) }
      else if (i === 5) { const x = inA(id) ? AX : BX; a = T(x, yII(id), 9); b = T(x, yII(id), -9, 0, 1, 1, tip) }
      else if (i === 6) { const x = inA(id) ? AX : BX; a = T(x, yII(id), 99); b = T(x, yII(id), 81, 0, 1, 1, tip) }
      else if (i === 7) { const x = inA(id) ? AX : BX; a = T(x - 62, yII(id), 0, 38); b = T(x + 62, yII(id), 0, -38, 1, 1, tip) }
      else { const lx = id[0] === 'L' ? -13 : 14; const y = id[0] === 'L' ? 142 : 150; a = T(lobe(id, 'a') + lx, y, 0, 0, 1, 1, 0); b = T(lobe(id, 'b') + lx, y, 0, 0, 1, 1, tip) }
      chr[id] = { a, b }
    })

    // spindle fibers: 2 per chromosome (8 total)
    const fib = []
    CH.forEach(id => {
      const k = CH.indexOf(id)
      for (let j = 0; j < 2; j++) {
        let f = { x1: 0, y1: 0, x2: 0, y2: 0, op: 0 }
        const a = chr[id].a, b = chr[id].b
        if (i <= 4) {
          const [x, y] = metaI(id), left = x < 260
          const P = (i === 4 ? POLE.I4 : POLE.I3)[left ? 0 : 1]
          const tx = i === 4 ? a.x + (left ? -5 : 5) : x + (left ? -5 : 5)
          f = { x1: P[0], y1: P[1], x2: tx, y2: (i === 4 ? a.y : y) + (j ? 4 : -4), op: i >= 3 ? 0.9 : 0 }
        } else if (i === 5) {
          const left = inA(id), P = POLE.I4[left ? 0 : 1]
          f = { x1: P[0], y1: P[1], x2: a.x + (left ? -5 : 5), y2: a.y + (j ? 4 : -4), op: 0 }
        } else if (i === 6 || i === 7) {
          const A = inA(id), P = (A ? POLE[i === 6 ? 'A6' : 'A7'] : POLE[i === 6 ? 'B6' : 'B7'])[j]
          const tx = i === 6 ? a.x + (j ? 5 : -5) : (j ? b.x : a.x)
          f = { x1: P[0], y1: P[1], x2: tx, y2: a.y, op: 0.9 }
        } else f = { x1: 100, y1: 150, x2: a.x, y2: a.y, op: 0 }
        fib[k * 2 + j] = f
      }
    })

    const P = i <= 3 ? [130, 100, 1, 0] : i === 4 ? [190, 94, 1, 0.3] : i === 5 ? [210, 92, 1, 1] : [210, 92, 0, 1]
    const ab = i <= 4 ? 0 : i === 5 ? 0 : 1
    const sz = [[105, 92, 0], [105, 92, 0], [105, 92, 0], [105, 92, 0], [105, 92, 0], [105, 92, 0], [105, 92, 0], [118, 88, 0.35], [124, 84, 1]][i]
    frames.push({
      P: { rx: P[0], ry: P[1], op: P[2], f: P[3] },
      A: { rx: sz[0], ry: sz[1], f: sz[2], op: ab }, B: { rx: sz[0], ry: sz[1], f: sz[2], op: ab },
      nuc: i <= 1 ? 1 : 0,
      chi: i === 2 && (xL || xS) ? 1 : 0,
      plate: [i === 3 ? 1 : 0, i === 6 ? 1 : 0, i === 6 ? 1 : 0],
      fib, chr,
    })
  }
  return frames
}

const FRAME_INFO = [
  { name: 'G1', short: 'G1', script: 'Alright, so the general idea is that meiosis takes one cell with two sets of chromosomes and turns it into four cells with only one set each.', acc: 'Each final cell has n = 2 chromosomes in this model, not 1. Do not draw a final cell with a single chromosome.', row: 0 },
  { name: 'After S phase', short: 'S', script: 'To do that, the cell copies its DNA once, in S phase, and then divides twice, which we call meiosis I and meiosis II.', acc: 'DNA is copied once (2C to 4C). Chromosome number stays 4, each now with 2 sister chromatids.', row: 1 },
  { name: 'Prophase I', short: 'Prophase I', script: 'In prophase I, homologous chromosomes, which are the matching pair you got from each parent, line up side by side and they actually swap pieces of DNA with each other in a process called crossing over.', acc: 'Crossover happens between non-sister chromatids only. The other two chromatids stay fully red and fully blue. The pair sits snug together (a tetrad).', row: 1 },
  { name: 'Metaphase I', short: 'Metaphase I', script: 'Then in metaphase I, those pairs line up in the middle of the cell, and in anaphase I the spindle fibers pull each pair apart, so one whole chromosome goes to each side.', acc: 'The line holds 2 pairs (4 X shapes) with partners facing opposite poles. Both sister chromatids of one homolog attach to fibers from the SAME pole.', row: 1 },
  { name: 'Anaphase I', short: 'Anaphase I', script: 'Notice that the sister chromatids stay together here, and that’s different from mitosis.', acc: 'The centromeres do not split. Each pole gets 2 X shapes: one long and one short.', row: 1 },
  { name: 'Telophase I · 2 cells', short: 'Telophase I', script: 'When the cell splits, you end up with two cells that each have half the chromosomes.', acc: 'Each cell is haploid (n = 2) but its chromosomes are still duplicated (2C). No DNA copying happens between meiosis I and II.', row: 2 },
  { name: 'Metaphase II', short: 'Metaphase II', script: 'Okay, so meiosis II looks a lot more familiar. The chromosomes line up again,', acc: 'Like mitosis: sister chromatids attach to fibers from opposite poles.', row: 2 },
  { name: 'Anaphase II', short: 'Anaphase II', script: 'and this time the sister chromatids do separate and get pulled to opposite ends, just like they do in mitosis.', acc: 'Because of crossing over, the two chromatids of a chromosome may differ in color tip. Sisters are no longer identical.', row: 2 },
  { name: 'Four cells', short: 'Four cells', script: 'The cells divide again, and now you have four cells, each with a single set of chromosomes.', acc: 'Each final cell: n = 2, 1 chromatid per chromosome, 1C of DNA. In humans: 23 chromosomes each.', row: 3 },
]
const ROWS = [
  ['1', '4 (2n)', '1', '2C'],
  ['1', '4', '2', '4C'],
  ['2', '2 (n)', '2', '2C'],
  ['4', '2 (n)', '1', '1C'],
]
const GROUPS = [['Interphase', [0, 1]], ['Meiosis I', [2, 3, 4, 5]], ['Meiosis II', [6, 7, 8]]]

const CALL = {
  0: () => [[CX, 36, '2 sets of chromosomes (2n = 4)']],
  1: () => [[CX, 36, 'S phase (once): DNA copied']],
  2: () => [[CX + 40, 70, 'Homologs pair up (tetrad)']],
  3: () => [[CX + 10, 34, 'Pairs, not single chromosomes'], [CX - 156, 150, '← Mom or Dad side']],
  4: () => [[CX, 34, 'Centromeres do not split']],
  5: () => [[AX, 40, 'half the chromosomes'], [BX, 40, 'half the chromosomes']],
  6: () => [[CX, 34, 'Looks like mitosis']],
  7: () => [[CX, 34, 'Sisters split']],
  8: () => [[CX, 262, '4 cells · each n = 2 · 1C']],
}

function MeiosisCell({ s, stage }) {
  const { P, A, B } = s
  return (
    <svg viewBox="0 0 520 300" className="pj-svg pj-sim" role="img" aria-label={`Animated meiosis, ${FRAME_INFO[stage].name}`}>
      {P.op > 0.02 && <path d={cellOutline(CX, P.rx, P.ry, P.f)} className="pj-cell" opacity={P.op} />}
      {A.op > 0.02 && <><path d={cellOutline(AX, A.rx, A.ry, A.f)} className="pj-cell" opacity={A.op} /><path d={cellOutline(BX, B.rx, B.ry, B.f)} className="pj-cell" opacity={B.op} /></>}
      <circle cx={CX} cy={CY} r="66" className="pj-nuc" opacity={s.nuc} />
      {[CX, AX, BX].map((x, i) => <line key={x} x1={x} y1="30" x2={x} y2="270" className="pj-plateline" opacity={s.plate[i]} />)}
      <g>{s.fib.map((f, i) => <line key={i} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} className="pj-fiber" opacity={f.op} />)}</g>
      {CH.map(id => <g key={id}><Chromatid id={id} s={s.chr[id].a} /><Chromatid id={id} s={s.chr[id].b} /></g>)}
      {s.chi > 0.02 && <g opacity={s.chi}><circle cx={CX} cy="108" r="13" className="pj-chiasma" /><text x={CX + 36} y="92" className="pj-callout">Crossing over</text><line x1={CX + 14} y1="104" x2={CX + 34} y2="96" className="pj-axis" /></g>}
      {[[130, 150], [390, 150]].map(([x, y], i) => <Centrosome key={i} x={x} y={y} op={stage >= 3 && stage <= 4 ? 1 : 0} vertical />)}
      <g key={stage} className="pj-callouts">{CALL[stage]().map(([x, y, t], i) => <Callout key={i} x={x} y={y} anchor={stage <= 1 || stage === 5 || stage >= 6 ? 'middle' : 'start'}>{t}</Callout>)}</g>
    </svg>
  )
}

function MiniMap({ stage }) {
  const phase = stage <= 1 ? 0 : stage <= 5 ? 1 : 2
  const done = stage === 8
  const node = (x, y, on) => <circle cx={x} cy={y} r="9" className={`pj-node ${on ? 'on' : ''}`} />
  return (
    <svg viewBox="0 0 230 150" className="pj-svg pj-minimap" role="img" aria-label="Mini-map: 1 cell, 2 cells, 4 cells">
      <text x="115" y="9" textAnchor="middle" className="pj-tick">copy DNA: S phase (once)</text>
      {node(115, 26, phase === 0 || done)}
      <g className={phase === 1 || done ? 'pj-edge on' : 'pj-edge'}><line x1="115" y1="35" x2="60" y2="65" /><line x1="115" y1="35" x2="170" y2="65" /></g>
      <text x="6" y="56" className={`pj-tick ${phase === 1 ? 'hl' : ''}`}>Meiosis I</text>
      {node(60, 74, phase === 1 || done)}{node(170, 74, phase === 1 || done)}
      <text x="115" y="94" textAnchor="middle" className="pj-tick">No DNA</text><text x="115" y="105" textAnchor="middle" className="pj-tick">copying here</text>
      <g className={phase === 2 || done ? 'pj-edge on' : 'pj-edge'}><line x1="60" y1="83" x2="30" y2="113" /><line x1="60" y1="83" x2="90" y2="113" /><line x1="170" y1="83" x2="140" y2="113" /><line x1="170" y1="83" x2="200" y2="113" /></g>
      <text x="6" y="104" className={`pj-tick ${phase === 2 ? 'hl' : ''}`}>Meiosis II</text>
      {[30, 90, 140, 200].map(x => <g key={x}>{node(x, 122, phase === 2 || done)}</g>)}
      <text x="115" y="147" textAnchor="middle" className="pj-tick">1 cell → 2 → 4</text>
    </svg>
  )
}

/* ---------- gametes ---------- */
function gametes(arr, xL, xS) {
  const cells = [['R', arr === 'A' ? 'R' : 'B'], ['B', arr === 'A' ? 'B' : 'R']]
  const opp = c => (c === 'R' ? 'B' : 'R')
  const out = []
  cells.forEach(([l, s]) => ['a', 'b'].forEach(w => out.push({ L: { c: l, tip: w === 'b' && xL ? opp(l) : null }, S: { c: s, tip: w === 'b' && xS ? opp(s) : null } })))
  return out
}
const COL = c => (c === 'R' ? 'var(--mom)' : 'var(--dad)')
function Rod({ x, y, h, c, tip, w = 9 }) {
  return <g><rect x={x - w / 2} y={y} width={w} height={h} rx={w / 2} style={{ fill: COL(c) }} />{tip && <rect x={x - w / 2} y={y} width={w} height={Math.max(8, h * 0.27)} rx={w / 2} style={{ fill: COL(tip) }} />}</g>
}
function GameteChip({ g, size = 64 }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <circle cx="32" cy="32" r="29" className="pj-cell" />
      <Rod x={23} y={12} h={34} c={g.L.c} tip={g.L.tip} /><Rod x={40} y={20} h={21} c={g.S.c} tip={g.S.tip} />
    </svg>
  )
}
function Zygote({ s, e }) {
  return (
    <svg viewBox="0 0 90 72" width="110" height="88" aria-hidden="true">
      <circle cx="45" cy="36" r="33" className="pj-cell" />
      <Rod x={22} y={13} h={34} c={s.L.c} tip={s.L.tip} w={8} /><Rod x={34} y={21} h={21} c={s.S.c} tip={s.S.tip} w={8} />
      <Rod x={56} y={13} h={34} c={e.L.c} tip={e.L.tip} w={8} /><Rod x={68} y={21} h={21} c={e.S.c} tip={e.S.tip} w={8} />
    </svg>
  )
}

/* ---------- cards ---------- */
function HalfSet() {
  const [human, setHuman] = useState(true)
  const body = human ? 23 : 2
  const rods = []
  for (let p = 0; p < body; p++) { const long = human ? p < 8 : p === 0; rods.push({ k: `${p}r`, h: long ? 30 : 20, c: 'R' }, { k: `${p}b`, h: long ? 30 : 20, c: 'B' }) }
  const picked = Array.from({ length: body }, (_, p) => rods[p * 2 + ((p * 7 + 3) % 2)])
  return (
    <Card title="Half the chromosomes" sub="Meiosis makes sperm and egg cells with half the chromosomes of a body cell."
      actions={<Seg label="Scale" value={human} onChange={setHuman} options={[[true, 'In humans'], [false, 'Our 2n = 4 model']]} />}>
      <div className="pj-halfset">
        <figure>
          <div className="pj-bigcell"><div className="pj-rods">{rods.map(r => <i key={r.k} style={{ height: r.h, background: COL(r.c) }} />)}</div></div>
          <figcaption><strong>Body cell</strong><span>{human ? '46 chromosomes (23 pairs)' : '4 chromosomes (2 pairs)'}</span></figcaption>
        </figure>
        <div className="pj-arrow" aria-hidden="true">meiosis →</div>
        <figure>
          <div className="pj-smallcell"><div className="pj-rods">{picked.map((r, i) => <i key={i} style={{ height: r.h, background: COL(r.c) }} />)}</div></div>
          <figcaption><strong>Sperm or egg</strong><span>{human ? '23 chromosomes, one from each pair' : '2 chromosomes, one from each pair'}</span></figcaption>
        </figure>
      </div>
      <Note>Body cell 46 (23 pairs); gamete 23, one from each pair. Gamete cells are drawn smaller than body cells.</Note>
    </Card>
  )
}

function Compare() {
  const [mode, setMode] = useState('meiosis')
  const rod = (x, y, h, c = 'R', rot = 0) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-4.5" y={-h / 2} width="9" height={h} rx="4.5" style={{ fill: COL(c) }} /></g>
  const X = (x, y) => <g transform={`translate(${x} ${y})`}><g transform="rotate(10)"><rect x="-4.5" y="-30" width="9" height="60" rx="4.5" style={{ fill: 'var(--mom)' }} /></g><g transform="rotate(-10)"><rect x="-4.5" y="-30" width="9" height="60" rx="4.5" style={{ fill: 'var(--mom)' }} /></g><circle r="3" className="pj-cen" /></g>
  return (
    <Card title="Sisters: split or stay?" sub="The key difference to notice between mitosis and meiosis I."
      actions={<Seg label="Compare" value={mode} onChange={setMode} options={[['mitosis', 'Mitosis'], ['meiosis', 'Meiosis I']]} />}>
      <div className="pj-compare">
        <svg viewBox="0 0 260 170" className="pj-svg" role="img" aria-label={mode === 'mitosis' ? 'Mitosis: sister chromatids split apart' : 'Meiosis I: sister chromatids stay together'}>
          {X(130, 44)}
          <path d="M130 84v18" className="pj-axis" markerEnd="url(#pj-arr)" />
          <defs><marker id="pj-arr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--muted)" /></marker></defs>
          {mode === 'mitosis'
            ? <g className="pj-split-anim">{rod(86, 132, 56)}{rod(174, 132, 56)}<path d="M104 132h-10M156 132h10" className="pj-axis" /></g>
            : <g>{X(130, 136)}<rect x="104" y="100" width="52" height="72" rx="10" className="pj-bracket" /></g>}
        </svg>
        <div className="pj-compare-text">
          <h3>{mode === 'mitosis' ? 'Mitosis: sisters split' : 'Meiosis I: sisters stay together'}</h3>
          <p className="muted">{mode === 'mitosis' ? 'In anaphase the centromere divides and each sister chromatid goes to a different pole.' : 'In anaphase I the centromeres do not split. Each whole X-shaped chromosome goes to one pole; the sisters separate later, in meiosis II.'}</p>
        </div>
      </div>
    </Card>
  )
}

function Combos({ arr, xL, xS }) {
  const [n, setN] = useState(2)
  const [kid, setKid] = useState([[0, 3], [2, 1]])
  const mine = useMemo(() => gametes(arr, xL, xS), [arr, xL, xS])
  const other = useMemo(() => gametes(arr === 'A' ? 'B' : 'A', !xL, !xS), [arr, xL, xS])
  const draw = () => { const r = () => Math.floor(Math.random() * 4); setKid([[r(), r()], [r(), r()]]) }
  const combos = [['long red', 'short red'], ['long red', 'short blue'], ['long blue', 'short red'], ['long blue', 'short blue']]
  const total = 2 ** n, both = 2 ** (2 * n)
  return (
    <Card title="Why the cells are different" sub="Crossing over and random separation make every gamete a different mix.">
      <h3 className="pj-h3">The four gametes from the animation above</h3>
      <div className="pj-gametes">
        {mine.map((g, i) => <figure key={i}><GameteChip g={g} /><figcaption>Cell {i + 1}</figcaption></figure>)}
      </div>
      <div className="pj-icons"><span className="pj-ico"><b>✂</b> Crossing over</span><span className="pj-ico"><b>⇄</b> Random separation</span></div>

      <div className="pj-split pj-split-even">
        <div>
          <h3 className="pj-h3">Random separation: how many mixes?</h3>
          <label className="pj-sliderlabel" htmlFor="pj-n">Chromosome pairs: <b>{n}</b>{n === 23 ? ' (human)' : n === 2 ? ' (our model)' : ''}</label>
          <input id="pj-n" className="pj-range" type="range" min="1" max="23" value={n} onChange={e => setN(Number(e.target.value))} />
          <p className="pj-bignum">{n === 2 ? '2 × 2 = 4' : `2^${n} = ${fmt(total)}`}{n === 23 && <span> ≈ 8.4 million</span>}</p>
          {n === 2 && <ul className="pj-combolist">{combos.map(c => <li key={c.join()}>({c.join(', ')})</li>)}</ul>}
          {n === 23 && <p className="muted">Two parents together: 2²³ × 2²³ ≈ {fmt(both)}, roughly <b>70 trillion</b>, before crossing over is counted.</p>}
          <Note>Humans: 2²³ = about 8.4 million possible combinations from random separation alone per person. The stat is for shuffling only, before crossing over.</Note>
        </div>
        <div>
          <h3 className="pj-h3">Fertilization</h3>
          <div className="pj-fert">
            {kid.map(([s, e], i) => (
              <figure key={i}>
                <div className="pj-eq"><GameteChip g={mine[s]} size={46} /><b>+</b><GameteChip g={other[e]} size={46} /><b>=</b><Zygote s={mine[s]} e={other[e]} /></div>
                <figcaption>Child {i + 1}: new cell with 4 chromosomes (46 in humans)</figcaption>
              </figure>
            ))}
          </div>
          <button type="button" className="outline-button" onClick={draw}>Pick two different children</button>
          <Note>Zygote is diploid again (2n). Siblings differ because each came from a different sperm and egg combination.</Note>
        </div>
      </div>
    </Card>
  )
}

export default function Meiosis({ go }) {
  const [arr, setArr] = useState('A')
  const [xL, setXL] = useState(true)
  const [xS, setXS] = useState(false)
  const [target, setTarget] = useState(0)
  const frames = useMemo(() => meiosisFrames({ arr, xL, xS }), [arr, xL, xS])
  const p = useTween(target)
  const s = useMemo(() => sample(frames, p), [frames, p])
  const st = Math.round(p)
  const info = FRAME_INFO[st]
  const [playing, toggle, stop] = usePlayer(9, target, setTarget, 2500)
  const row = ROWS[info.row]
  const jump = n => { stop(); setTarget(n) }

  return (
    <div className="pj-stack">
      <HalfSet />
      <Card title="Two rounds of division" sub="One cell with 2 sets of chromosomes becomes four cells with 1 set each. Red from Mom, blue from Dad."
        actions={<Seg label="Metaphase I arrangement" value={arr} onChange={v => { setArr(v); stop(); setTarget(3) }} options={[['A', 'Red + red together'], ['B', 'Red + blue together']]} />}>
        <div className="pj-stagewrap">
          <div>
            <MeiosisCell s={s} stage={st} />
            <div className="pj-groups">
              {GROUPS.map(([name, ids]) => (
                <div key={name} className="pj-group"><span>{name}</span>
                  <div>{ids.map(i => <button key={i} type="button" className={st === i ? 'on' : ''} onClick={() => jump(i)}>{FRAME_INFO[i].short}</button>)}</div>
                </div>
              ))}
            </div>
            <PlayBar target={target} setTarget={setTarget} count={9} playing={playing} onToggle={toggle} onUser={stop} labels={FRAME_INFO.map(f => f.name)} />
            <div className="pj-toggles">
              <label className="pj-check"><input type="checkbox" checked={xL} onChange={e => { setXL(e.target.checked); stop(); setTarget(8) }} /> Crossover on the long pair</label>
              <label className="pj-check"><input type="checkbox" checked={xS} onChange={e => { setXS(e.target.checked); stop(); setTarget(8) }} /> Crossover on the short pair</label>
            </div>
          </div>
          <aside className="pj-side" aria-live="polite">
            <MiniMap stage={st} />
            <h3>{info.name}</h3>
            <table className="pj-table"><thead><tr><th>Cells</th><th>Chromosomes / cell</th><th>Chromatids / chr.</th><th>DNA / cell</th></tr></thead><tbody><tr>{row.map((v, i) => <td key={i}>{v}</td>)}</tr></tbody></table>
            <blockquote className="pj-script">“{info.script}”</blockquote>
            <Note>{info.acc}</Note>
          </aside>
        </div>
      </Card>
      <Compare />
      <Combos arr={arr} xL={xL} xS={xS} />
      <div className="pj-next"><span>Next video</span><button type="button" className="primary-button" onClick={() => go('genetics')}>Genetics: how traits are inherited →</button></div>
    </div>
  )
}
