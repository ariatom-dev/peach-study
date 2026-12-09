import { parseCards, fix } from './math.js'
import { fileToImage, looksLikeImageUrl } from './cardmedia.js'

// Importing and exporting decks with everything on the card: term, definition, hint, your own wrong answers, picture.
// One spreadsheet layout is used both ways, so a deck can be exported, edited anywhere, and imported again.
export const COLUMNS = ['Term', 'Definition', 'Hint', 'Wrong answers', 'Image']
const NAMES = {
  term: ['term', 'front', 'question', 'prompt', 'word', 'q'],
  definition: ['definition', 'back', 'answer', 'meaning', 'a'],
  hint: ['hint', 'clue', 'tip'],
  choices: ['wrong answers', 'wrong answer', 'choices', 'options', 'distractors', 'multiple choice', 'wrong'],
  image: ['image', 'picture', 'photo', 'img', 'image url', 'image file'],
}
const keyOf = h => { const x = String(h || '').trim().toLowerCase(); return Object.keys(NAMES).find(k => NAMES[k].includes(x)) || '' }
const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
const slug = s => String(s || 'deck').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '') || 'deck'
export const picName = id => `pic-${id}.jpg`

export function toCsv(deck) {
  const rows = [COLUMNS, ...deck.cards.map(c => [c.term, c.definition, c.hint || '', (c.choices || []).join(' ; '), !c.image ? '' : looksLikeImageUrl(c.image) && !/^data:/i.test(c.image) ? c.image : picName(c.id)])]
  return rows.map(r => r.map(esc).join(',')).join('\r\n')
}
export const toJson = deck => JSON.stringify({ app: 'Intellectual Peach', name: deck.name, subject: deck.subject || '', cards: deck.cards.map(c => ({ term: c.term, definition: c.definition, hint: c.hint || '', choices: c.choices || [], image: c.image || '', note: c.note || '' })) }, null, 2)
export const template = () => ['Term,Definition,Hint,Wrong answers,Image', '"Mitosis","Cell division that makes two identical cells","Think: one becomes two","Meiosis ; Osmosis ; Diffusion","mitosis.png"', '"Capital of France","Paris","","Lyon ; Marseille ; Nice",""'].join('\r\n')
export function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href) }
export const fileBase = d => slug(d.name)

// A CSV reader that understands quotes and line breaks inside cells.
export function csvRows(text, delim) {
  const rows = []; let row = []; let cell = ''; let q = false
  const t = String(text || '').replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++ } else if (c === '"') q = false; else cell += c }
    else if (c === '"' && !cell) q = true
    else if (c === delim) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = [] }
    else cell += c
  }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row)
  return rows
}

// Turns pasted or loaded text into cards. Understands: JSON from "Full backup", a spreadsheet with a header row
// (columns in any order), and every older plain format (term | definition, Q:/A:, tables...).
export function parseDeckText(text, uid) {
  const raw = String(text || '').trim(); if (!raw) return []
  if (raw[0] === '{' || raw[0] === '[') {
    try {
      const j = JSON.parse(raw); const list = Array.isArray(j) ? j : j.cards
      if (Array.isArray(list)) return list.map(c => ({ id: uid(), term: fix(String(c.term ?? c.front ?? '')), definition: fix(String(c.definition ?? c.back ?? '')), ...(c.hint ? { hint: String(c.hint).slice(0, 140) } : {}), ...(Array.isArray(c.choices) && c.choices.length ? { choices: c.choices.map(String).filter(Boolean).slice(0, 3) } : {}), ...(c.image ? { image: String(c.image) } : {}), ...(c.note ? { note: String(c.note) } : {}) })).filter(c => c.term && c.definition)
    } catch { /* not JSON: fall through to the text readers */ }
  }
  const first = raw.split(/\r?\n/, 1)[0]
  const delim = first.includes('\t') ? '\t' : first.includes(',') ? ',' : ''
  if (delim) {
    const rows = csvRows(raw, delim)
    const head = rows[0].map(keyOf)
    if (head.includes('term') && head.includes('definition')) {
      const at = k => head.indexOf(k)
      return rows.slice(1).map(r => {
        const g = k => (at(k) >= 0 ? String(r[at(k)] ?? '').trim() : '')
        const term = fix(g('term')), definition = fix(g('definition')); if (!term || !definition) return null
        const ch = g('choices').split(/\s*;\s*|\r?\n/).map(x => x.trim()).filter(Boolean).slice(0, 3)
        return { id: uid(), term, definition, ...(g('hint') ? { hint: g('hint').slice(0, 140) } : {}), ...(ch.length ? { choices: ch } : {}), ...(g('image') ? { image: g('image') } : {}) }
      }).filter(Boolean)
    }
  }
  return parseCoded(raw, uid) || parseCards(raw, uid)
}

