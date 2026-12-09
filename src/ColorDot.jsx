import { useEffect, useRef, useState } from 'react'

// A single small colour dot. Click it to open a tidy palette; picking a colour closes it again.
export default function ColorDot({ value, onChange, colors, label = 'Color' }) {
  const [open, setOpen] = useState(false); const ref = useRef(null)
  useEffect(() => {
    if (!open) return undefined
    const off = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const key = e => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', off); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', off); document.removeEventListener('keydown', key) }
  }, [open])
  return (
    <span className="cdot" ref={ref}>
      <button type="button" className="cdot-btn" aria-haspopup="true" aria-expanded={open} aria-label={`${label}. Change`} title={label} onClick={() => setOpen(o => !o)}><i style={{ background: value }} /></button>
      {open && <span className="cdot-pop" role="radiogroup" aria-label={label}>{colors.map(c => <button key={c} type="button" role="radio" aria-checked={value === c} className={value === c ? 'on' : ''} style={{ background: c }} aria-label={c} onClick={() => { onChange(c); setOpen(false) }} />)}</span>}
    </span>
  )
}
