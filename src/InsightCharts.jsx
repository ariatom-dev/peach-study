import { useEffect, useRef, useState } from 'react'

// Small SVG charts for Insights: smooth, responsive, hover tooltips. No chart library.

function useWidth(min = 280) {
  const ref = useRef(null); const [w, setW] = useState(640)
  useEffect(() => {
    const el = ref.current; if (!el) return undefined
    const set = () => setW(Math.max(min, Math.round(el.clientWidth || 640))); set()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null; ro?.observe(el)
    return () => ro?.disconnect()
  }, [min])
  return [ref, w]
}
const niceMax = v => { if (v <= 4) return 4; const p = 10 ** Math.floor(Math.log10(v)); const m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p }
// Straight segments between the exact points (no smoothing, so a line never overshoots the data).
// Smooth line that never overshoots the data (monotone cubic), so a curve cannot dip below zero or above a real value.
const monotone = pts => {
  const n = pts.length; if (n < 3) return n ? `M${pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}` : ''
  const dx = [], m = [], t = new Array(n)
  for (let i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1) }
  t[0] = m[0]; t[n - 1] = m[n - 2]
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2
  for (let i = 0; i < n - 1; i++) { if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue } const a = t[i] / m[i], b = t[i + 1] / m[i], h = Math.hypot(a, b); if (h > 3) { t[i] = (3 * a / h) * m[i]; t[i + 1] = (3 * b / h) * m[i] } }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n - 1; i++) { const w = dx[i] / 3; d += ` C${(pts[i][0] + w).toFixed(1)},${(pts[i][1] + t[i] * w).toFixed(1)} ${(pts[i + 1][0] - w).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * w).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}` }
  return d
}
const curve = pts => (pts.length ? `M${pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')}` : '')
const shortDate = key => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function Sparkline({ values }) {
  const W = 96, H = 30, v = values.map(x => (x == null ? 0 : x)), n = v.length; if (n < 2) return null
  const max = Math.max(1, ...v); const pts = v.map((y, i) => [(i / (n - 1)) * W, H - 3 - (y / max) * (H - 9)]); const line = curve(pts)
  return <svg className="ic-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path className="ic-spark-area" d={`${line} L${W},${H} L0,${H} Z`} /><path className="ic-spark-line" d={line} /></svg>
}

export function StatCard({ label, value, sub, delta, spark }) {
  return (
    <div className="stat-card ic-stat">
      <span className="stat-label">{label}</span>
      <div className="ic-stat-row"><strong className="stat-value">{value}</strong>{delta && <em className={`ic-delta ${delta.dir}`}>{delta.dir === 'up' ? '▲' : delta.dir === 'down' ? '▼' : '•'} {delta.text}</em>}</div>
      <small>{sub}</small>
      {spark && <Sparkline values={spark} />}
    </div>
  )
}

