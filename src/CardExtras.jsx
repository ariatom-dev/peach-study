import { useRef, useState } from 'react'
import { fileToImage, imageFilesFrom } from './cardmedia.js'

// Picture, hint and your own multiple-choice options for one card. Used when adding and when editing.
// Pictures can be chosen, dragged in, or pasted (Ctrl+V) while this box is focused.
export default function CardExtras({ image = '', hint = '', choices = [], onChange, compact = false }) {
  const file = useRef(null)
  const [busy, setBusy] = useState(false)
  const [over, setOver] = useState(false)
  const [err, setErr] = useState('')
  const take = async files => {
    const f = imageFilesFrom(files)[0]; if (!f) { setErr('Drop or paste an image file.'); return }
    setBusy(true); setErr('')
    try { onChange({ image: await fileToImage(f) }) } catch { setErr('Could not read that image.') }
    setBusy(false)
  }
  return (
    <div className={`cx ${compact ? 'compact' : ''}`}>
      <div className={`cx-drop ${over ? 'over' : ''} ${image ? 'has' : ''}`} tabIndex={0}
        onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
        onPaste={e => { const fs = imageFilesFrom(e.clipboardData?.files); if (fs.length) { e.preventDefault(); take(fs) } }}>
        {image
          ? <><img src={image} alt="Card" /><div className="cx-img-actions"><button type="button" className="outline-button" onClick={() => file.current?.click()}>Replace</button><button type="button" className="quiet-button" onClick={() => onChange({ image: '' })}>Remove</button></div></>
          : <button type="button" className="cx-pick" onClick={() => file.current?.click()}>{busy ? 'Adding…' : '＋ Add a picture'}<small>Or just copy an image and press Ctrl+V anywhere in this card</small></button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={e => { take(e.target.files); e.target.value = '' }} />
      </div>
      {err && <p className="notice error-notice">{err}</p>}
      <label className="cx-lbl">Hint <span className="muted">(shown on request while studying)</span><input value={hint} maxLength={140} onChange={e => onChange({ hint: e.target.value })} placeholder="e.g. Starts with the letter M" /></label>
      <label className="cx-lbl">Your own multiple-choice options <span className="muted">(wrong answers, one per line, up to 3)</span>
        <textarea rows={3} value={(choices || []).join('\n')} onChange={e => onChange({ choices: e.target.value.split('\n').slice(0, 3).map(x => x.slice(0, 160)) })} placeholder={'Meiosis\nBinary fission\nOsmosis'} />
      </label>
      <p className="muted cx-note">Leave options empty and wrong answers are picked from your other cards.</p>
    </div>
  )
}
export const cleanExtras = x => ({ image: x.image || '', hint: (x.hint || '').trim(), choices: (x.choices || []).map(c => c.trim()).filter(Boolean).slice(0, 3) })

// What the study screens show: the card's picture, and a hint that opens on request.
export function CardImg({ src }) { return src ? <img className="cx-study-img" src={src} alt="" loading="lazy" /> : null }
export function Hint({ text }) {
  const [on, setOn] = useState(false)
  if (!text) return null
  return on ? <p className="cx-hint"><b>Hint</b> {text}</p> : <button type="button" className="quiet-button cx-hint-btn" onClick={e => { e.stopPropagation(); setOn(true) }}>Show hint</button>
}
