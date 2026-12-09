import Select from './Select.jsx'

// The same hour : minute : AM/PM picker the calendar uses, so every time field in the app looks and works alike.
export default function TimeSelect({ value, onChange, label = 'Time', disabled }) {
  const [h, m] = (value || '09:00').split(':').map(Number)
  const h12 = h % 12 || 12, ap = h < 12 ? 'AM' : 'PM'
  const set = (hh, mm, a) => onChange(`${String((hh % 12) + (a === 'PM' ? 12 : 0)).padStart(2, '0')}:${String(mm).padStart(2, '0')}`)
  return (
    <div className="time-selects">
      <Select disabled={disabled} aria-label={`${label} hour`} value={h12} onChange={e => set(Number(e.target.value), m, ap)}>{Array.from({ length: 12 }, (_, i) => i + 1).map(v => <option key={v} value={v}>{v}</option>)}</Select><span>:</span>
      <Select disabled={disabled} aria-label={`${label} minute`} value={m} onChange={e => set(h12, Number(e.target.value), ap)}>{[...new Set([...Array.from({ length: 12 }, (_, i) => i * 5), m])].sort((a, b) => a - b).map(v => <option key={v} value={v}>{String(v).padStart(2, '0')}</option>)}</Select>
      <Select disabled={disabled} aria-label={`${label} AM or PM`} value={ap} onChange={e => set(h12, m, e.target.value)}><option>AM</option><option>PM</option></Select>
    </div>
  )
}