export function ActivityChart({ series, metric, picked, onPick }) {
  const [ref, W] = useWidth(); const [hi, setHi] = useState(-1)
  const H = 196, L = 30, R = 8, T = 12, B = 28, iw = W - L - R, ih = H - T - B, n = series.length, band = iw / n
  const val = d => (metric === 'accuracy' ? (d.right + d.miss ? Math.round((d.right / (d.right + d.miss)) * 100) : null) : metric === 'focus' ? d.focus : d.right + d.miss)
  const vals = series.map(val)
  const max = metric === 'accuracy' ? 100 : niceMax(Math.max(1, ...vals.map(v => v || 0)))
  const y = v => T + ih - (v / max) * ih
  const x = i => L + band * i + band / 2
  const ticks = metric === 'accuracy' ? [0, 25, 50, 75, 100] : [0, 1, 2, 3, 4].map(k => Math.round((max * k) / 4))
  const ma = vals.map((_, i) => { const s = vals.slice(Math.max(0, i - 6), i + 1).map(v => v || 0); return s.reduce((a, b) => a + b, 0) / s.length })
  const bw = Math.max(2, Math.min(band * 0.68, 28)), step = n <= 8 ? 1 : n <= 31 ? 7 : 15
  const accPts = vals.map((v, i) => (v == null ? null : [x(i), y(v)])).filter(Boolean)
  const tipFor = d => {
    const t = d.right + d.miss
    if (metric === 'accuracy') return t ? [`${Math.round((d.right / t) * 100)}% correct`, `${d.right} of ${t} reviews`] : ['No reviews']
    if (metric === 'focus') return [`${d.focus} focus ${d.focus === 1 ? 'session' : 'sessions'}`]
    return t ? [`${t} ${t === 1 ? 'review' : 'reviews'}`, `${d.right} correct, ${d.miss} missed`, ...(d.focus ? [`${d.focus} focus sessions`] : [])] : ['No reviews', ...(d.focus ? [`${d.focus} focus sessions`] : [])]
  }
  const hd = hi >= 0 ? series[hi] : null
  return (
    <div className="ic-wrap" ref={ref}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${metric} over the last ${n} days`} className={`ic-chart m-${metric}`}
        onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.floor((e.clientX - r.left - L) / band); setHi(i >= 0 && i < n ? i : -1) }}
        onPointerLeave={() => setHi(-1)} onClick={() => hi >= 0 && onPick(series[hi].key)}>
        {ticks.map(t => <g key={t}><line className="ic-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ic-ytick" x={L - 7} y={y(t) + 3.5} textAnchor="end">{metric === 'accuracy' ? `${t}%` : t}</text></g>)}
        {hi >= 0 && <rect className="ic-hover" x={L + band * hi} y={T} width={band} height={ih} rx="6" />}
        {metric === 'accuracy' ? (accPts.length > 0 && <>
          <path className="ic-area" d={`${curve(accPts)} L${accPts[accPts.length - 1][0]},${y(0)} L${accPts[0][0]},${y(0)} Z`} />
          <path className="ic-line" d={curve(accPts)} />
          {accPts.length <= 45 && accPts.map(([px, py], k) => <circle key={k} className="ic-dot" cx={px} cy={py} r="3" />)}
        </>) : <>
          {series.map((d, i) => { const v = val(d); if (!v) return null; const bx = x(i) - bw / 2, rx = bw >= 7 ? 3.5 : 1
            if (metric === 'focus') return <rect key={d.key} className={`ic-bar focus ${picked === d.key ? 'picked' : ''}`} x={bx} y={y(v)} width={bw} height={y(0) - y(v)} rx={rx} />
            const hm = (d.miss / max) * ih, hr = (d.right / max) * ih
            return <g key={d.key} className={picked === d.key ? 'picked' : ''}>{d.right > 0 && <rect className="ic-bar right" x={bx} y={y(0) - hr} width={bw} height={hr} rx={rx} />}{d.miss > 0 && <rect className="ic-bar miss" x={bx} y={y(0) - hr - hm} width={bw} height={hm} rx={rx} />}</g> })}
          {n >= 14 && <path className="ic-ma" d={curve(ma.map((v, i) => [x(i), y(v)]))} />}
        </>}
        <line className="ic-axis" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />
        {series.map((d, i) => ((n - 1 - i) % step === 0 ? <text key={d.key} className="ic-xtick" x={x(i)} y={H - 8} textAnchor={i === n - 1 ? 'end' : i === 0 ? 'start' : 'middle'}>{i === n - 1 ? 'Today' : shortDate(d.key)}</text> : null))}
        {picked && series.findIndex(d => d.key === picked) >= 0 && <circle className="ic-picked" cx={x(series.findIndex(d => d.key === picked))} cy={y(0) + 1} r="3.5" />}
      </svg>
      {hd && <div className="ic-tip" style={{ left: Math.min(Math.max(x(hi), 78), W - 78) }}><b>{hd.label}</b>{tipFor(hd).map(t => <span key={t}>{t}</span>)}</div>}
      <div className="ic-legend">{metric === 'reviews' ? <><span className="lg right">Correct</span><span className="lg miss">Missed</span>{n >= 14 && <span className="lg ma">7-day average</span>}</> : metric === 'accuracy' ? <span className="lg right">Share answered correctly</span> : <span className="lg focus">Focus sessions</span>}</div>
    </div>
  )
}

export function Heat({ cells, onPick }) {
  const [tip, setTip] = useState('')
  const cols = Math.ceil(cells.length / 7)
  const months = Array.from({ length: cols }, (_, c) => { const d = cells[c * 7]?.d; return d && d.getDate() <= 7 ? d.toLocaleDateString(undefined, { month: 'short' }) : '' })
  return (
    <div className="ic-heat">
      <div className="ic-heat-months" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>{months.map((m, i) => <span key={i}>{m}</span>)}</div>
      <div className="ic-heat-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {cells.map(c => <button type="button" key={c.key} disabled={c.level < 0} className={`ic-cell l${Math.max(0, c.level)} ${c.level < 0 ? 'future' : ''}`} aria-label={`${c.key}: ${c.n} activity points`}
          onMouseEnter={() => setTip(`${c.d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}: ${c.n ? `${c.n} activity points` : 'no activity'}`)} onMouseLeave={() => setTip('')} onFocus={() => setTip(`${c.key}: ${c.n}`)} onClick={() => onPick(c.key)} />)}
      </div>
      <div className="ic-heat-foot"><span className="muted">{tip || 'Reviews, focus sessions and flips all count.'}</span><span className="ic-heat-key">Less{[0, 1, 2, 3, 4].map(l => <i key={l} className={`ic-cell l${l}`} />)}More</span></div>
    </div>
  )
}

export function HourChart({ hours, peak, hasData, name }) {
  const [ref, W] = useWidth(); const [hi, setHi] = useState(-1)
  const H = 118, L = 4, R = 4, T = 20, B = 20, band = (W - L - R) / 24, ih = H - T - B, max = Math.max(1, ...hours), bw = Math.max(3, band * 0.66)
  const lab = h => (h === 0 ? '12a' : h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`)
  return (
    <div className="ic-wrap" ref={ref}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Reviews by hour of day" className="ic-chart" onPointerLeave={() => setHi(-1)}>
        <text className="ic-hour-tip" x={L + 2} y={12}>{hi >= 0 ? `${name(hi)}: ${hours[hi]} ${hours[hi] === 1 ? 'review' : 'reviews'}` : hasData ? `Busiest: ${name(peak)}` : 'No reviews yet'}</text>
        {hours.map((n, h) => { const bh = Math.max(n ? 3 : 1.5, (n / max) * ih); return <g key={h} onPointerEnter={() => setHi(h)}>
          <rect x={L + band * h} y={T} width={band} height={ih + 4} fill="transparent" />
          <rect className={`ic-hbar ${hasData && h === peak ? 'peak' : ''} ${hi === h ? 'hot' : ''}`} x={L + band * h + (band - bw) / 2} y={T + ih - bh} width={bw} height={bh} rx={Math.min(3.5, bw / 2)} /></g> })}
        <line className="ic-axis" x1={L} x2={W - R} y1={T + ih} y2={T + ih} />
        {[0, 6, 12, 18].map(h => <text key={h} className="ic-xtick" x={L + band * h + band / 2} y={H - 6} textAnchor="middle">{lab(h)}</text>)}
      </svg>
    </div>
  )
}

