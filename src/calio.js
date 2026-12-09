import { csvRows, download } from './deckio.js'

// Calendar import and export: .ics (Google, Apple, Outlook), CSV (header-aware, Google Calendar layout works), JSON, or pasted lines.
const pad = n => String(n).padStart(2, '0')
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function parseDate(s) {
  const t = String(s || '').trim(); let m
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t))) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`
  if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(t))) return `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${pad(m[1])}-${pad(m[2])}`
  if ((m = /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?/i.exec(t)) && MONTHS.includes(m[1].toLowerCase())) return `${m[3] || new Date().getFullYear()}-${pad(MONTHS.indexOf(m[1].toLowerCase()) + 1)}-${pad(m[2])}`
  return ''
}
export function parseTime(s) {
  const t = String(s || '').trim().toLowerCase(); const m = /^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*(am|pm)?$/.exec(t)
  if (!m) return ''
  let h = Number(m[1]); const mi = Number(m[2] || 0)
  if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0
  return h > 23 || mi > 59 ? '' : `${pad(h)}:${pad(mi)}`
}
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
const unesc = s => String(s || '').replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\;/g, ';').replace(/\\\\/g, '\\')

// Repeating events (class schedules!) become one event per occurrence, up to a year ahead (or the end date the file gives).
function expandRule(start, rule, ex = []) {
  if (!rule) return [start]
  const r = Object.fromEntries(String(rule).split(';').map(p => p.split('=')).filter(p => p[1]).map(([a, b]) => [a.toUpperCase(), b]))
  const freq = r.FREQ; if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) return [start]
  const step = Math.max(1, Number(r.INTERVAL) || 1); const count = Number(r.COUNT) || 0
  const [y, m, d] = start.split('-').map(Number); const first = new Date(y, m - 1, d)
  let until = new Date(y + 1, m - 1, d)
  if (r.UNTIL) { const u = /^(\d{4})(\d{2})(\d{2})/.exec(r.UNTIL); if (u) { const ud = new Date(+u[1], +u[2] - 1, +u[3]); if (ud < until) until = ud } }
  const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']; const by = r.BYDAY ? r.BYDAY.split(',').map(x => WD.indexOf(x.replace(/[^A-Z]/g, ''))).filter(i => i >= 0) : []
  const out = []; const wk0 = new Date(first); wk0.setDate(wk0.getDate() - wk0.getDay())
  for (let c = new Date(first); c <= until && out.length < 400; c = new Date(c.getFullYear(), c.getMonth(), c.getDate() + 1)) {
    let ok = false
    if (freq === 'DAILY') ok = Math.round((c - first) / 864e5) % step === 0
    else if (freq === 'WEEKLY') { const wk = Math.floor(Math.round((new Date(c.getFullYear(), c.getMonth(), c.getDate() - c.getDay()) - wk0) / 864e5) / 7); ok = wk % step === 0 && (by.length ? by.includes(c.getDay()) : c.getDay() === first.getDay()) }
    else if (freq === 'MONTHLY') ok = c.getDate() === first.getDate() && ((c.getFullYear() - y) * 12 + c.getMonth() - (m - 1)) % step === 0
    else ok = c.getDate() === first.getDate() && c.getMonth() === first.getMonth() && (c.getFullYear() - y) % step === 0
    if (ok) { const k = dkey(c); if (!ex.includes(k)) out.push(k); if (count && out.length >= count) break }
  }
  return out.length ? out : [start]
}

// .ics: lines can be folded (next line starts with a space); times ending in Z are UTC and are shown in your local time.
export function parseIcs(text) {
  const lines = String(text || '').replace(/\r/g, '').replace(/\n[ \t]/g, '').split('\n')
  const out = []; let cur = null
  const when = (val, params) => {
    const v = val.trim(); const allDay = /VALUE=DATE(?!-)/i.test(params) || /^\d{8}$/.test(v)
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(v); if (!m) return null
    if (allDay || m[4] === undefined) return { date: `${m[1]}-${m[2]}-${m[3]}`, time: '', allDay: true }
    if (m[7]) { const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])); return { date: dkey(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, allDay: false, d } }
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}`, allDay: false, d: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) }
  }
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue }
    if (line === 'END:VEVENT') {
      if (cur && cur.title && cur.s) {
        const dur = cur.e && cur.s.d && cur.e.d ? Math.max(15, Math.round((cur.e.d - cur.s.d) / 60000)) : 60
        const base = { title: cur.title, time: cur.s.time, duration: cur.s.allDay ? 60 : dur, description: [cur.desc, cur.loc && `Location: ${cur.loc}`].filter(Boolean).join('\n') }
        for (const date of expandRule(cur.s.date, cur.rrule, cur.ex)) out.push({ ...base, date })
      }
      cur = null; continue
    }
    if (!cur) continue
    const i = line.indexOf(':'); if (i < 0) continue
    const [name, ...pp] = line.slice(0, i).split(';'); const val = line.slice(i + 1); const params = pp.join(';')
    const k = name.toUpperCase()
    if (k === 'SUMMARY') cur.title = unesc(val).trim()
    else if (k === 'DTSTART') cur.s = when(val, params)
    else if (k === 'DTEND') cur.e = when(val, params)
    else if (k === 'RRULE') cur.rrule = val
    else if (k === 'EXDATE') cur.ex = [...(cur.ex || []), ...val.split(',').map(v => v.trim().slice(0, 8)).filter(Boolean).map(v => `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`)]
    else if (k === 'DESCRIPTION') cur.desc = unesc(val).trim()
    else if (k === 'LOCATION') cur.loc = unesc(val).trim()
  }
  return out
}

