// Plain line icons used instead of emoji, so the app looks the same on every device.
const P = {
  book: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5V4.5Z M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3',
  pen: 'M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z M14.5 6.5l3 3',
  drop: 'M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0c0-4.3 6-10.5 6-10.5Z',
  bolt: 'M13.200 3.500 5.500 13.500h5.800l-.9 7 7.600-10h-5.800l1-7Z',
  lotus: 'M12 5c2.5 2 3.5 4.2 3.5 6.5S14 15.5 12 16.5c-2-1-3.5-2.7-3.5-5S9.5 7 12 5Z M3.5 11c3 0 5 1.8 5.8 4.5 M20.5 11c-3 0-5 1.8-5.8 4.5 M7 19.5h10',
  apple: 'M12 7.5C10.5 6.200 6.500 6 5.500 9.700c-.9 3.400 1.200 8.300 3.700 9.300 1.100.4 2-.3 2.800-.3s1.700.7 2.800.3c2.500-1 4.600-5.900 3.700-9.300-1-3.700-5-3.500-6.500-2.200Z M12 7.500C12 5.500 13 4 14.500 3.500',
  moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9Z M12 12.100v-.2',
  code: 'm8.500 7-5 5 5 5 M15.500 7l5 5-5 5',
  palette: 'M12 3.500a8.500 8.500 0 1 0 0 17c1.300 0 1.800-1 1.300-2s-.3-2.300 1.200-2.300H17a3.500 3.500 0 0 0 3.500-3.500c0-4.300-3.800-9.200-8.500-9.200Z',
  music: 'M9 18V6l10-2v12 M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z M19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',
  note: 'M6 3.500h9l4 4V20.500H6Z M14.500 3.500v4.500H19 M9 12.500h7 M9 16h7',
  leaf: 'M5 19c0-8 5-14 15-14 0 10-6 15-14 15 M5 19c3-4 6-6.500 10-8',
  cup: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8Z M16 9.500h1.500a2.500 2.500 0 0 1 0 5H16 M8 3.500v2 M12 3.500v2',
  brain: 'M9.500 4.500A3 3 0 0 0 6.500 8 3 3 0 0 0 5 13.500a3 3 0 0 0 4.500 6A2.500 2.500 0 0 0 12 17.500V6a2.500 2.500 0 0 0-2.500-1.500Z M14.500 4.500A3 3 0 0 1 17.500 8a3 3 0 0 1 1.500 5.500 3 3 0 0 1-4.500 6A2.500 2.500 0 0 1 12 17.500V6a2.500 2.500 0 0 1 2.500-1.500Z',
  star: 'm12 3.800 2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8L12 3.800Z',
  close: 'M6 6l12 12 M18 6 6 18',
  plus: 'M12 5v14 M5 12h14',
  minus: 'M5 12h14',
  chevdown: 'm6 9 6 6 6-6',
  chevup: 'm6 15 6-6 6 6',
  trash: 'M4.500 7h15 M9.500 7V4.500h5V7 M6.500 7l1 12.500h9L17.500 7 M10 11v5 M14 11v5',
  barchart: 'M4 20h16 M7 20v-7 M12 20V6 M17 20v-10',
  linechart: 'M4 19h16 M4 15l5-5 4 3 7-8',
  curvechart: 'M4 19h16 M4 14c3-6 5-6 8-1s5 3 8-5',
  smile: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M8.500 14a4.500 4.500 0 0 0 7 0 M9 9.800v.01 M15 9.800v.01',
  phone: 'M8 3.500h8a1.500 1.500 0 0 1 1.500 1.500v14a1.500 1.500 0 0 1-1.500 1.500H8A1.500 1.500 0 0 1 6.500 19V5A1.500 1.500 0 0 1 8 3.500Z M11 17.500h2',
  chart: 'M4 20h16 M7 16v-5 M12 16V7 M17 16v-8',
  flame: 'M12 3c1 3.200 5 5.500 5 10a5 5 0 0 1-10 0c0-1.800.8-3.300 1.800-4.300.2 1.400.9 2.300 1.700 2.600C10.200 8 11.100 5.500 12 3Z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M12 2.500v2 M12 19.500v2 M2.500 12h2 M19.500 12h2 M5.300 5.300l1.400 1.400 M17.300 17.300l1.400 1.400 M5.300 18.700l1.400-1.400 M17.300 6.700l1.400-1.400',
  mic: 'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3Z M6 11.500a6 6 0 0 0 12 0 M12 17.500v3',
  spark: 'M12 3.500 13.700 9l5.300 1.700-5.300 1.700L12 18l-1.700-5.600L5 10.700 10.300 9 12 3.500Z',
  check: 'm5 12.500 4.500 4.500L19 7.500',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M12 7v5.500l3.500 2',
  arrow: 'M5 12h14 M13 6l6 6-6 6',
  list: 'M9 6.500h11 M9 12h11 M9 17.500h11 M4.500 6.500h.01 M4.500 12h.01 M4.500 17.500h.01',
  cal: 'M5 5.500h14v14H5Z M5 10h14 M9 3.500v4 M15 3.500v4',
  heart: 'M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 7.500 2.200C19.500 15.400 12 20 12 20Z',
  home: 'M4 11 12 4l8 7 M6 10v10h12V10 M10 20v-6h4v6',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18 M12 3c2.500 2.500 3.500 5.500 3.500 9S14.500 18.500 12 21c-2.500-2.500-3.500-5.500-3.500-9S9.500 5.500 12 3Z',
  camera: 'M4 8h3l1.500-2.500h7L17 8h3v11H4Z M12 16.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z',
  mail: 'M4 6h16v12H4Z M4 7l8 6 8-6',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15L6 16Z M10 20.500h4',
  bulb: 'M9 17h6 M10 20.500h4 M12 3.500a6 6 0 0 0-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3.500Z',
  flask: 'M9.500 3.500h5 M10.500 3.500v6L5 19a1.500 1.500 0 0 0 1.300 2.200h11.400A1.500 1.500 0 0 0 19 19l-5.500-9.500v-6 M7.500 15h9',
  calc: 'M6 3.500h12v17H6Z M9 7.500h6 M9 12h.01 M12 12h.01 M15 12h.01 M9 16h.01 M12 16h.01 M15 16h.01',
  cap: 'M2.500 9.500 12 5l9.500 4.500L12 14Z M6.500 11.500v4.500c1.500 1.500 3.500 2.200 5.500 2.200s4-.7 5.500-2.200v-4.500 M21.500 9.500V15',
  briefcase: 'M4 8h16v11H4Z M9 8V5.500h6V8 M4 13h16',
  bed: 'M3.500 18V6.500 M3.500 14h17v4 M20.500 14v-2.500a2 2 0 0 0-2-2H11v4.500',
  pill: 'M10.500 20.500a4.200 4.200 0 0 1-3-7.200L13.300 7.500a4.200 4.200 0 0 1 6 6L13.500 19.300a4.200 4.200 0 0 1-3 1.200Z M9.500 11.500l3.500 3.500',
  mountain: 'M3 19.500 9.500 8l3.800 6.500 2.200-3.500 5.500 8.500H3Z',
  tree: 'M12 3.500c2.500 3 4.500 5.500 4.500 8.200H15c1.700 1.600 2.800 3.200 2.800 5H6.200c0-1.800 1.100-3.400 2.800-5H7.500C7.500 9 9.500 6.500 12 3.500Z M12 16.700v3.800',
  plane: 'M20.500 4 3.500 10.500l6.500 2.500 2.500 6.500L20.500 4Z M10 13l10.500-9',
  car: 'M4 16.500V12l1.800-4.500A1.500 1.500 0 0 1 7.200 6.500h9.600a1.500 1.500 0 0 1 1.400 1L20 12v4.500H4Z M4 12h16 M7.500 14.500h.01 M16.500 14.500h.01 M6.500 16.500v2 M17.500 16.500v2',
  wallet: 'M4 7.500h14a2 2 0 0 1 2 2V18H6a2 2 0 0 1-2-2V7.500Z M4 7.500 16 4v3.500 M16 13.500h.01',
  gift: 'M4 11h16v9H4Z M3 8h18v3H3Z M12 8v12 M12 8c-1-3.500-5-3.500-4.500-1S12 8 12 8Z M12 8c1-3.500 5-3.500 4.500-1S12 8 12 8Z',
  pin: 'M12 21s6-5.500 6-11a6 6 0 0 0-12 0c0 5.500 6 11 6 11Z M12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  rocket: 'M12 3c3 2.500 4.500 6 4 10l-4 3.500L8 13c-.5-4 1-7.500 4-10Z M12 9.200a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200Z M8.500 14.500 6 17.500l2.500-.5 M15.500 14.500l2.500 3-2.500-.5 M10.500 20.500h3',
  puzzle: 'M5 9h3a2 2 0 1 1 4 0h3v3a2 2 0 1 1 0 4v3H5v-3a2 2 0 1 0 0-4V9Z',
  shield: 'M12 3.500 5 6v5.500c0 4.500 3 7.500 7 9 4-1.500 7-4.500 7-9V6l-7-2.500Z M9 12l2 2 4-4.500',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M15.500 8.500 13.500 13.500 8.500 15.500 10.500 10.500 15.500 8.500Z',
  bookmark: 'M7 3.500h10v17l-5-4-5 4v-17Z',
  chat: 'M4 5.500h16v11H11l-4.500 3.500v-3.500H4Z',
  laptop: 'M5 6h14v9H5Z M3 18.500h18',
  headphones: 'M4 15v-3a8 8 0 0 1 16 0v3 M4 14.500h3.500v5H6a2 2 0 0 1-2-2v-3Z M20 14.500h-3.500v5H18a2 2 0 0 0 2-2v-3Z',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4Z M8 6H5v1.500A3 3 0 0 0 8 10.500 M16 6h3v1.500a3 3 0 0 1-3 3 M12 13v4 M9.500 17h5v3.500h-5Z',
  flag: 'M6 21V4 M6 5h11l-2 3.500 2 3.500H6',
  dumbbell: 'M3.500 9.500v5 M6.500 7.500v9 M17.500 7.500v9 M20.500 9.500v5 M6.500 12h11',
  run: 'M15 4.500a1.600 1.600 0 1 0 0 3.200 1.600 1.600 0 0 0 0-3.200Z M8 20l2.700-5.500L8.500 12l2.300-4.500 3.700 2.500 3 .5 M11.500 8.500 8 10 M12.500 15l3 2 .8 3.500',
  bike: 'M6.500 19a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z M17.500 19a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z M6.500 15.500 10 8.500h5l2.500 7 M10 8.500 8.500 6H6.500 M12.500 15.500 10 8.500',
  utensils: 'M7 3.500v7a2 2 0 0 0 2 2v8.500 M5 3.500v5 M9 3.500v5 M17 21V3.500c-2 1-3 4-3 7h3',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z M3.500 19.500a5.500 5.500 0 0 1 11 0 M16.500 11a2.500 2.500 0 1 0 0-5 M16.500 14.500a4.500 4.500 0 0 1 4 5',
  language: 'M4 6h9 M8.500 4v2 M6 6c0 4 2.500 6.500 6 8 M12 6c-.5 4-3.500 6.500-7 8 M13 20l4-9 4 9 M14.500 17h5',
  timer: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z M12 9v4l2.500 1.500 M9.500 3h5',
  sprout: 'M12 20.500V12 M12 12c0-3.800 2.800-6 6.500-6 0 3.800-2.800 6-6.500 6Z M12 15c0-2.800-2.200-4.500-5.500-4.500 0 2.800 2.200 4.500 5.500 4.500Z',
  microscope: 'M9 3.500l4 2-3 6.500-4-2 3-6.500Z M13 11.500a5.500 5.500 0 0 1-1 7.500 M6 20.500h12 M8.500 17.500h6',
}
export const GLYPH_GROUPS = [
  ['Study', ['book', 'pen', 'note', 'cap', 'calc', 'flask', 'microscope', 'language', 'code', 'laptop', 'brain', 'bulb', 'bookmark', 'target']],
  ['Health', ['drop', 'bolt', 'lotus', 'apple', 'moon', 'bed', 'heart', 'pill', 'dumbbell', 'run', 'bike', 'utensils', 'cup', 'timer']],
  ['Life', ['smile', 'phone', 'home', 'people', 'chat', 'mail', 'camera', 'palette', 'music', 'headphones', 'gift', 'wallet', 'car', 'plane', 'globe', 'pin']],
  ['Goals', ['star', 'trophy', 'flag', 'rocket', 'puzzle', 'shield', 'compass', 'bell', 'briefcase', 'flame', 'spark', 'chart']],
  ['Nature', ['leaf', 'sprout', 'tree', 'mountain', 'sun']],
]
export const GLYPHS = GLYPH_GROUPS.flatMap(g => g[1])
// Older trackers saved an emoji; map each to the nearest line icon so nothing is lost.
const LEGACY = { '📚': 'book', '✏️': 'pen', '✏': 'pen', '💧': 'drop', '🏃': 'bolt', '🧘': 'lotus', '🍎': 'apple', '😴': 'moon', '🎯': 'target', '💻': 'code', '🎨': 'palette', '🎵': 'music', '📝': 'note', '🌱': 'leaf', '☕': 'cup', '🧠': 'brain', '⭐': 'star' }
export const glyphKey = v => (P[v] ? v : LEGACY[v] || 'target')

