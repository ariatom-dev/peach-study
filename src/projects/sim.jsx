import { useEffect, useRef, useState } from 'react'

/* Shared helpers for the interactive project visuals.
   The chromosome simulations use keyframes + a tween, so the scrubber can sit anywhere between two stages. */

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const lerp = (a, b, t) => a + (b - a) * t
const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export function mix(a, b, t) {
  if (typeof a === 'number') return typeof b === 'number' ? a + (b - a) * t : a
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b?.[i], t))
  if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = mix(a[k], b?.[k], t); return o }
  return t < 0.5 ? a : b
}

export function sample(frames, p) {
  const last = frames.length - 1
  const q = clamp(p, 0, last)
  const i = Math.min(last - 1, Math.floor(q))
  return mix(frames[i], frames[i + 1], ease(q - i))
}

const calm = () => {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!document.querySelector('.app-shell.no-motion') } catch { return false }
}

/* Smoothly chase a numeric target. */
export function useTween(target) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  const raf = useRef(0)
  useEffect(() => {
    cancelAnimationFrame(raf.current)
    const from = cur.current
    const dist = Math.abs(target - from)
    if (!dist) return undefined
    if (calm()) { cur.current = target; setV(target); return undefined }
    const dur = Math.min(1500, 650 * dist + 250)
    const t0 = performance.now()
    const tick = now => {
      const k = clamp((now - t0) / dur)
      cur.current = from + (target - from) * k
      setV(cur.current)
      if (k < 1) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [target])
  return v
}

/* Free-running clock in seconds, for loops (rotating helix etc.). */
export function useClock(running = true) {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!running || calm()) return undefined
    let id, last = performance.now()
    const tick = now => { setT(v => v + (now - last) / 1000); last = now; id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [running])
  return t
}

/* Step the target forward on a timer. */
export function usePlayer(count, target, setTarget, ms = 2300) {
  const [playing, setPlaying] = useState(false)
  const idx = Math.round(target)
  useEffect(() => {
    if (!playing) return undefined
    if (idx >= count - 1) { setPlaying(false); return undefined }
    const t = setTimeout(() => setTarget(idx + 1), ms)
    return () => clearTimeout(t)
  }, [playing, idx, count, ms, setTarget])
  const toggle = () => { if (!playing && idx >= count - 1) setTarget(0); setPlaying(v => !v) }
  return [playing, toggle, () => setPlaying(false)]
}

export function PlayBar({ target, setTarget, count, playing, onToggle, onUser, labels }) {
  const idx = Math.round(target)
  const go = n => { onUser?.(); setTarget(clamp(n, 0, count - 1)) }
  return (
    <div className="pj-playbar">
      <button type="button" className="icon-button" aria-label="Previous step" disabled={idx <= 0} onClick={() => go(idx - 1)}>‹</button>
      <button type="button" className="primary-button pj-play" onClick={onToggle}>{playing ? 'Pause' : idx >= count - 1 ? 'Replay' : 'Play'}</button>
      <button type="button" className="icon-button" aria-label="Next step" disabled={idx >= count - 1} onClick={() => go(idx + 1)}>›</button>
      <input type="range" className="pj-scrub" min={0} max={count - 1} step={0.01} value={target} aria-label="Scrub through the stages" aria-valuetext={labels?.[idx]} onChange={e => { onUser?.(); setTarget(Number(e.target.value)) }} />
    </div>
  )
}

/* ---------- chromosomes ---------- */
export const CX = 260
export const CY = 150
export const CH = ['LR', 'LB', 'SR', 'SB']
export const T = (x, y, rot = 0, bend = 0, thick = 1, op = 1, tip = 0) => ({ x, y, rot, bend, thick, op, tip })
export const chInfo = id => ({ long: id[0] === 'L', color: id[1] === 'R' ? 'var(--mom)' : 'var(--dad)', other: id[1] === 'R' ? 'var(--dad)' : 'var(--mom)' })

/* One chromatid: two arms meeting at the centromere (0,0). Bending the arms makes the "V" seen in anaphase.
   s = { x, y, rot, bend, thick, op, tip } */
export function Chromatid({ id, s, w = 9, scale = 1 }) {
  if (!s || s.op < 0.02) return null
  const { long, color, other } = chInfo(id)
  const len = (long ? 64 : 40) * scale, h = len / 2, ww = w * scale, tipLen = (long ? 17 : 11) * scale
  const arm = up => (
    <g transform={`rotate(${up ? s.bend : -s.bend}) scale(${s.thick} 1)`}>
      <rect x={-ww / 2} y={up ? -h : -ww / 2} width={ww} height={h + ww / 2} rx={ww / 2} style={{ fill: color }} />
      {up && s.tip > 0.02 && <rect x={-ww / 2} y={-h} width={ww} height={tipLen} rx={ww / 2} style={{ fill: other, opacity: s.tip }} />}
    </g>
  )
  return (
    <g transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`} opacity={s.op}>
      {arm(true)}{arm(false)}
      <circle r={ww * 0.34} className="pj-cen" />
    </g>
  )
}

/* Closed outline of a cell centred on x0 with an optional division furrow (f 0..1). */
export function cellOutline(x0, rx, ry, f = 0) {
  const N = 72, top = [], bot = []
  for (let i = 0; i <= N; i++) {
    const x = -rx + (2 * rx * i) / N, u = x / rx
    const base = ry * Math.sqrt(Math.max(0, 1 - u * u))
    const h = base * (1 - f * Math.exp(-Math.pow(x / (rx * 0.2), 2)))
    top.push([x0 + x, CY - h]); bot.push([x0 + x, CY + h])
  }
  const fmt = p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`
  return `M${top.map(fmt).join('L')}L${bot.reverse().map(fmt).join('L')}Z`
}

export function Centrosome({ x, y, op = 1, vertical = false }) {
  if (op < 0.02) return null
  return (
    <g transform={`translate(${x} ${y}) rotate(${vertical ? 90 : 0})`} opacity={op}>
      <rect x={-9} y={-3} width={18} height={6} rx={3} className="pj-centriole" />
      <rect x={-3} y={4} width={6} height={13} rx={3} className="pj-centriole" />
    </g>
  )
}

export function Callout({ x, y, children, anchor = 'start' }) {
  return <text x={x} y={y} textAnchor={anchor} className="pj-callout">{children}</text>
}

/* Small reusable bits */
export function Seg({ value, onChange, options, label }) {
  return (
    <div className="inline-view-switch pj-seg" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={String(v)} type="button" className={value === v ? 'selected' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  )
}

export function Note({ kind = 'accuracy', children }) {
  return <p className={`pj-note pj-note-${kind}`}><b>{kind === 'accuracy' ? 'Accuracy' : kind === 'flag' ? 'Script flag' : 'Caption'}</b> {children}</p>
}

export function Card({ title, sub, actions, children, className = '' }) {
  return (
    <section className={`panel pj-card ${className}`}>
      {(title || actions) && (
        <div className="panel-heading"><div><h2>{title}</h2>{sub && <p className="muted">{sub}</p>}</div>{actions}</div>
      )}
      {children}
    </section>
  )
}

export const fmt = n => n.toLocaleString('en-US')
