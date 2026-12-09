// Small shared helpers for tasks, dates and sync. No React in here.
export const pad = n => String(n).padStart(2, '0')
export const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayKey = () => keyOf(new Date())
export const addDays = (key, n) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate() + n); return keyOf(d) }
export const fmt12 = t => { if (!t) return 'All day'; const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + pad(m) : ''} ${h < 12 ? 'AM' : 'PM'}` }
export const minToTime = m => { const v = Math.max(0, Math.min(m, 24 * 60 - 1)); return `${pad(Math.floor(v / 60))}:${pad(v % 60)}` }
export const toMin = t => { const [h, m] = (t || '00:00').split(':').map(Number); return h * 60 + (m || 0) }

// Task extras that have no column of their own (sticker, manual order, "recently deleted") ride along as hidden
// tags (names start with "__"), so they sync to every device with no schema change.
export const DEFAULT_META = { tags: [], priority: 'normal', due: '', list: 'Inbox', notes: '', subtasks: [], repeat: 'none', eventId: '', sticker: '', order: null, trashed: 0 }
const FIELDS_V1 = ['tags', 'priority', 'due', 'sticker', 'order', 'trashed']
export const normMeta = m => {
  const x = m || {}
  const ord = Number(x.order)
  return {
    tags: Array.isArray(x.tags) ? x.tags.filter(t => t && !String(t).startsWith('__')) : [], priority: ['urgent', 'high', 'normal', 'low'].includes(x.priority) ? x.priority : 'normal',
    due: x.due || '', list: x.list || 'Inbox', notes: x.notes || '', subtasks: Array.isArray(x.subtasks) ? x.subtasks : [],
    part: ['morning', 'afternoon', 'evening'].includes(x.part) ? x.part : '', repeat: x.repeat || 'none', eventId: x.eventId ? String(x.eventId) : '',
    sticker: x.sticker ? String(x.sticker) : '', order: x.order == null || x.order === '' || !Number.isFinite(ord) ? null : ord, trashed: Number(x.trashed) > 0 ? Number(x.trashed) : 0,
  }
}
export const metaSig = m => JSON.stringify(normMeta(m))
export const metaFromRow = row => {
  const raw = Array.isArray(row.tags) ? row.tags : []
  const hid = p => (raw.find(t => String(t).startsWith(p)) || '').slice(p.length)
  return normMeta({ tags: raw, priority: row.priority, due: row.due_date, list: row.folder, notes: row.notes, subtasks: row.subtasks, repeat: row.repeat_rule, eventId: row.event_id, sticker: hid('__sticker:'), order: hid('__o:'), trashed: hid('__trash:') })
}
export const metaToRow = (meta, level) => {
  const m = normMeta(meta)
  const hidden = [...(m.sticker ? [`__sticker:${m.sticker}`] : []), ...(m.order != null ? [`__o:${m.order}`] : []), ...(m.trashed ? [`__trash:${m.trashed}`] : [])]
  const body = { tags: [...m.tags, ...hidden], priority: m.priority, due_date: m.due || null }
  if (level >= 2) Object.assign(body, { folder: m.list || 'Inbox', notes: m.notes, subtasks: m.subtasks, repeat_rule: m.repeat, event_id: m.eventId || null })
  return body
}
// First sync keeps local values the cloud has not seen; after that the cloud wins.
export const mergeMeta = (local, remote, level, trusted) => {
  const out = normMeta(local)
  const fields = level >= 2 ? Object.keys(DEFAULT_META) : FIELDS_V1
  fields.forEach(k => { if (trusted || JSON.stringify(remote[k]) !== JSON.stringify(DEFAULT_META[k])) out[k] = remote[k] })
  return out
}
export const nextRepeat = (due, rule) => {
  if (!due) return ''
  if (rule === 'daily') return addDays(due, 1)
  if (rule === 'weekly') return addDays(due, 7)
  if (rule === 'weekdays') { let n = addDays(due, 1); while ([0, 6].includes(new Date(`${n}T12:00:00`).getDay())) n = addDays(n, 1); return n }
  if (rule === 'monthly') { const d = new Date(`${due}T12:00:00`); d.setMonth(d.getMonth() + 1); return keyOf(d) }
  return ''
}
const WD = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 }
// "Read ch 10 tomorrow #bio !high @School" -> { title, due, tags, priority, list }
export function parseQuick(text) {
  const out = { tags: [], priority: 'normal', due: '', list: '', title: '', time: '' }
  let t = ` ${text} `
  t = t.replace(/\s#([\w-]+)/g, (_, tag) => { out.tags.push(tag); return ' ' })
  t = t.replace(/\s@([\w-]+)/g, (_, l) => { out.list = l; return ' ' })
  t = t.replace(/\s!(urgent|high|normal|low|1|2|3)(?=\s)/gi, (_, p) => { const k = p.toLowerCase(); out.priority = { 1: 'urgent', 2: 'high', 3: 'low' }[k] || k; return ' ' })
  t = t.replace(/\s(today|tonight|tomorrow|tmrw)(?=\s)/i, (_, w) => { out.due = addDays(todayKey(), /^to(d|n)/i.test(w) ? 0 : 1); return ' ' })
  t = t.replace(/\s(?:on|by|next)\s+(monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thu|friday|fri|saturday|sat|sunday|sun)(?=\s)/i, (_, w) => {
    const target = WD[w.slice(0, 3).toLowerCase()]; const now = new Date(); let diff = (target - now.getDay() + 7) % 7; if (diff === 0) diff = 7
    out.due = addDays(todayKey(), diff); return ' '
  })
  t = t.replace(/\s(\d{1,2})\/(\d{1,2})(?=\s)/, (m, mo, d) => {
    const now = new Date(); let y = now.getFullYear(); const key = `${y}-${pad(+mo)}-${pad(+d)}`
    if (+mo < 1 || +mo > 12 || +d < 1 || +d > 31) return m
    if (key < todayKey()) y += 1
    out.due = `${y}-${pad(+mo)}-${pad(+d)}`; return ' '
  })
  // A clock time: "8am", "at 8:30 pm", "at 14:00", "noon". A bare "at 8" guesses 7-11 = morning, 12-6 = afternoon.
  const setTime = (h, m = 0) => { if (h > 23 || m > 59) return false; out.time = `${pad(h)}:${pad(m)}`; return true }
  t = t.replace(/\s(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s?([ap])\.?m\.?(?=[\s,.;!?]|$)/i, (m, h, mi, ap) => { h = +h; if (h < 1 || h > 12) return m; h = h % 12 + (/p/i.test(ap) ? 12 : 0); return setTime(h, +(mi || 0)) ? ' ' : m })
  if (!out.time) t = t.replace(/\s(?:at\s+)?(noon|midday|midnight)(?=[\s,.;!?]|$)/i, (m, w) => setTime(/night/i.test(w) ? 0 : 12) ? ' ' : m)
  if (!out.time) t = t.replace(/\sat\s+(\d{1,2})(?::(\d{2}))?(?=[\s,.;!?]|$)/i, (m, h, mi) => { h = +h; if (h > 12 || (mi && h === 0)) return setTime(h, +(mi || 0)) ? ' ' : m; if (h < 1) return m; if (h >= 1 && h <= 6) h += 12; else if (h === 12) h = 12; return setTime(h, +(mi || 0)) ? ' ' : m })
  if (out.time && !out.due) out.due = todayKey()
  out.title = t.replace(/\s+/g, ' ').trim()
  return out
}

// ---- notes helpers
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const stripHtml = html => String(html || '').replace(/<(p|div|h[1-6]|li|blockquote)\b[^>]*>/gi, ' ').replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, ' ').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim()
export const textToHtml = t => String(t).split('\n').map(l => `<p>${esc(l) || '<br>'}</p>`).join('')
export const htmlToText = h => String(h || '').replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n+$/, '')
export const legacyBodyToHtml = (body = '') => {
  if (/<(p|div|h[1-6]|ul|ol|li|strong|em|blockquote|hr|br)\b/i.test(body)) return body
  return String(body).split('\n').map(line => {
    const e = esc(line).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    if (line.startsWith('# ')) return `<h1>${e.slice(2)}</h1>`
    if (line.startsWith('## ')) return `<h2>${e.slice(3)}</h2>`
    if (line.startsWith('### ')) return `<h3>${e.slice(4)}</h3>`
    return `<p>${e || '<br>'}</p>`
  }).join('')
}
// Sticky notes, pins and links live in hidden tags (names start with "__") so they sync with no schema change.
export const SYS = '__'
export const isSysTag = t => String(t).startsWith(SYS)
export const noteKind = d => ((d.tags || []).includes('__sticky') ? 'sticky' : 'note')
export const noteColor = d => ((d.tags || []).find(t => String(t).startsWith('__c:')) || '__c:peach').slice(4)
export const notePinned = d => (d.tags || []).includes('__pin')
export const noteTaskId = d => ((d.tags || []).find(t => String(t).startsWith('__task:')) || '').slice(7)
export const userTags = d => (d.tags || []).filter(t => !isSysTag(t))

// ---- "Recently deleted": deleting never destroys anything. The item stays where it is, flagged with a hidden tag,
// so it syncs to every device, can be restored, and cannot be brought back by an old copy on another device.
export const TRASH_DAYS = 30
export const trashedAt = d => { const t = (d?.tags || []).find(x => String(x).startsWith('__trash:')); return t ? Number(String(t).slice(8)) || 1 : 0 }
export const isTrashed = d => trashedAt(d) > 0
export const withTrash = (d, ts = Date.now()) => ({ ...d, tags: [...(d.tags || []).filter(x => !String(x).startsWith('__trash:')), `__trash:${ts}`], updatedAt: Date.now() })
export const withoutTrash = d => ({ ...d, tags: (d.tags || []).filter(x => !String(x).startsWith('__trash:')), updatedAt: Date.now() })
export const trashExpired = ts => ts > 0 && Date.now() - ts > TRASH_DAYS * 86400000
export const daysLeft = ts => Math.max(0, TRASH_DAYS - Math.floor((Date.now() - ts) / 86400000))

// ---- typing suggestions: finish the next few words from patterns in the user's own tasks.
const SEED_PHRASES = ['Read chapter', 'Study for exam', 'Review lecture notes', 'Finish homework', 'Write essay draft', 'Email professor', 'Submit assignment', 'Make flashcards', 'Practice problems', 'Prepare for quiz', 'Go to the gym', 'Buy groceries', 'Clean my room', 'Call mom', 'Do laundry', 'Meal prep', 'Plan the week']
const wordsOf = t => String(t).trim().split(/\s+/).filter(Boolean)
export function suggestNext(text, history = []) {
  if (!text || text.trim().length < 2 || /[#@!]\S*$/.test(text)) return ''
  const endsSpace = /\s$/.test(text)
  const toks = wordsOf(text)
  const partial = endsSpace ? '' : toks[toks.length - 1].toLowerCase()
  const ctx = (endsSpace ? toks : toks.slice(0, -1)).map(w => w.toLowerCase())
  if (!partial && !ctx.length) return ''
  const score = new Map()
  const consider = (title, weight) => {
    const ws = wordsOf(title); const lw = ws.map(w => w.toLowerCase().replace(/[.,;:!?]+$/, ''))
    for (let i = 0; i < ws.length; i++) {
      if (partial && !lw[i].startsWith(partial)) continue
      let k = 0; while (k < Math.min(2, ctx.length) && lw[i - 1 - k] === ctx[ctx.length - 1 - k]) k++
      if (ctx.length && k === 0) continue
      if (!ctx.length && i !== 0) continue
      const rest = ws.slice(i + 1, i + 3).join(' ')
      const head = ws[i].slice(partial.length)
      if (!head && !rest) continue
      const out = (head + (rest ? ' ' + rest : '')).replace(/\s+$/, '')
      if (!out) continue
      score.set(out, (score.get(out) || 0) + weight * (1 + k * 3) * (i === 0 && !ctx.length ? 1.5 : 1))
    }
  }
  history.forEach(t => consider(t, 1)); SEED_PHRASES.forEach(t => consider(t, 0.25))
  let best = '', top = 0
  score.forEach((v, k) => { if (v > top) { top = v; best = k } })
  return best
}

// Tiny haptic tick for touch screens. Does nothing on desktops or when Reduce motion is on.
export const buzz = (ms = 8) => { try { if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return; if (window.localStorage.getItem('ip-haptics') === 'off') return; navigator.vibrate?.(ms) } catch { /* optional */ } }

// Smooth, reduced-motion-aware scrolling helpers used for automatic positioning.
const calm = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false } }
export const scrollSmooth = (top = 0, el = window) => { try { el.scrollTo({ top, left: 0, behavior: calm() ? 'auto' : 'smooth' }) } catch { /* optional */ } }
export const scrollInstant = (top = 0) => { try { window.scrollTo({ top, left: 0, behavior: 'instant' }) } catch { window.scrollTo(0, top) } }
