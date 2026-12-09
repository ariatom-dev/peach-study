import { useEffect, useMemo, useState } from 'react'
import { Seg, Note, Card, fmt } from './sim.jsx'

const PURPLE = '#8e5bd1'
const WHITE = '#f4f1f6'

/* ---------- pea plant icon ---------- */
function Plant({ geno = 'PP', size = 64, ring = false, label = true, delay = 0 }) {
  const purple = geno.includes('P')
  const fill = purple ? PURPLE : WHITE
  return (
    <figure className="pj-plant" style={{ animationDelay: `${delay}ms` }}>
      <svg viewBox="0 0 64 80" width={size} height={size * 1.25} aria-hidden="true">
        {ring && <ellipse cx="32" cy="30" rx="30" ry="29" fill="none" stroke="var(--accent-text)" strokeWidth="2.5" strokeDasharray="5 4" />}
        <path d="M32 78V40" stroke="#5a8a4a" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M32 64c-12 1-18-6-19-13 11-1 17 5 19 13Z" fill="#6aa257" /><path d="M32 56c11 0 17-6 18-13-11-1-17 5-18 13Z" fill="#7bb367" />
        {[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="32" cy="22" rx="7.5" ry="11" transform={`rotate(${a} 32 31)`} fill={fill} stroke={purple ? '#6a3da8' : '#b9aec4'} strokeWidth="1.4" />)}
        <circle cx="32" cy="31" r="5" fill="#f0c94a" stroke="#c99d1f" strokeWidth="1" />
      </svg>
      {label && <figcaption>{geno}</figcaption>}
    </figure>
  )
}

/* =====================================================================
   1. Mendel's cross, step by step
   ===================================================================== */
const MSTEPS = [
  { t: 'Why peas?', say: 'Gregor Mendel spent years crossing pea plants and keeping track of traits like flower color and seed shape.', acc: 'Mendel’s work ran about 8 years and covered 7 traits and thousands of plants.' },
  { t: 'Controlled crosses', say: 'He chose peas because he could control which plants bred together.', acc: 'Peas normally self-pollinate. Removing the anthers prevents that, so only the pollen he carries can fertilize the flower.' },
  { t: 'True-breeding', say: 'He started with true-breeding plants, meaning they always produced the same trait.', acc: 'The P generation is true-breeding: PP (purple) and pp (white).' },
  { t: 'P → F1', say: 'When he crossed a purple-flowered plant with a white-flowered one, every offspring came out purple,', acc: 'All F1 plants are Pp. Purple is dominant, so every one looks purple.' },
  { t: 'F1 → F2', say: 'and then when those purple plants were crossed with each other, white flowers showed up again in about one out of every four.', acc: 'The cartoon is 3:1; the real data is 705 : 224 (about 3.15 : 1). Here the F1 plants cross with each other (self-pollinate).' },
]