export default function Glyph({ name, size = 18, className = '' }) {
  const d = P[glyphKey(name)] || P.target
  return <svg className={`glyph ${className}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" shapeRendering="geometricPrecision" aria-hidden="true">{d.split(' M').map((s, i) => <path key={i} d={i ? 'M' + s : s} />)}</svg>
}

// Mood as a simple face, drawn with one curve whose bend follows the level 1-5.
const MOUTH = { 1: [16.5, -3.5], 2: [16, -1.5], 3: [15.5, 0], 4: [14.5, 3], 5: [14, 4.5] }
export function Face({ level = 3, size = 26 }) {
  const [y, c] = MOUTH[level] || MOUTH[3]
  return <svg className="glyph face" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M9 9.800v.01 M15 9.800v.01" strokeWidth="2.4" /><path d={`M8.500 ${y} Q12 ${y + c} 15.500 ${y}`} /></svg>
}
// Energy as a battery: a rounded cell with five thick pill segments, filled in the theme accent up to the level.
export function Bars({ level = 3, size = 22 }) {
  const w = Math.round(size * 40 / 22)
  return <svg className="glyph battery" data-level={level} viewBox="0 0 40 22" width={w} height={size} aria-hidden="true">
    <rect x="1.1" y="2.1" width="33.8" height="17.8" rx="5.6" fill="var(--accent)" opacity=".1" />
    <rect x="1.1" y="2.1" width="33.8" height="17.8" rx="5.6" fill="none" stroke="var(--accent)" strokeWidth="2.2" opacity=".85" />
    <path d="M37.2 7.6h.7a1.7 1.7 0 0 1 1.7 1.7v3.4a1.7 1.7 0 0 1-1.7 1.7h-.7Z" fill="var(--accent)" opacity=".85" />
    {[0, 1, 2, 3, 4].map(i => <rect key={i} x={4.4 + i * 5.8} y="5.2" width="4.7" height="11.6" rx="2.1" fill="var(--accent)" opacity={i < level ? 1 : 0.2} />)}
  </svg>
}
export const Battery = Bars

// Grouped icon chooser used by trackers and progress bars.
export function IconPicker({ value, onChange, size = 20 }) {
  const cur = glyphKey(value)
  return <div className="ic-picker" role="radiogroup" aria-label="Icon">
    {GLYPH_GROUPS.map(([label, list]) => <div className="ic-group" key={label}><span className="ic-label">{label}</span><div className="trk-icons">{list.map(ic => <button type="button" key={ic} role="radio" aria-checked={cur === ic} className={cur === ic ? 'on' : ''} onClick={() => onChange(ic)} aria-label={ic} title={ic}><Glyph name={ic} size={size} /></button>)}</div></div>)}
  </div>
}
