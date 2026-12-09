import { useEffect, useState } from 'react'

// Font and text size for study sessions (classic, Learn and Practice test). Remembered on this device.
const FONTS = [['', 'Theme default'], ['Inter, system-ui, sans-serif', 'Inter'], ['"Source Serif 4", Georgia, serif', 'Source Serif'], ['Lora, Georgia, serif', 'Lora'], ['Nunito, system-ui, sans-serif', 'Nunito'], ['Quicksand, system-ui, sans-serif', 'Quicksand'], ['Georgia, serif', 'Georgia'], ['Arial, Helvetica, sans-serif', 'Arial'], ['"Times New Roman", Times, serif', 'Times New Roman'], ['Itim, "Comic Sans MS", cursive', 'Handwritten']]
const get = (k, f) => { try { const v = JSON.parse(window.localStorage.getItem(k)); return v ?? f } catch { return f } }

export function useTextPrefs() {
  const [font, setFont] = useState(() => get('ip-card-font', ''))
  const [size, setSize] = useState(() => Number(get('ip-card-size', 0)) || 0)
  const [open, setOpen] = useState(false)
  useEffect(() => { try { window.localStorage.setItem('ip-card-font', JSON.stringify(font)); window.localStorage.setItem('ip-card-size', JSON.stringify(size)) } catch { /* optional */ } }, [font, size])
  const style = { ...(font ? { '--sc-font': font } : {}), ...(size ? { '--sc-size': `${size}px` } : {}) }
  const cls = `${font ? 'has-font' : ''} ${size ? 'has-size' : ''}`
  const tool = (
    <span className="sc-text-wrap"><button type="button" className={`outline-button sc-aa ${open ? 'on' : ''}`} aria-expanded={open} onClick={() => setOpen(o => !o)} title="Font and text size">Aa</button>{open && <div className="sc-text-pop" role="group" aria-label="Text">
      <label>Font<select value={font} onChange={e => setFont(e.target.value)}>{FONTS.map(f => <option key={f[1]} value={f[0]}>{f[1]}</option>)}</select></label>
      <label>Size<span className="sc-size-row"><button type="button" className="outline-button" aria-label="Smaller text" onClick={() => setSize(v => Math.max(14, (v || 28) - 2))}>−</button><b>{size || 'Auto'}</b><button type="button" className="outline-button" aria-label="Larger text" onClick={() => setSize(v => Math.min(96, (v || 28) + 2))}>+</button><button type="button" className="quiet-button" onClick={() => { setSize(0); setFont('') }}>Reset</button></span></label>
    </div>}</span>
  )
  return { style, cls, tool }
}