// Pasted "card with codes": one line per card, then extra lines that belong to it:
//   Mitosis | Cell division that makes two identical cells
//   " Think: one becomes two            <- hint  (a leading " or ?  or  hint:)
//   1| Meiosis                          <- your own wrong answers: 1| 2| 3|  (or 1) 2) 3) )
//   2| Osmosis
//   img: mitosis.png                    <- picture: a link, a file name, or just paste the picture here
const OPT = /^\(?([1-9])\s*[|)\]]\s*(.*)$/
const HINT = /^(?:["\u201c\u201d?]\s*|(?:hint|h|tip)\s*[:=]\s*)(.+)$/i
const IMG = /^(?:img|image|pic|picture|photo)\s*[:=]\s*(.+)$/i
const looksCsv = l => /^"[^"]*"\s*[,;\t|]/.test(l)
function parseCoded(raw, uid) {
  const out = []; let any = false
  for (const line0 of raw.split(/\r?\n/)) {
    const line = line0.trim(); if (!line) continue
    const last = out[out.length - 1]
    let m
    if (last && !looksCsv(line) && (m = HINT.exec(line))) { last.hint = m[1].replace(/["\u201c\u201d]\s*$/, '').trim().slice(0, 140); any = true; continue }
    if (last && (m = IMG.exec(line))) { last.image = m[1].trim(); any = true; continue }
    if (last && OPT.test(line) && !/\t|::/.test(line.replace(/^\(?\d\s*[|)\]]/, '')) ) {
      const rest = line.replace(/^\(?\d\s*[|)\]]/, '')
      if (!/\|/.test(rest) || /^\(?\d\s*\|/.test(line)) {
        const parts = /^\(?\d\s*\|/.test(line) ? line.split(/\(?\b[1-9]\s*\|\s*/).map(x => x.trim()).filter(Boolean) : [rest.trim()]
        last.choices = [...(last.choices || []), ...parts].filter(Boolean).slice(0, 3); any = true; continue
      }
    }
    const c = parseCards(line, uid)[0]; if (c) out.push(c)
  }
  return any ? out.filter(c => c.term && c.definition) : null
}

// Pictures named in the Image column: a link is kept, "pic-<id>.jpg" restores the picture of the same card
// already in the deck, and anything else is matched by file name against the picture files you selected.
export async function resolveImages(cards, files, existing = []) {
  const byId = new Map(existing.map(c => [String(c.id), c.image])); const byName = new Map()
  for (const f of files || []) { byName.set(f.name.toLowerCase(), f); byName.set(f.name.toLowerCase().replace(/\.[a-z0-9]+$/, ''), f) }
  let missing = 0
  const out = []
  for (const c of cards) {
    if (!c.image || looksLikeImageUrl(c.image)) { out.push(c); continue }
    const m = /^pic-(.+)\.jpg$/i.exec(c.image); const name = c.image.toLowerCase()
    if (m && byId.get(m[1])) { out.push({ ...c, image: byId.get(m[1]) }); continue }
    const f = byName.get(name) || byName.get(name.replace(/\.[a-z0-9]+$/, ''))
    if (f) { try { out.push({ ...c, image: await fileToImage(f) }); continue } catch { /* unreadable picture */ } }
    missing++; const { image, ...rest } = c; out.push(rest)
  }
  return { cards: out, missing }
}