// Tracker chart: one point per day, exactly at the centre of that day's column, so the dot, the hover area and the date always agree.
export function LineChart({ values, days, goal, color, selKey, onPick, unit = '', fmt = v => String(v), todayKey, mode = 'line' }) {
  const [ref, W] = useWidth(); const [hi, setHi] = useState(-1)
  const cid = useRef(`lcc${Math.random().toString(36).slice(2, 7)}`).current
  const n = values.length, H = 150, L = 30, R = 8, T = 10, B = 20, iw = W - L - R, ih = H - T - B, band = iw / Math.max(1, n)
  const max = niceMax(Math.max(1, goal || 0, ...values))
  const x = i => L + band * (i + 0.5), y = v => T + ih - (v / max) * ih
  const pts = values.map((v, i) => [x(i), y(v)])
  const bw = Math.max(3, Math.min(26, band * 0.66))
  const ticks = [0, 0.5, 1].map(k => Math.round(max * k * 10) / 10)
  const sel = days.indexOf(selKey), maxI = values.indexOf(Math.max(...values))
  const labelIdx = [0, Math.floor((n - 1) / 2), n - 1].filter((v, k, arr) => arr.indexOf(v) === k)
  const straight = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' L')
  const path = mode === 'smooth' ? monotone(pts) : `M${straight}`
  return (
    <div className="ic-wrap trk-lc" ref={ref}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="ic-chart" role="img" aria-label={`Last ${n} days`}
        onPointerMove={e => { const r = e.currentTarget.getBoundingClientRect(); const i = Math.floor((e.clientX - r.left - L) / band); setHi(i >= 0 && i < n ? i : -1) }}
        onPointerLeave={() => setHi(-1)} onClick={() => hi >= 0 && onPick(days[hi])}>
        <defs><linearGradient id={`${cid}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".26" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient><clipPath id={cid}><rect x={L} y={T - 3} width={Math.max(0, iw)} height={ih + 3} /></clipPath></defs>
        {ticks.map(t => <g key={t}><line className="ic-grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ic-ytick" x={L - 6} y={y(t) + 3.5} textAnchor="end">{fmt(t)}</text></g>)}
        {goal ? <g><line className="trk-goal" x1={L} x2={W - R} y1={y(goal)} y2={y(goal)} /><text className="trk-goal-t" x={L + 4} y={y(goal) - 4} textAnchor="start">goal {fmt(goal)}</text></g> : null}
        {hi >= 0 && <rect className="ic-hover" x={L + band * hi} y={T} width={band} height={ih} rx="6" />}
        {sel >= 0 && mode !== 'bar' && <line className="trk-sel" x1={x(sel)} x2={x(sel)} y1={T} y2={T + ih} />}
        {mode === 'bar' && values.map((v, i) => <rect key={`b${days[i]}`} x={x(i) - bw / 2} y={v > 0 ? y(v) : y(0) - 2} width={bw} height={v > 0 ? Math.max(2, y(0) - y(v)) : 2} rx={Math.min(5, bw / 2)} fill={color} opacity={v > 0 ? (i === sel || i === hi ? 1 : 0.66) : 0.16} />)}
        {mode !== 'bar' && n > 1 && <g clipPath={`url(#${cid})`}><path d={`${path} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${cid}g)`} /><path d={path} fill="none" stroke={color} strokeOpacity=".92" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></g>}
        {mode !== 'bar' && values.map((v, i) => { const show = n <= 14 || i === sel || i === hi || i === n - 1 || (i === maxI && v > 0); return show ? <circle key={days[i]} cx={x(i)} cy={y(v)} r={i === sel || i === hi ? 4 : 2.6} fill={i === sel ? color : 'var(--surface)'} stroke={color} strokeOpacity=".85" strokeWidth="1.6" /> : null })}
        <line className="ic-axis" x1={L} x2={W - R} y1={y(0)} y2={y(0)} />
        {labelIdx.map(i => <text key={i} className="ic-xtick" x={x(i)} y={H - 5} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{days[i] === todayKey ? 'Today' : shortDate(days[i])}</text>)}
      </svg>
      {hi >= 0 && <div className="ic-tip" style={{ left: Math.min(Math.max(x(hi), 70), W - 70) }}><b>{new Date(`${days[hi]}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</b><span>{fmt(values[hi])} {unit}</span></div>}
    </div>
  )
}