const COLS = {
  title: ['title', 'subject', 'summary', 'name', 'event'],
  date: ['date', 'start date', 'start', 'day'],
  time: ['time', 'start time'],
  end: ['end time', 'end'],
  duration: ['duration', 'minutes', 'length'],
  kind: ['category', 'kind', 'type', 'label'],
  description: ['description', 'notes', 'details', 'note'],
  location: ['location', 'where'],
  allday: ['all day event', 'all day', 'allday'],
}
const colOf = h => Object.keys(COLS).find(k => COLS[k].includes(String(h || '').trim().toLowerCase())) || ''

export function parseCsv(text) {
  const raw = String(text || '').replace(/^\uFEFF/, ''); const first = raw.split(/\r?\n/)[0] || ''
  const delim = (first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ','
  const rows = csvRows(raw, delim); if (!rows.length) return []
  const head = rows[0].map(colOf); const hasHead = head.includes('title') && head.includes('date')
  const idx = hasHead ? head : ['date', 'time', 'title', 'duration']
  return (hasHead ? rows.slice(1) : rows).map(r => {
    const g = k => { const i = idx.indexOf(k); return i >= 0 ? String(r[i] || '').trim() : '' }
    const date = parseDate(g('date')); const allDay = /^(true|yes|1)$/i.test(g('allday')); const time = allDay ? '' : parseTime(g('time'))
    let duration = Number(g('duration')) || 0
    if (!duration && time && parseTime(g('end'))) { const d = mins(parseTime(g('end'))) - mins(time); if (d > 0) duration = d }
    return { title: g('title'), date, time, duration: duration || 60, kind: g('kind').toLowerCase(), description: [g('description'), g('location') && `Location: ${g('location')}`].filter(Boolean).join('\n') }
  }).filter(e => e.title && e.date)
}

// Pasted lines: "2026-11-03 14:00 Chemistry exam", "Nov 3 2pm | Study group | 90", or "11/3/2026, 9:00 AM, Dentist".
export function parsePaste(text) {
  return String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
    const parts = line.includes('|') ? line.split('|').map(s => s.trim()) : null
    let rest = line; let date = ''; let time = ''; let duration = 60
    if (parts) { date = parseDate(parts[0]); const tm = /(\d{1,2}:\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))$/i.exec(parts[0]); time = tm ? parseTime(tm[1]) : ''; if (parts.length > 3) duration = Number(parts[3]) || 60; else if (/^\d+$/.test(parts[2] || '')) duration = Number(parts[2]); return { title: parts[1] || '', date, time, duration, kind: '', description: '' } }
    let m
    if ((m = /^(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4}|[A-Za-z]{3,9}\.?\s+\d{1,2}(?:,?\s+\d{4})?)[,\s]+/.exec(rest))) { date = parseDate(m[1]); rest = rest.slice(m[0].length) }
    if ((m = /^(\d{1,2}(?::\d{2})?\s*(?:am|pm)|\d{1,2}:\d{2})[,\s-]+/i.exec(rest))) { time = parseTime(m[1]); rest = rest.slice(m[0].length) }
    return { title: rest.replace(/^[,\-–\s]+/, ''), date, time, duration, kind: '', description: '' }
  }).filter(e => e.title && e.date)
}

