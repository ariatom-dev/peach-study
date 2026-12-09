import { useEffect, useRef, useState } from 'react'
import { esc, htmlToText } from './lib.js'

// One-click download of a note in the format you prefer (PDF, Word, web page, plain text or Markdown). The choice is remembered.
export const FORMATS = [['pdf', 'PDF', 'Opens your print window: choose "Save as PDF"'], ['doc', 'Word', 'A .doc file Word and Google Docs open'], ['html', 'Web page', 'A .html file'], ['md', 'Markdown', 'A .md file'], ['txt', 'Plain text', 'A .txt file']]
export const getFormat = () => { try { const v = window.localStorage.getItem('ip-note-dl'); return FORMATS.some(f => f[0] === v) ? v : 'pdf' } catch { return 'pdf' } }
const setFormat = f => { try { window.localStorage.setItem('ip-note-dl', f) } catch { /* optional */ } }

const CSS = 'body{font:12pt/1.6 Georgia,"Times New Roman",serif;color:#111;max-width:720px;margin:0 auto;padding:24px}h1{font-size:24pt;margin:0 0 14px}h2{font-size:17pt}h3{font-size:14pt}blockquote{border-left:3px solid #bbb;margin:12px 0;padding:2px 14px;color:#444}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px}img{max-width:100%}mark{background:#ffe58a}'
const toMd = html => {
  let h = String(html || '')
  h = h.replace(/<h1[^>]*>(.*?)<\/h1>/gis, '\n# $1\n').replace(/<h2[^>]*>(.*?)<\/h2>/gis, '\n## $1\n').replace(/<h3[^>]*>(.*?)<\/h3>/gis, '\n### $1\n')
  h = h.replace(/<(b|strong)[^>]*>(.*?)<\/\1>/gis, '**$2**').replace(/<(i|em)[^>]*>(.*?)<\/\1>/gis, '*$2*').replace(/<li[^>]*>(.*?)<\/li>/gis, '\n- $1').replace(/<a [^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/gis, '[$2]($1)').replace(/<blockquote[^>]*>(.*?)<\/blockquote>/gis, '\n> $1\n')
  return htmlToText(h).replace(/\n{3,}/g, '\n\n').trim()
}
const save = (name, text, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1500) }
function printPdf(title, html) {
  const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-same-origin allow-modals'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(f)
  const d = f.contentWindow.document; d.open(); d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body><h1>${esc(title)}</h1>${html}</body></html>`); d.close()
  window.setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print() } catch { /* blocked */ } window.setTimeout(() => f.remove(), 4000) }, 350)
}
export function exportNote(note, fmt, onToast) {
  const title = (note.title || 'Untitled note').trim(); const base = title.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'note'; const html = note.html || ''
  if (fmt === 'pdf') { printPdf(title, html); onToast?.('Choose "Save as PDF" in the print window.'); return }
  if (fmt === 'doc') save(`${base}.doc`, `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style></head><body><h1>${esc(title)}</h1>${html}</body></html>`, 'application/msword')
  else if (fmt === 'html') save(`${base}.html`, `<!doctype html><meta charset="utf-8"><title>${esc(title)}</title><style>${CSS}</style><body><h1>${esc(title)}</h1>${html}</body>`, 'text/html')
  else if (fmt === 'md') save(`${base}.md`, `# ${title}\n\n${toMd(html)}\n`, 'text/markdown')
  else save(`${base}.txt`, `${title}\n\n${htmlToText(html)}\n`, 'text/plain')
  onToast?.(`Downloaded ${base}.${fmt}`)
}

export default function NoteDownload({ getNote, onToast, className = '', label = false }) {
  const [open, setOpen] = useState(false); const [fmt, setFmt] = useState(getFormat)
  const box = useRef(null)
  useEffect(() => { if (!open) return undefined; const d = e => { if (box.current && !box.current.contains(e.target)) setOpen(false) }; const k = e => { if (e.key === 'Escape') setOpen(false) }; document.addEventListener('pointerdown', d); document.addEventListener('keydown', k); return () => { document.removeEventListener('pointerdown', d); document.removeEventListener('keydown', k) } }, [open])
  const name = (FORMATS.find(f => f[0] === fmt) || FORMATS[0])[1]
  return <span className={`nd-wrap ${className}`} ref={box} onClick={e => e.stopPropagation()}>
    <button type="button" className="nd-main" onClick={() => exportNote(getNote(), fmt, onToast)} title={`Download as ${name}`} aria-label={`Download as ${name}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 19h14" /></svg>{label && <span>{name}</span>}
    </button>
    <button type="button" className="nd-caret" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-haspopup="menu" aria-label="Choose download format" title="Choose download format">▾</button>
    {open && <div className="nd-menu" role="menu"><div className="nd-head">Download as</div>{FORMATS.map(([id, n, hint]) => <button type="button" role="menuitemradio" aria-checked={fmt === id} key={id} className={fmt === id ? 'on' : ''} onClick={() => { setFmt(id); setFormat(id); setOpen(false); exportNote(getNote(), id, onToast) }}><b>{n}</b><small>{hint}</small>{fmt === id && <i>✓</i>}</button>)}<div className="nd-foot">Your choice is remembered.</div></div>}
  </span>
}
