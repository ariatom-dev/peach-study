import { useRef, useState } from 'react'
import './projects.css'
import Mitosis from './Mitosis.jsx'
import Meiosis from './Meiosis.jsx'
import Genetics from './Genetics.jsx'
import DnaStructure from './DnaStructure.jsx'
import Replication from './Replication.jsx'

const PROJECTS = [
  { id: 'mitosis', title: 'Mitosis', full: 'Mitosis | How Cells Divide', blurb: 'The cell cycle, seven stages, and how one cell becomes two identical cells.', chips: ['2n = 4 model', 'Animal + plant'], View: Mitosis },
  { id: 'meiosis', title: 'Meiosis', full: 'Meiosis | How Cells Make Gametes', blurb: 'Two rounds of division, crossing over, and why every gamete is different.', chips: ['n = 2 gametes', 'Crossing over'], View: Meiosis },
  { id: 'genetics', title: 'Genetics', full: 'Genetics | How Traits Are Inherited', blurb: 'Mendel’s peas, alleles, dominance, Punnett squares and real counts.', chips: ['P = purple', 'p = white'], View: Genetics },
  { id: 'structure', title: 'DNA structure', full: 'DNA Structure | How DNA Stores Genetic Information', blurb: 'Nucleotides, base pairing, the right-handed helix and 5′ to 3′ direction.', chips: ['A green', 'T red', 'G yellow', 'C blue'], View: DnaStructure },
  { id: 'replication', title: 'DNA replication', full: 'DNA Replication | How Cells Copy DNA', blurb: 'The replication fork, leading and lagging strands, proofreading and telomeres.', chips: ['Old = navy', 'New = bright'], View: Replication },
]

const KEY = 'ip-projects-tab'
const readTab = () => { try { const v = window.localStorage.getItem(KEY); return PROJECTS.some(p => p.id === v) ? v : 'mitosis' } catch { return 'mitosis' } }

export default function ProjectsPage() {
  const [tab, setTab] = useState(readTab)
  const refs = useRef({})
  const select = id => {
    setTab(id)
    try { window.localStorage.setItem(KEY, id) } catch { /* optional */ }
    window.scrollTo?.({ top: 0 })
  }
  const onKey = (e, i) => {
    const n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? PROJECTS.length - 1 : null
    if (n === null) return
    e.preventDefault()
    const p = PROJECTS[(n + PROJECTS.length) % PROJECTS.length]
    select(p.id); refs.current[p.id]?.focus()
  }
  const cur = PROJECTS.find(p => p.id === tab)
  const View = cur.View

  return (
    <section className="page-section pj" aria-labelledby="pj-title">
      <div className="section-intro">
        <span className="sh-icon" aria-hidden="true">
          <svg className="nav-icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7.5 12 4l8 3.5-8 3.5Z" /><path d="m4 12 8 3.5 8-3.5M4 16.5 12 20l8-3.5" /></svg>
        </span>
        <div><h1 id="pj-title">My projects</h1><p className="muted">Interactive versions of your biology video storyboards, built from the exact values and drawing rules in your guide.</p></div>
      </div>

      <div className="pj-tabs" role="tablist" aria-label="Projects">
        {PROJECTS.map((p, i) => (
          <button key={p.id} ref={el => { refs.current[p.id] = el }} type="button" role="tab" id={`pj-tab-${p.id}`} aria-selected={tab === p.id} aria-controls="pj-panel" tabIndex={tab === p.id ? 0 : -1}
            className={tab === p.id ? 'on' : ''} onClick={() => select(p.id)} onKeyDown={e => onKey(e, i)}>
            <i>{i + 1}</i><span>{p.title}</span>
          </button>
        ))}
      </div>

      <div id="pj-panel" role="tabpanel" aria-labelledby={`pj-tab-${tab}`} className="pj-panel" key={tab}>
        <header className="pj-hero">
          <div><p className="pj-kicker">Video {PROJECTS.indexOf(cur) + 1} of {PROJECTS.length}</p><h2>{cur.full}</h2><p>{cur.blurb}</p></div>
          <div className="pj-chips">{cur.chips.map(c => <span key={c}>{c}</span>)}</div>
        </header>
        <View go={select} />
      </div>
    </section>
  )
}