function MendelScene({ step }) {
  if (step === 0) return (
    <div className="pj-mscene">
      <div className="pj-row"><Plant geno="PP" size={96} label={false} /></div>
      <div className="pj-tags"><span className="pj-tag">Flower color: purple or white</span><span className="pj-tag">Seed shape: round or wrinkled</span></div>
      <div className="pj-portrait" aria-label="Gregor Mendel, portrait placeholder"><span>G.M.</span><small>Gregor Mendel</small></div>
    </div>
  )
  if (step === 1) return (
    <div className="pj-mscene">
      <svg viewBox="0 0 360 190" className="pj-svg" role="img" aria-label="A brush carries pollen from one flower to another whose anthers were removed">
        <g transform="translate(60 40)"><path d="M30 130V60" stroke="#5a8a4a" strokeWidth="5" strokeLinecap="round" />{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="30" cy="30" rx="11" ry="17" transform={`rotate(${a} 30 45)`} fill={PURPLE} stroke="#6a3da8" strokeWidth="1.5" />)}<circle cx="30" cy="45" r="7" fill="#f0c94a" stroke="#c99d1f" /><g><circle cx="40" cy="36" r="3" fill="#f0c94a" /><circle cx="22" cy="54" r="3" fill="#f0c94a" /></g></g>
        <text x="90" y="30" textAnchor="middle" className="pj-callout">Anther (pollen)</text>
        <g transform="translate(250 40)"><path d="M30 130V60" stroke="#5a8a4a" strokeWidth="5" strokeLinecap="round" />{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="30" cy="30" rx="11" ry="17" transform={`rotate(${a} 30 45)`} fill={WHITE} stroke="#b9aec4" strokeWidth="1.5" />)}<rect x="27" y="36" width="6" height="18" rx="3" fill="#8bbf6e" /><text x="30" y="-6" textAnchor="middle" className="pj-callout">Anthers removed</text></g>
        <g className="pj-brush"><path d="M96 80L240 76" stroke="#a47551" strokeWidth="5" strokeLinecap="round" /><circle cx="92" cy="80" r="6" fill="#f0c94a" /></g>
        <path d="M110 100q60 30 130-10" fill="none" stroke="var(--muted)" strokeWidth="1.8" strokeDasharray="4 4" markerEnd="url(#pj-a2)" />
        <defs><marker id="pj-a2" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="var(--muted)" /></marker></defs>
        <text x="180" y="146" textAnchor="middle" className="pj-callout">Brush carries pollen to the stigma</text>
      </svg>
    </div>
  )
  if (step === 2) return (
    <div className="pj-mscene">
      <div className="pj-row">{Array.from({ length: 4 }, (_, i) => <Plant key={i} geno="PP" label={false} delay={i * 90} />)}</div>
      <p className="pj-loop">↻ True-breeding: purple plants make only purple offspring</p>
    </div>
  )
  if (step === 3) return (
    <div className="pj-mscene">
      <div className="pj-gen"><b>P</b><Plant geno="PP" /><span className="pj-x">×</span><Plant geno="pp" /></div>
      <div className="pj-down">↓</div>
      <div className="pj-gen"><b>F1</b>{Array.from({ length: 4 }, (_, i) => <Plant key={i} geno="Pp" delay={i * 110} />)}<em>all purple (all Pp)</em></div>
    </div>
  )
  return (
    <div className="pj-mscene">
      <div className="pj-gen"><b>F1</b><Plant geno="Pp" /><span className="pj-x">×</span><Plant geno="Pp" /></div>
      <div className="pj-down">↓</div>
      <div className="pj-gen"><b>F2</b><Plant geno="P_" label={false} /><Plant geno="P_" label={false} delay={100} /><Plant geno="P_" label={false} delay={200} /><Plant geno="pp" ring label={false} delay={300} /><em>about 1 in 4 is white</em></div>
      <p className="pj-realcap">Real count: <b>705 purple : 224 white</b></p>
    </div>
  )
}

function Mendel() {
  const [step, setStep] = useState(0)
  const m = MSTEPS[step]
  return (
    <Card title="Where inheritance started" sub="Step through Mendel’s pea experiments.">
      <div className="pj-dots" role="tablist" aria-label="Experiment steps">
        {MSTEPS.map((s, i) => <button key={s.t} type="button" role="tab" aria-selected={step === i} className={step === i ? 'on' : step > i ? 'done' : ''} onClick={() => setStep(i)}><i>{i + 1}</i>{s.t}</button>)}
      </div>
      <div className="pj-stagewrap pj-stagewrap-even">
        <div className="pj-stagebox" key={step}><MendelScene step={step} /></div>
        <aside className="pj-side" aria-live="polite">
          <h3>{m.t}</h3>
          <blockquote className="pj-script">“{m.say}”</blockquote>
          <Note>{m.acc}</Note>
          <div className="pj-btnrow">
            <button type="button" className="outline-button" disabled={step === 0} onClick={() => setStep(step - 1)}>← Back</button>
            <button type="button" className="primary-button" disabled={step === MSTEPS.length - 1} onClick={() => setStep(step + 1)}>Next step →</button>
          </div>
        </aside>
      </div>
    </Card>
  )
}

/* =====================================================================
   2. Mendel's real numbers
   ===================================================================== */