export function parseJson(text) {
  try { const j = JSON.parse(text); const list = Array.isArray(j) ? j : j.events; return (list || []).map(e => ({ title: String(e.title || ''), date: parseDate(e.date), time: e.time ? parseTime(e.time) : '', duration: Number(e.duration) || 60, kind: String(e.kind || '').toLowerCase(), description: String(e.description || '') })).filter(e => e.title && e.date) } catch { return [] }
}

export function parseAny(text, name = '') {
  const t = String(text || '').trim(); if (!t) return []
  if (/BEGIN:VCALENDAR/i.test(t) || /\.ics$/i.test(name)) return parseIcs(t)
  if (/^[\[{]/.test(t)) return parseJson(t)
  const first = t.split(/\r?\n/)[0]
  if (/\.csv$/i.test(name) || (/title|subject|summary/i.test(first) && /date|start/i.test(first))) return parseCsv(t)
  const p = parsePaste(t); return p.length ? p : parseCsv(t)
}

export const toEvents = (list, labels = []) => list.map(e => ({ id: uid(), title: e.title, date: e.date, time: e.time || '', duration: e.duration || 60, kind: labels.some(l => l.id === e.kind) ? e.kind : 'event', description: e.description || '', remind: '' }))
const sameEv = (a, b) => a.title.trim().toLowerCase() === String(b.title || '').trim().toLowerCase() && a.date === b.date && (a.time || '') === (b.time || '')
export const newOnes = (list, existing) => list.filter((e, i) => !existing.some(x => sameEv(e, x)) && list.findIndex(y => sameEv(e, y)) === i)

const csvCell = v => `"${String(v ?? '').replace(/"/g, '""')}"`
export const eventsToCsv = events => ['Title,Date,Time,Duration,Category,Description', ...events.map(e => [e.title, e.date, e.time || '', e.duration || 60, e.kind || 'event', e.description || ''].map(csvCell).join(','))].join('\r\n')
export function eventsToIcs(events) {
  const stamp = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`
  const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\;')
  const body = events.map(e => {
    const [y, mo, da] = e.date.split('-').map(Number); const lines = ['BEGIN:VEVENT', `UID:${e.id}@intellectual-peach`, `DTSTAMP:${stamp(new Date())}`]
    if (e.time) { const s = new Date(y, mo - 1, da, ...e.time.split(':').map(Number)); lines.push(`DTSTART:${stamp(s)}`, `DTEND:${stamp(new Date(s.getTime() + (e.duration || 60) * 60000))}`) }
    else { lines.push(`DTSTART;VALUE=DATE:${y}${pad(mo)}${pad(da)}`) }
    lines.push(`SUMMARY:${esc(e.title)}`); if (e.description) lines.push(`DESCRIPTION:${esc(e.description)}`); lines.push('END:VEVENT'); return lines.join('\r\n')
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Intellectual Peach//EN', ...body, 'END:VCALENDAR'].join('\r\n')
}
export const eventsToJson = events => JSON.stringify({ app: 'Intellectual Peach', events: events.map(e => ({ title: e.title, date: e.date, time: e.time || '', duration: e.duration || 60, kind: e.kind || 'event', description: e.description || '' })) }, null, 2)
export const exportJson = events => download('peach-calendar.json', eventsToJson(events), 'application/json')
export const exportIcs = events => download('peach-calendar.ics', eventsToIcs(events), 'text/calendar')
export const exportCsv = events => download('peach-calendar.csv', eventsToCsv(events), 'text/csv')
export const calTemplate = () => 'Title,Date,Time,Duration,Category,Description\r\n"Chemistry exam",2026-11-03,09:00,90,exam,"Chapters 4 to 7"\r\n"Study group",2026-11-04,16:30,60,study,""\r\n"Dentist",2026-11-05,,,event,"All day if the time is empty"'
