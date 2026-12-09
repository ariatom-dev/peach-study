// Shared moon helpers for the Lunar look: real phase for a date, and one moon drawn from its phase.
const SYN = 29.530588853
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
export const moonFraction = date => ((((date.getTime() - REF_NEW_MOON) / 864e5) % SYN) + SYN) % SYN / SYN
export const phaseName = f => f < 0.03 || f >= 0.97 ? 'New moon' : f < 0.22 ? 'Waxing crescent' : f < 0.28 ? 'First quarter' : f < 0.47 ? 'Waxing gibbous' : f < 0.53 ? 'Full moon' : f < 0.72 ? 'Waning gibbous' : f < 0.78 ? 'Last quarter' : 'Waning crescent'


// Hand-drawn icons for the Lunar look: slightly crooked lines that overshoot their corners, like a pen sketch.
const ICONS = {
  cal: 'M4.5 6.2 C8 5.6 15 6.4 19.6 5.8 C20.2 9 19.8 15 19.5 19.2 C15 19.8 9 19.3 4.7 19.6 C4.2 15 4.9 10 4.5 6.2 Z M4.3 10.4 C9 10 15 10.8 19.9 10.2 M8.2 3.3 L8.4 7.3 M15.8 3.1 L15.6 7.1 M8.5 14.2 L8.7 14.3 M12 14 L12.2 14.2 M15.4 14.3 L15.5 14.4',
  list: 'M9.5 6.8 C12 6.4 16 7 19.8 6.5 M9.4 12.2 C12 12 16 12.4 19.6 12 M9.6 17.5 C12 17.2 16 17.8 19.7 17.3 M4.8 6.7 L4.9 6.8 M4.7 12.1 L4.8 12.2 M4.9 17.4 L5 17.5',
  brain: 'M12 5.4 C9.6 3.8 6.2 5 6.1 8 C4 8.8 3.6 11.6 5 13 C4.2 15.4 6 17.8 8.6 17.6 C9.4 19.4 11.3 19.8 12 18.6 C12.8 19.8 14.7 19.4 15.4 17.6 C18 17.8 19.8 15.4 19 13 C20.4 11.6 20 8.8 17.9 8 C17.8 5 14.4 3.8 12 5.4 Z M12 5.6 L12.1 18.4 M8.4 10.2 C9.6 10.6 10.4 11.4 10.6 12.6 M15.6 10.2 C14.4 10.6 13.6 11.4 13.4 12.6',
  chat: 'M4.6 6.4 C9 5.6 15.4 6 19.4 6.2 C19.8 9 19.6 12.4 19.4 14.6 C16 15 12.4 14.8 10.6 15 L7 18.6 L7.4 15.2 C6.4 15.1 5.4 15 4.7 14.8 C4.3 12 4.8 9 4.6 6.4 Z',
  music: 'M9.2 17.4 C9.2 19 7.4 19.8 6.2 19.2 C5 18.6 5.2 16.8 6.6 16.4 C7.8 16 9.2 16.4 9.2 17.4 Z M9.2 17.2 L9.4 5.6 C12 6.2 14.6 6.6 16.4 9',
  sun: 'M12 8.2 C14.2 8 16 9.8 15.8 12 C15.6 14.2 13.8 15.9 11.8 15.7 C9.6 15.5 8.2 13.8 8.3 11.8 C8.4 9.8 10 8.3 12 8.2 Z M12 3.2 L12.1 5.2 M12 19 L11.9 21 M3.3 12 L5.2 12.1 M18.8 11.9 L20.8 12 M5.8 5.7 L7.2 7.1 M16.9 16.9 L18.3 18.4 M18.2 5.8 L16.8 7.2 M7.2 16.9 L5.7 18.4',
  moon: 'M16.4 4.6 C12.4 5 9.2 8.2 9 12.2 C8.8 16.2 11.6 19.4 15.6 19.8 C13 20.6 9.8 19.8 7.8 17.6 C5.4 15 5.2 11 7.2 8 C9 5.4 12.6 4 16.4 4.6 Z',
  plus: 'M12 5.2 L11.9 18.9 M5.1 12.1 L18.8 11.8',
  close: 'M6.4 6.2 L17.7 17.9 M17.5 6 L6.3 18',
  check: 'M5.4 12.6 C7 13.8 8.2 15.2 9.6 17 C12 12.6 15 9 19 6.2',
  more: 'M5.6 12 L5.7 12.1 M12 12 L12.1 12.1 M18.4 12 L18.5 12.1',
  prev: 'M14.8 6.2 C13 8.4 11 10.4 9 12 C11 13.6 13 15.6 14.8 17.8',
  next: 'M9.2 6.2 C11 8.4 13 10.4 15 12 C13 13.6 11 15.6 9.2 17.8',
}
export function LunarIcon({ name, size = 22, className = '' }) {
  return (
    <svg className={`hd ${className}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {(ICONS[name] || '').split(' M').map((s, i) => <path key={i} d={i ? 'M' + s : s} />)}
    </svg>
  )
}

// A wobbly hand-drawn circle used for every moon, drawn twice for a sketchy double line.
const RING = 'M12 2.3 C17.5 1.9 22.1 6.3 21.8 11.9 C21.6 17.6 17.3 22.2 11.7 21.8 C6.1 21.5 2 17.3 2.3 11.7 C2.6 6.2 6.5 2.6 12 2.3 Z'
// f = 0 new, .25 first quarter, .5 full, .75 last quarter. seed varies the pen wobble from moon to moon.
export function Moon({ f, size = 22, seed = 0 }) {
  const r = 9.4; const c = 12
  const k = Math.cos(2 * Math.PI * f)
  const waxing = f < 0.5
  const rx = Math.max(r * Math.abs(k), 0.01)
  const limb = waxing ? 1 : 0
  const term = waxing ? (k > 0 ? 0 : 1) : (k > 0 ? 1 : 0)
  const lit = f <= 0.01 || f >= 0.99 ? '' : `M${c} ${c - r} A${r} ${r} 0 0 ${limb} ${c} ${c + r} A${rx} ${r} 0 0 ${term} ${c} ${c - r}Z`
  return (
    <svg className="lc-moon-svg" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d={RING} className="lc-moon-dark" />
      {lit && <path d={lit} className="lc-moon-lit" transform="translate(.5 .35)" />}
      <path d={RING} className="lc-moon-line" />
      <path d={RING} className="lc-moon-line two" transform={`rotate(${25 + seed * 37} 12 12) translate(.35 .3) scale(.97)`} />
    </svg>
  )
}