const TRAITS = {
  color: { name: 'Flower color', cross: 'purple × white', rows: [['Purple', 705, PURPLE], ['White', 224, '#cdbfe0']] },
  shape: { name: 'Seed shape', cross: 'round × wrinkled', rows: [['Round', 5474, '#d9a441'], ['Wrinkled', 1850, '#b88a3a']] },
  two: { name: 'Two traits at once', cross: 'seed shape and seed color', rows: [['Round yellow', 315, '#e8c34a'], ['Wrinkled yellow', 101, '#d4a92a'], ['Round green', 108, '#7bb367'], ['Wrinkled green', 32, '#5a8a4a']] },
}
function RealNumbers() {
  const [k, setK] = useState('color')
  const t = TRAITS[k]
  const total = t.rows.reduce((s, r) => s + r[1], 0), max = Math.max(...t.rows.map(r => r[1])), min = Math.min(...t.rows.map(r => r[1]))
  const caption = k === 'color' ? `about ${(705 / 224).toFixed(2)} : 1 (${((705 / total) * 100).toFixed(1)}% purple)` : k === 'shape' ? `about ${(5474 / 1850).toFixed(2)} : 1` : 'about 9 : 3 : 3 : 1'
  return (
    <Card title="Mendel’s real numbers" sub="F2 results, used as captions. Mendel studied 7 pea traits and saw about 3 : 1 in every F2."
      actions={<Seg label="Cross" value={k} onChange={setK} options={Object.entries(TRAITS).map(([id, v]) => [id, v.name])} />}>
      <p className="pj-crossline">Cross: <b>{t.cross}</b></p>
      <div className="pj-bars">
        {t.rows.map(([n, v, c]) => (
          <div key={n} className="pj-barrow"><span>{n}</span><div><i style={{ width: `${(v / max) * 100}%`, background: c }} /></div><b>{fmt(v)}</b><small>{(v / min).toFixed(1)}</small></div>
        ))}
      </div>
      <p className="pj-bigcap">{caption}</p>
      {k === 'two' && <Note kind="flag">Mendel’s classic two-trait cross used seed shape and seed color, not flower color. The script line “like flower color and seed shape” should be changed. The small number on each bar is its count divided by the smallest count.</Note>}
    </Card>
  )
}

/* =====================================================================
   3. Genes, alleles, dominance
   ===================================================================== */
function Alleles() {
  const [g, setG] = useState('Pp')
  const [hov, setHov] = useState(null)
  const L = g[0], R = g[1]
  const purple = g.includes('P')
  const tip = hov === 'p' ? 'Capital letter = dominant. P is purple.' : hov === 'w' ? 'Lowercase = recessive. The white allele is still there and unchanged, just hidden.' : hov === 'gene' ? 'The gene sits at the same location on both chromosomes of a homologous pair.' : 'Hover the labels.'
  return (
    <Card title="Genes, alleles, and dominance" sub="Pick a genotype and see what shows up."
      actions={<Seg label="Genotype" value={g} onChange={setG} options={[['PP', 'PP'], ['Pp', 'Pp'], ['pp', 'pp']]} />}>
      <div className="pj-split pj-split-even">
        <svg viewBox="0 0 320 230" className="pj-svg" role="img" aria-label={`Homologous chromosome pair with alleles ${L} and ${R}`}>
          <rect x="88" y="20" width="34" height="190" rx="17" style={{ fill: 'var(--mom)' }} /><rect x="198" y="20" width="34" height="190" rx="17" style={{ fill: 'var(--dad)' }} />
          <text x="105" y="12" textAnchor="middle" className="pj-tick">from Mom</text><text x="215" y="12" textAnchor="middle" className="pj-tick">from Dad</text>
          <g onMouseEnter={() => setHov('gene')} onMouseLeave={() => setHov(null)}>
            <rect x="82" y="98" width="46" height="28" rx="6" className="pj-locus" /><rect x="192" y="98" width="46" height="28" rx="6" className="pj-locus" />
            <line x1="128" y1="112" x2="192" y2="112" className="pj-axis" strokeDasharray="4 3" />
          </g>
          <text x="105" y="118" textAnchor="middle" className={`pj-allele ${L === 'p' ? 'rec' : ''}`} onMouseEnter={() => setHov(L === 'P' ? 'p' : 'w')} onMouseLeave={() => setHov(null)}>{L}</text>
          <text x="215" y="118" textAnchor="middle" className={`pj-allele ${R === 'p' ? 'rec' : ''}`} onMouseEnter={() => setHov(R === 'P' ? 'p' : 'w')} onMouseLeave={() => setHov(null)}>{R}</text>
          <text x="160" y="150" textAnchor="middle" className="pj-callout">Gene for flower color</text>
        </svg>
        <div className="pj-flowerbox">
          <div className="pj-bigflower">
            <Plant geno={g} size={120} label={false} />
            {g === 'Pp' && <span className="pj-hiddenp">p<small>hidden (recessive)</small></span>}
          </div>
          <p className="pj-bigcap">{purple ? 'Purple' : 'White'}</p>
          <p className="muted" aria-live="polite">{tip}</p>
        </div>
      </div>
      <table className="pj-table pj-gp"><thead><tr><th>Genotype (alleles you carry)</th><th className={g === 'PP' ? 'on' : ''}>PP</th><th className={g === 'Pp' ? 'on pulse' : ''}>Pp</th><th className={g === 'pp' ? 'on' : ''}>pp</th></tr></thead>
        <tbody><tr><th>Phenotype (what you see)</th><td className={g === 'PP' ? 'on' : ''}>purple</td><td className={g === 'Pp' ? 'on pulse' : ''}>purple</td><td className={g === 'pp' ? 'on' : ''}>white</td></tr></tbody></table>
      <Note>Capital letter = dominant, lowercase = recessive. Pp plants are fully purple; the white allele is still present and unchanged. That is why the first generation was all purple.</Note>
    </Card>
  )
}

/* =====================================================================
   4. Punnett square + breeding simulator
   ===================================================================== */
const gam = g => (g === 'PP' ? ['P', 'P'] : g === 'pp' ? ['p', 'p'] : ['P', 'p'])
const sortGeno = (a, b) => (a + b).split('').sort().join('')   // 'Pp' / 'PP' / 'pp'

function Punnett() {
  const [p1, setP1] = useState('Pp')
  const [p2, setP2] = useState('Pp')
  const [shown, setShown] = useState(4)
  const [n, setN] = useState(100)
  const [run, setRun] = useState(null)
  const g1 = gam(p1), g2 = gam(p2)
  const cells = [[g1[0], g2[0]], [g1[0], g2[1]], [g1[1], g2[0]], [g1[1], g2[1]]].map(([a, b]) => sortGeno(a, b))
  const count = k => cells.filter(c => c === k).length
  const purpleN = cells.filter(c => c.includes('P')).length
  useEffect(() => { setShown(0); setRun(null); const ts = [1, 2, 3, 4].map(i => setTimeout(() => setShown(i), 380 * i)); return () => ts.forEach(clearTimeout) }, [p1, p2])
  const breed = () => {
    let purple = 0
    const geno = { PP: 0, Pp: 0, pp: 0 }
    for (let i = 0; i < n; i++) { const c = cells[Math.floor(Math.random() * 4)]; geno[c]++; if (c.includes('P')) purple++ }
    setRun({ n, purple, white: n - purple, geno })
  }
  return (
    <Card title="Predicting the outcome" sub="Choose the parents. The Punnett square fills in reading order: top-left, top-right, bottom-left, bottom-right."
      actions={<div className="pj-parents"><label>Parent 1 <Seg label="Parent 1" value={p1} onChange={setP1} options={[['PP', 'PP'], ['Pp', 'Pp'], ['pp', 'pp']]} /></label><label>Parent 2 <Seg label="Parent 2" value={p2} onChange={setP2} options={[['PP', 'PP'], ['Pp', 'Pp'], ['pp', 'pp']]} /></label></div>}>
      <div className="pj-split pj-split-even">
        <div>
          <div className="pj-gametes-row">
            {[['Parent 1', p1, g1], ['Parent 2', p2, g2]].map(([lab, g, gs]) => (
              <div key={lab} className="pj-segreg"><b>{lab}: {g}</b><div><span className="pj-circ">{gs[0]}</span><span className="pj-circ">{gs[1]}</span></div></div>
            ))}
          </div>
          <p className="pj-caption">Law of segregation: each gamete carries exactly one allele; the two copies separate when gametes form.</p>
          <div className="pj-punnett" role="table" aria-label="Punnett square">
            <div className="pj-corner">Punnett square</div>
            <div className="pj-pun-h">{g2[0]}</div><div className="pj-pun-h">{g2[1]}</div>
            <div className="pj-pun-v">{g1[0]}</div>
            {cells.slice(0, 2).map((c, i) => <div key={i} className={`pj-pun ${i < shown ? 'in' : ''} ${c.includes('P') ? 'pur' : 'whi'}`}>{i < shown ? c : ''}</div>)}
            <div className="pj-pun-v">{g1[1]}</div>
            {cells.slice(2).map((c, i) => <div key={i} className={`pj-pun ${i + 2 < shown ? 'in' : ''} ${c.includes('P') ? 'pur' : 'whi'}`}>{i + 2 < shown ? c : ''}</div>)}
          </div>
          <button type="button" className="quiet-button" onClick={() => { setShown(0); [1, 2, 3, 4].forEach(i => setTimeout(() => setShown(i), 380 * i)) }}>↻ Replay the fill</button>
          <div className="pj-ratio">
            <p><b>{purpleN * 25}% purple · {(4 - purpleN) * 25}% white</b> for each offspring</p>
            <p className="muted">Genotypes 1 : 2 : 1 only for Pp × Pp. Here: PP {count('PP')} · Pp {count('Pp')} · pp {count('pp')} (of 4)</p>
            {p1 === 'Pp' && p2 === 'Pp' && <p className="pj-bigcap">3 purple : 1 white</p>}
          </div>
        </div>
        <div>
          <h3 className="pj-h3">Breed some offspring</h3>
          <p className="muted">Each offspring is an independent chance event, so real counts will not match the prediction exactly.</p>
          <div className="pj-breedrow">
            <Seg label="Offspring" value={n} onChange={setN} options={[[8, '8'], [100, '100'], [1000, '1,000']]} />
            <button type="button" className="primary-button" onClick={breed}>Breed {fmt(n)}</button>
          </div>
          {run ? (
            <div className="pj-bars" aria-live="polite">
              {[['Purple', run.purple, PURPLE, purpleN * 25], ['White', run.white, '#cdbfe0', (4 - purpleN) * 25]].map(([nm, v, c, exp]) => (
                <div key={nm} className="pj-barrow pj-barrow-wide"><span>{nm}</span><div><i style={{ width: `${(v / run.n) * 100}%`, background: c }} /><u style={{ left: `${exp}%` }} title="Expected" /></div><b>{fmt(v)}</b><small>{((v / run.n) * 100).toFixed(0)}% <em>(expect {exp}%)</em></small></div>
              ))}
              <p className="muted pj-genoline">Genotypes: PP {run.geno.PP} · Pp {run.geno.Pp} · pp {run.geno.pp}</p>
            </div>
          ) : <p className="pj-empty">Press “Breed” to draw offspring at random and compare with the prediction. The tick on each bar marks the expected percentage.</p>}
          <Note>Probability: 75% purple, 25% white for each offspring in a Pp × Pp cross. Mendel’s real result next to it: 705 : 224.</Note>
        </div>
      </div>
    </Card>
  )
}

/* =====================================================================
   5. Independent assortment + recap
   ===================================================================== */
function Assortment() {
  const [on, setOn] = useState(false)
  const d = TRAITS.two.rows
  return (
    <Card title="Independent assortment" sub="Two traits tracked at once were inherited independently of each other.">
      <div className="pj-assort">
        <div className="pj-trait"><b>Seed shape</b><span>round / wrinkled</span></div>
        <button type="button" className={`pj-indep ${on ? 'on' : ''}`} onClick={() => setOn(v => !v)} aria-pressed={on}>{on ? 'Independent assortment' : 'Tap to compare'}<i>⇄</i></button>
        <div className="pj-trait"><b>Seed color</b><span>yellow / green</span></div>
      </div>
      <div className="pj-grid4">
        {d.map(([nm, v, c], i) => <div key={nm} className={`pj-tile ${on ? 'lit' : ''}`} style={{ '--c': c }}><i /><b>{fmt(v)}</b><span>{nm}</span><small>{on ? ['9', '3', '3', '1'][i] : ''}</small></div>)}
      </div>
      <p className="pj-bigcap">Seed shape and seed color: 315 : 101 : 108 : 32, about 9 : 3 : 3 : 1</p>
      <Note>Independent assortment applies to genes on different chromosomes (or far apart on the same one). The full 4 × 4 grid is not built here.</Note>
    </Card>
  )
}

const RECAP = ['Traits are inherited as alleles', 'One from each parent', 'Dominant shows over recessive', 'Probability predicts results']
function Recap() {
  const [n, setN] = useState(0)
  return (
    <Card title="Recap" sub="Reveal one line at a time."
      actions={<button type="button" className="outline-button" onClick={() => setN(n >= 4 ? 0 : n + 1)}>{n >= 4 ? 'Start over' : 'Reveal next'}</button>}>
      <ol className="pj-recap">{RECAP.map((r, i) => <li key={r} className={i < n ? 'on' : ''}><i>{i + 1}</i>{r}</li>)}</ol>
    </Card>
  )
}

export default function Genetics({ go }) {
  return (
    <div className="pj-stack">
      <Mendel />
      <RealNumbers />
      <Alleles />
      <Punnett />
      <Assortment />
      <Recap />
      <div className="pj-next"><span>Next video</span><button type="button" className="primary-button" onClick={() => go('structure')}>DNA structure →</button></div>
    </div>
  )
}
